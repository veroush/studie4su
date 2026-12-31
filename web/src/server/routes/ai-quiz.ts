// web/src/server/routes/ai-quiz.ts
// AI-quiz, zoals Akinator: van algemene vragen naar één opleiding op één school.
// - de server kiest de vragen uit een vaste vragenbank en berekent de kansen (ai-quiz/belief.ts);
// - Gemini begrijpt wat een leerling zelf typt en schrijft de persoonlijke uitleg, nooit de vragen.
// Zonder Gemini (geen key, storing, limiet) werkt de quiz door, met vaste redenen.
// Alle teksten gaan in het Nederlands én Engels naar de browser, zodat wisselen van taal meteen werkt.
// Login verplicht (requireAuth in app.ts + controle hieronder). De tussenstand zit in een ondertekend token.
import { Hono } from "hono";
import { prisma } from "../../db";
import {
	answeredCount,
	buildModel,
	clusterMass,
	computeBelief,
	confidence,
	FINISH_FROM,
	type Given,
	hasMatch,
	likedFacets,
	MAX_GUESSES,
	MAX_QUESTIONS,
	MIN_QUESTIONS,
	type Model,
	matchPercent,
	mergeSignals,
	type Progress,
	pickQuestion,
	pickResults,
	rankQuestions,
	reasonsFor,
	remaining,
	shouldGuess,
} from "../ai-quiz/belief";
import {
	CLUSTER_LABELS,
	CLUSTERS,
	indexPrograms,
	type ProgramRow,
} from "../ai-quiz/facets";
import { takeGemini, takeIp, takeStart } from "../ai-quiz/limits";
import {
	cleanAbout,
	explainPrompt,
	explainSchema,
	parseExplanations,
	parseSignals,
	signalPrompt,
	signalSchema,
} from "../ai-quiz/prompts";
import {
	ANSWERS,
	type Answer,
	BANK_BY_ID,
	LEVEL_ID,
	LEVEL_TEXT,
	levelOptions,
	type Text,
	UNKNOWN,
} from "../ai-quiz/questions";
import { type QuizState, signState, verifyState } from "../ai-quiz/token";
import { FAST_MODELS, generate } from "../lib/gemini";
import type { AuthVariables } from "../middleware/session";

const aiQuizRoutes = new Hono<{ Variables: AuthVariables }>();

// biome-ignore lint/suspicious/noExplicitAny: Prisma-client is in tests gemockt
const db = prisma as any;

// Eigen woorden zijn een extraatje: duurt het te lang, dan begint de quiz zonder.
// Per poging een kortere limiet, zodat na een model dat niet antwoordt nog een ander aan de beurt komt.
const ABOUT_LIMITS = {
	models: FAST_MODELS,
	attemptMs: 6_000,
	totalMs: 15_000,
};

type State = Omit<QuizState, "iat" | "exp" | "v">;

// ── Opleidingen uit de database (1 minuut bewaard, behalve in tests) ──────────────────────────
let modelCache: { at: number; model: Model } | null = null;
async function loadModel(): Promise<Model> {
	if (
		process.env.NODE_ENV !== "test" &&
		modelCache &&
		Date.now() - modelCache.at < 60_000
	)
		return modelCache.model;
	const rows: ProgramRow[] = await db.studyProgram.findMany({
		include: {
			school: { select: { id: true, name: true, shortName: true, type: true } },
		},
		take: 500,
	});
	const model = buildModel(indexPrograms(rows));
	modelCache = { at: Date.now(), model };
	return model;
}

// Vraag 1 gebruikt de diploma-opties van de gewone quiz (vraag q_diplomas) als die er zijn.
async function loadLevelOptions() {
	try {
		const q = await db.question.findUnique({
			where: { id: "q_diplomas" },
			include: { options: { orderBy: { id: "asc" } } },
		});
		return levelOptions(q?.options);
	} catch {
		return levelOptions();
	}
}

const publicText = (t: Text) => ({ text: t.nl, textEn: t.en });
function publicQuestion(id: string) {
	const q = BANK_BY_ID.get(id);
	return {
		id,
		...publicText(q ?? { nl: "", en: "" }),
		type: "single" as const,
		options: ANSWERS.map((a) => ({ id: a.id, ...publicText(a) })),
	};
}

// ── Gemini ───────────────────────────────────────────────────────────────────────────────────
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

/**
 * Vertaalt eigen woorden naar antwoorden. Null = niet gelukt (de quiz gaat dan gewoon door).
 * De tekst zelf wordt niet bewaard, niet gelogd en komt niet in het token.
 */
async function understand(
	about: string,
	uid: string,
	rejected?: string,
): Promise<Given[] | null> {
	if (!geminiReady(uid)) return null;
	try {
		const { system, user } = signalPrompt(about, rejected);
		const response = await generate(
			{
				contents: [{ role: "user", parts: [{ text: user }] }],
				config: {
					systemInstruction: system,
					responseMimeType: "application/json",
					responseSchema: signalSchema,
					// "Denk-tokens" tellen mee, dus ruim genomen.
					maxOutputTokens: 4096,
				},
			},
			ABOUT_LIMITS,
		);
		logUsage("eigen woorden", response);
		return parseSignals(response.text);
	} catch (err: unknown) {
		console.warn(
			"AI-quiz: eigen woorden niet verwerkt",
			(err as { status?: number })?.status ?? "",
		);
		return null;
	}
}

