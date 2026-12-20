// web/src/server/routes/ai-quiz.ts
// AI-quiz (Akinator-achtig). Hybride opzet:
// - de server (ai-quiz/engine.ts) bepaalt WAT er gevraagd wordt en rangschikt opleidingen uit de database;
// - Gemini formuleert alleen de vragen en schrijft de persoonlijke uitleg.
// Zonder Gemini (geen key, storing, limiet) werkt de quiz door met vaste vragen en vaste redenen.
// Login verplicht (requireAuth in app.ts + controle hieronder). De tussenstand zit in een ondertekend token.
import { Hono } from "hono";
import { prisma } from "../../db";
import {
	applyTags,
	askedAfter,
	confidence,
	distribution,
	emptyProfile,
	type Lang,
	MAX_TURNS,
	MIN_TURNS,
	matchPct,
	pickDimensions,
	type Ranked,
	rank,
	reasonsFor,
	selectResults,
	shouldStop,
	topCluster,
	topFacets,
} from "../ai-quiz/engine";
import {
	CLUSTER_LABELS,
	FACET_BY_ID,
	type IndexedProgram,
	indexPrograms,
	isCluster,
	type ProgramRow,
} from "../ai-quiz/facets";
import { takeGemini, takeIp, takeStart } from "../ai-quiz/limits";
import {
	explainPrompt,
	explainSchema,
	parseExplanations,
	parseQuestion,
	questionPrompt,
	questionSchema,
} from "../ai-quiz/prompts";
import {
	dimensionQuestion,
	interestsQuestion,
	levelQuestion,
	type Pending,
} from "../ai-quiz/templates";
import { type QuizState, signState, verifyState } from "../ai-quiz/token";
import { generate } from "../lib/gemini";
import type { AuthVariables } from "../middleware/session";

const aiQuizRoutes = new Hono<{ Variables: AuthVariables }>();

// biome-ignore lint/suspicious/noExplicitAny: Prisma-client is in tests gemockt
const db = prisma as any;

// ── Opleidingen uit de database (1 minuut bewaard, behalve in tests) ──────────────────────────
let programCache: { at: number; data: IndexedProgram[] } | null = null;
async function loadPrograms(): Promise<IndexedProgram[]> {
	if (
		process.env.NODE_ENV !== "test" &&
		programCache &&
		Date.now() - programCache.at < 60_000
	)
		return programCache.data;
	const rows: ProgramRow[] = await db.studyProgram.findMany({
		include: { school: { select: { id: true, name: true, shortName: true } } },
		take: 500,
	});
	const data = indexPrograms(rows);
	programCache = { at: Date.now(), data };
	return data;
}

// Startvraag 1 gebruikt de diploma-opties van de gewone quiz (vraag q_diplomas) als die er zijn.
async function firstQuestion(lang: Lang): Promise<Pending> {
	try {
		const q = await db.question.findUnique({
			where: { id: "q_diplomas" },
			include: { options: { orderBy: { id: "asc" } } },
		});
		return levelQuestion(lang, q?.options);
	} catch {
		return levelQuestion(lang);
	}
}

const publicQuestion = (p: Pending) => ({
	id: p.qid,
	text: p.text,
	type: p.type,
	options: p.options.map((o) => ({ id: o.id, text: o.text })),
});

const geminiReady = (uid: string) =>
	!!process.env.GEMINI_API_KEY && takeGemini(uid);

function logUsage(kind: string, response: unknown) {
	const usage = (response as { usageMetadata?: Record<string, number> })
		?.usageMetadata;
	if (process.env.NODE_ENV !== "test" && usage)
		console.log(
			`AI-quiz ${kind} tokens: invoer ${usage.promptTokenCount ?? "?"}, uitvoer ${usage.candidatesTokenCount ?? "?"}`,
		);
}