/** Wat Studi begreep, voor op het scherm. Null als er niets getypt was. */
function publicUnderstood(about: string, signals: Given[] | null) {
	if (!about) return null;
	return {
		ok: signals !== null,
		items: (signals ?? []).flatMap((s) => {
			const q = BANK_BY_ID.get(s.q);
			return q
				? [{ id: q.id, positive: s.a < UNKNOWN, ...publicText(q.label) }]
				: [];
		}),
	};
}

async function explain(
	model: Model,
	picks: number[],
	reasons: Map<string, Text[]>,
	given: Given[],
) {
	const ids = picks.map((i) => model.programs[i].id);
	const { system, user } = explainPrompt(
		picks.map((i) => ({
			program: model.programs[i],
			factors: (reasons.get(model.programs[i].id) ?? []).map((r) => r.en),
		})),
		given,
	);
	const response = await generate({
		contents: [{ role: "user", parts: [{ text: user }] }],
		config: {
			systemInstruction: system,
			responseMimeType: "application/json",
			responseSchema: explainSchema,
			maxOutputTokens: 4096,
		},
	});
	logUsage("uitleg", response);
	return parseExplanations(response.text, ids);
}

// ── Raden ────────────────────────────────────────────────────────────────────────────────────
async function guess(
	state: State,
	model: Model,
	belief: number[],
	understood: ReturnType<typeof publicUnderstood>,
) {
	const match = hasMatch(model, belief, state);
	const picks = match ? pickResults(belief) : [];
	const best = picks.length ? model.programs[picks[0]] : null;
	const mass = clusterMass(model, belief);
	const cluster = CLUSTERS.reduce((a, b) => (mass[b] > mass[a] ? b : a));
	const reasons = new Map(
		picks.map((i) => [model.programs[i].id, reasonsFor(model, i, state)]),
	);
	let summary: Text = {
		nl: `Op basis van je antwoorden past ${CLUSTER_LABELS.nl[cluster]} het best bij jou.`,
		en: `Based on your answers, ${CLUSTER_LABELS.en[cluster]} suits you best.`,
	};

	if (best && geminiReady(state.uid)) {
		try {
			const parsed = await explain(model, picks, reasons, state.given);
			if (parsed?.summary) summary = parsed.summary;
			for (const [id, why] of parsed?.why ?? [])
				reasons.set(id, [why, ...(reasons.get(id) ?? [])]);
		} catch (err: unknown) {
			console.warn(
				"AI-quiz: geen uitleg van Gemini, vaste redenen gebruikt",
				(err as { status?: number })?.status ?? "",
			);
		}
	}

	// Anoniem bewaren voor de statistieken, net als de gewone quiz: geen userId, geen antwoorden.
	// Alleen de eerste gok telt, anders telt één quiz meer keren mee.
	if (best && state.guesses === 0) {
		try {
			await db.quizResult.create({
				data: {
					programId: best.id,
					topCluster: cluster,
					studentId: null,
					scores: {
						source: "ai",
						clusterScores: mass,
						facetScores: likedFacets(state.given),
					},
				},
			});
		} catch (err) {
			console.warn("AI-quiz: resultaat opslaan mislukt", err);
		}
	}

	const guesses = state.guesses + 1;
	const token = signState({
		...state,
		pending: null,
		guess: best?.id ?? null,
		guesses,
		guessedAt: answeredCount(state),
	});
	// Alternatieven mogen geen hoger percentage tonen dan de gok zelf.
	let cap = 98;
	return {
		status: "done" as const,
		token,
		canContinue: !!best && guesses < MAX_GUESSES,
		understood,
		summary: match ? summary.nl : "",
		summaryEn: match ? summary.en : "",
		results: picks.map((i) => {
			const p = model.programs[i];
			const why = reasons.get(p.id) ?? [];
			cap = Math.min(cap, matchPercent(model, i, state));
			return {
				id: p.id,
				title: p.name,
				school: p.school?.name ?? "",
				schoolId: p.school?.id ?? "",
				description: p.description ?? "",
				descriptionEn: p.descriptionEn || p.description || "",
				requiredLevel: p.levelRequired ?? "",
				duration: p.duration ?? "",
				tuitionCost: p.tuitionCost ?? "",
				cluster: p.cluster,
				match: cap,
				reasons: why.map((r) => r.nl),
				reasonsEn: why.map((r) => r.en),
			};
		}),
	};
}

/** De volgende vraag, of een gok als we genoeg weten. */
async function advance(
	state: State,
	finishNow = false,
	understood: ReturnType<typeof publicUnderstood> = null,
) {
	const model = await loadModel();
	const belief = computeBelief(model, state);
	const n = answeredCount(state);
	const ranked = rankQuestions(model, belief, state);
	const done =
		finishNow || shouldGuess(model, belief, ranked, n, state.guessedAt);
	const next = done ? null : pickQuestion(ranked);
	if (!next) return guess(state, model, belief, understood);

	return {
		status: "question" as const,
		token: signState({ ...state, pending: next.id, guess: null }),
		question: publicQuestion(next.id),
		turn: n + 1,
		minTurns: MIN_QUESTIONS,
		maxTurns: MAX_QUESTIONS,
		confidence: confidence(belief),
		remaining: remaining(belief),
		// Pas aanbieden als er ook echt iets aan te raden is.
		canFinish: n >= FINISH_FROM && hasMatch(model, belief, state),
		understood,
	};
}

// ── Routes ───────────────────────────────────────────────────────────────────────────────────
const clientIp = (h: (name: string) => string | undefined) =>
	h("x-forwarded-for")?.split(",")[0]?.trim() || h("x-real-ip") || "local";

// Login is verplicht (ook al staat requireAuth in app.ts) en elk IP heeft een verzoeklimiet.
aiQuizRoutes.use("*", async (c, next) => {
	if (!c.get("user")) return c.json({ error: "Login required" }, 401);
	if (!takeIp(clientIp((n) => c.req.header(n))))
		return c.json({ error: "quota" }, 429);
	await next();
});

// Body: { about?: string }  (eigen woorden van de leerling, optioneel)
aiQuizRoutes.post("/start", async (c) => {
	const user = c.get("user") as { id: string };
	const body = await c.req.json().catch(() => ({}));
	if (!takeStart(user.id)) return c.json({ error: "quota" }, 429);

	const about = cleanAbout(body?.about);
	const [options, model, signals] = await Promise.all([
		loadLevelOptions(),
		loadModel(),
		about ? understand(about, user.id) : null,
	]);
	const token = signState({
		uid: user.id,
		level: 0,
		given: signals ?? [],
		rejected: [],
		pending: LEVEL_ID,
		levels: options.map((o) => o.level),
		guess: null,
		guesses: 0,
		guessedAt: null,
	});
	return c.json({
		token,
		question: {
			id: LEVEL_ID,
			...publicText(LEVEL_TEXT),
			type: "single" as const,
			options: options.map((o) => ({ id: o.id, ...publicText(o.text) })),
		},
		turn: 1,
		minTurns: MIN_QUESTIONS,
		maxTurns: MAX_QUESTIONS,
		confidence: 0,
		remaining: model.programs.length,
		canFinish: false,
		understood: publicUnderstood(about, signals),
	});
});

// Body: { token, optionIds: [id] }           een vraag beantwoorden
//       { token, finish: true }              nu resultaten tonen (vanaf FINISH_FROM antwoorden)
//       { token, reject: true, about?: string }  de gok past niet, verder vragen
aiQuizRoutes.post("/answer", async (c) => {
	const user = c.get("user") as { id: string };
	const body = await c.req.json().catch(() => ({}));
	const verified = verifyState(body?.token, user.id);
	if (!verified) return c.json({ error: "expired" }, 409);
	const { iat: _iat, exp: _exp, v: _v, ...state } = verified;

	if (body?.reject === true) {
		if (!state.guess || state.guesses >= MAX_GUESSES)
			return c.json({ error: "Er is geen gok om af te wijzen" }, 400);
		const about = cleanAbout(body?.about);
		const model = await loadModel();
		const name = model.programs.find((p) => p.id === state.guess)?.name;
		const signals = about ? await understand(about, user.id, name) : null;
		return c.json(
			await advance(
				{
					...state,
					rejected: [...state.rejected, state.guess],
					given: mergeSignals(state.given, signals ?? []),
					guess: null,
				},
				false,
				publicUnderstood(about, signals),
			),
		);
	}

	if (!state.pending) return c.json({ error: "expired" }, 409);
	if (body?.finish === true) {
		if (answeredCount(state) < FINISH_FROM || state.pending === LEVEL_ID)
			return c.json({ error: "Beantwoord eerst nog een paar vragen" }, 400);
		return c.json(await advance({ ...state, pending: null }, true));
	}

	const id = Array.isArray(body?.optionIds) ? body.optionIds[0] : undefined;
	if (typeof id !== "string" || body.optionIds.length !== 1)
		return c.json({ error: "Kies één antwoord" }, 400);

	let progress: Progress;
	if (state.pending === LEVEL_ID) {
		const index = /^o\d{1,2}$/.test(id) ? Number(id.slice(1)) - 1 : -1;
		const level = state.levels?.[index];
		if (level === undefined) return c.json({ error: "Ongeldige keuze" }, 400);
		progress = { ...state, level };
	} else {
		const a = ANSWERS.findIndex((x) => x.id === id);
		if (a < 0) return c.json({ error: "Ongeldige keuze" }, 400);
		progress = {
			...state,
			given: [...state.given, { q: state.pending, a: a as Answer }],
		};
	}
	return c.json(
		await advance({ ...state, ...progress, pending: null, levels: undefined }),
	);
});

export default aiQuizRoutes;