// Volgende vraag: Gemini formuleert over de gekozen dimensies; lukt dat niet, dan een vaste vraag.
async function nextQuestion(
	state: QuizState,
	ranked: Ranked[],
	dims: string[],
	uid: string,
): Promise<Pending | null> {
	const qid = `q${state.answered + 1}`;
	if (dims.length && geminiReady(uid)) {
		try {
			const { system, user } = questionPrompt(
				state.lang,
				dims,
				state.history,
				ranked,
			);
			const response = await generate({
				contents: [{ role: "user", parts: [{ text: user }] }],
				config: {
					systemInstruction: system,
					responseMimeType: "application/json",
					responseSchema: questionSchema,
					maxOutputTokens: 1024,
				},
			});
			logUsage("vraag", response);
			const parsed = parseQuestion(
				response.text,
				dims,
				state.lang,
				qid,
				state.history,
			);
			if (parsed) return parsed;
			console.warn("AI-quiz: ongeldige vraag van Gemini, vaste vraag gebruikt");
		} catch (err: unknown) {
			console.warn(
				"AI-quiz: Gemini niet beschikbaar voor vraag, vaste vraag gebruikt",
				(err as { status?: number })?.status ?? "",
			);
		}
	}
	for (const d of dims) {
		const q = dimensionQuestion(d, state.lang, qid);
		if (q) return q;
	}
	return null;
}

function factorsFor(r: Ranked, state: QuizState): string[] {
	const out: string[] = [];
	const cl = r.program.cluster;
	if (isCluster(cl) && r.parts.cluster >= 0.5)
		out.push(`strong interest in ${CLUSTER_LABELS.en[cl]}`);
	for (const f of topFacets(state.profile, r.program))
		out.push(`likes ${FACET_BY_ID.get(f)?.en ?? f}`);
	if (state.profile.level && r.program.requiredLevel) {
		out.push(
			state.profile.level < r.program.requiredLevel
				? "may not meet the required level yet"
				: "prior education fits the requirements",
		);
	}
	return out;
}

async function finish(state: QuizState, ranked: Ranked[], uid: string) {
	const lang = state.lang;
	const picks = selectResults(ranked);
	const reasons = new Map(
		picks.map((r) => [r.program.id, reasonsFor(r, state.profile, lang)]),
	);
	const best = picks[0];
	const cluster = topCluster(state.profile, best?.program.cluster);
	let summary =
		lang === "en"
			? `Based on your answers, ${CLUSTER_LABELS.en[cluster]} suits you best.`
			: `Op basis van je antwoorden past ${CLUSTER_LABELS.nl[cluster]} het best bij jou.`;

	if (picks.length && geminiReady(uid)) {
		try {
			const { system, user } = explainPrompt(
				lang,
				picks.map((r) => ({ r, factors: factorsFor(r, state) })),
				state.history,
			);
			const response = await generate({
				contents: [{ role: "user", parts: [{ text: user }] }],
				config: {
					systemInstruction: system,
					responseMimeType: "application/json",
					responseSchema: explainSchema,
					maxOutputTokens: 2048,
				},
			});
			logUsage("uitleg", response);
			const parsed = parseExplanations(
				response.text,
				picks.map((r) => r.program.id),
			);
			if (parsed) {
				if (parsed.summary) summary = parsed.summary;
				for (const [id, why] of parsed.why)
					reasons.set(id, [why, ...(reasons.get(id) ?? [])]);
			}
		} catch (err: unknown) {
			console.warn(
				"AI-quiz: geen uitleg van Gemini, vaste redenen gebruikt",
				(err as { status?: number })?.status ?? "",
			);
		}
	}

	// Anoniem bewaren voor de statistieken, net als de gewone quiz: geen userId, geen antwoorden.
	if (best) {
		try {
			await db.quizResult.create({
				data: {
					programId: best.program.id,
					topCluster: cluster,
					studentId: null,
					scores: {
						source: "ai",
						clusterScores: state.profile.c,
						facetScores: state.profile.fPos,
					},
				},
			});
		} catch (err) {
			console.warn("AI-quiz: resultaat opslaan mislukt", err);
		}
	}

	return {
		status: "done" as const,
		summary,
		results: picks.map((r) => ({
			id: r.program.id,
			title: r.program.name,
			school: r.program.school?.name ?? "",
			schoolId: r.program.school?.id ?? "",
			description: r.program.description ?? "",
			requiredLevel: r.program.levelRequired ?? "",
			duration: r.program.duration ?? "",
			tuitionCost: r.program.tuitionCost ?? "",
			cluster: r.program.cluster,
			match: matchPct(r.score),
			reasons: reasons.get(r.program.id) ?? [],
		})),
	};
}

const readLang = (v: unknown): Lang => (v === "en" ? "en" : "nl");
const clientIp = (h: (name: string) => string | undefined) =>
	h("x-forwarded-for")?.split(",")[0]?.trim() || h("x-real-ip") || "local";

// Login is verplicht (ook al staat requireAuth in app.ts) en elk IP heeft een verzoeklimiet.
aiQuizRoutes.use("*", async (c, next) => {
	if (!c.get("user")) return c.json({ error: "Login required" }, 401);
	if (!takeIp(clientIp((n) => c.req.header(n))))
		return c.json({ error: "quota" }, 429);
	await next();
});

aiQuizRoutes.post("/start", async (c) => {
	const user = c.get("user") as { id: string };
	const body = await c.req.json().catch(() => ({}));
	const lang = readLang(body?.lang);
	if (!takeStart(user.id)) return c.json({ error: "quota" }, 429);

	const pending = await firstQuestion(lang);
	const token = signState({
		uid: user.id,
		lang,
		answered: 0,
		profile: emptyProfile(),
		asked: [],
		history: [],
		pending,
	});
	return c.json({
		token,
		question: publicQuestion(pending),
		turn: 1,
		minTurns: MIN_TURNS,
		maxTurns: MAX_TURNS,
		confidence: 0,
		canFinish: false,
	});
});

aiQuizRoutes.post("/answer", async (c) => {
	const user = c.get("user") as { id: string };
	const body = await c.req.json().catch(() => ({}));
	const state = verifyState(body?.token, user.id);
	if (!state || !state.pending) return c.json({ error: "expired" }, 409);
	state.lang = readLang(body?.lang ?? state.lang);

	const finishNow = body?.finish === true;
	const ids: unknown[] = Array.isArray(body?.optionIds) ? body.optionIds : [];
	if (ids.length > 10 || !ids.every((id) => typeof id === "string"))
		return c.json({ error: "Ongeldige keuze" }, 400);
	const unique = [...new Set(ids as string[])];
	const pending = state.pending;
	const chosen = pending.options.filter((o) => unique.includes(o.id));
	if (chosen.length !== unique.length)
		return c.json({ error: "Ongeldige keuze" }, 400);
	if (!finishNow && chosen.length === 0)
		return c.json({ error: "Kies een antwoord" }, 400);
	if (pending.type === "single" && chosen.length > 1)
		return c.json({ error: "Kies één antwoord" }, 400);
	// Eerst het niveau weten: de eerste vraag kan niet overgeslagen worden.
	if (finishNow && state.answered < MIN_TURNS && chosen.length === 0)
		return c.json({ error: "Kies een antwoord" }, 400);

	if (chosen.length) {
		const tags = chosen.flatMap((o) => o.tags);
		state.profile = applyTags(state.profile, tags);
		state.asked = [
			...new Set([
				...state.asked,
				...askedAfter(pending.dims, tags, pending.source === "anchor"),
			]),
		];
		state.history = [
			...state.history,
			{
				q: pending.text.slice(0, 160),
				a: chosen
					.map((o) => o.text)
					.join(", ")
					.slice(0, 120),
			},
		].slice(-MAX_TURNS);
		state.answered += 1;
	}

	const programs = await loadPrograms();
	const ranked = rank(state.profile, programs);
	const probs = distribution(ranked);
	const dims = pickDimensions(ranked, state.asked, 2);
	const conf = confidence(probs);

	// Na de niveauvraag komt altijd de brede interessevraag.
	let next: Pending | null = null;
	if (!shouldStop(state.answered, probs, dims[0]?.h ?? 0, finishNow)) {
		next =
			state.answered === 1
				? interestsQuestion(state.lang)
				: await nextQuestion(
						state,
						ranked,
						dims.map((d) => d.id),
						user.id,
					);
	}
	if (!next) return c.json(await finish(state, ranked, user.id));

	const token = signState({
		uid: user.id,
		lang: state.lang,
		answered: state.answered,
		profile: state.profile,
		asked: state.asked,
		history: state.history,
		pending: next,
	});
	return c.json({
		status: "question" as const,
		token,
		question: publicQuestion(next),
		turn: state.answered + 1,
		minTurns: MIN_TURNS,
		maxTurns: MAX_TURNS,
		confidence: conf,
		canFinish: state.answered >= MIN_TURNS,
	});
});

export default aiQuizRoutes;
