import { Hono } from "hono";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { generateContent, db } = vi.hoisted(() => ({
	generateContent: vi.fn(),
	db: { programsMany: vi.fn(), questionFind: vi.fn(), resultCreate: vi.fn() },
}));
vi.mock("@google/genai", () => ({
	GoogleGenAI: class {
		models = { generateContent };
	},
}));
vi.mock("../../db", () => ({
	prisma: {
		studyProgram: { findMany: db.programsMany },
		question: { findUnique: db.questionFind },
		quizResult: { create: db.resultCreate },
	},
}));

import { resetLimits } from "../ai-quiz/limits";
import { signState } from "../ai-quiz/token";
import aiQuizRoutes from "./ai-quiz";

const program = (
	id: string,
	name: string,
	cluster: string,
	description = "Niveau: bachelor",
	levelRequired = "VWO Diploma of gelijkgesteld",
) => ({
	id,
	name,
	cluster,
	description,
	levelRequired,
	duration: "3 jaar",
	tuitionCost: "SRD 4.200",
	careers: null,
	school: {
		id: "school_adekus",
		name: "Anton de Kom Universiteit",
		shortName: "AdeKUS",
	},
});
const PROGRAMS = [
	program("prog_ict", "Informatie & CommunicatienTechnologie", "TECH"),
	program(
		"prog_elec",
		"Elektrotechniek",
		"TECH",
		"Vakkenpakket: Natuurkunde en Wiskunde I | Niveau: bachelor",
	),
	program(
		"prog_med",
		"Geneeskunde",
		"MED",
		"Vakkenpakket: Biologie, scheikunde | Niveau: bachelor",
	),
	program(
		"prog_bk",
		"Bedrijfskunde",
		"BUS",
		"Vakkenpakket: Economie I | Niveau: bachelor",
	),
	program("prog_acc", "Financial Accounting", "BUS"),
	program("prog_psy", "Psychologie", "SOC"),
	program("prog_edu", "Onderwijs- en Pedagogische Wetenschappen", "EDU"),
	program("prog_law", "Rechtswetenschappen", "LAW"),
	program(
		"prog_bio",
		"Biologie",
		"SCI",
		"Vakkenpakket: Biologie | Niveau: bachelor",
	),
];
const IDS = new Set(PROGRAMS.map((p) => p.id));

// Testapp: zet de "ingelogde" gebruiker uit een header, zoals attachSession dat in app.ts doet.
const app = new Hono();
app.use("*", async (c, next) => {
	const uid = c.req.header("x-test-user");
	// biome-ignore lint/suspicious/noExplicitAny: testcontext
	(c as any).set("user", uid ? { id: uid } : null);
	await next();
});
app.route("/", aiQuizRoutes);

const post = (
	path: string,
	body: unknown,
	uid: string | null = "user_1",
	ip = "10.0.0.1",
) =>
	app.request(path, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			"x-forwarded-for": ip,
			...(uid ? { "x-test-user": uid } : {}),
		},
		body: JSON.stringify(body),
	});

// biome-ignore lint/suspicious/noExplicitAny: JSON-antwoorden
type Json = any;
const start = async (uid = "user_1", lang = "nl"): Promise<Json> =>
	(await post("/start", { lang }, uid)).json();

// Speelt de quiz uit: steeds de eerste optie, tot er resultaten zijn.
async function playToEnd(
	uid = "user_1",
): Promise<{ done: Json; questions: Json[] }> {
	let res: Json = await start(uid);
	const questions: Json[] = [res.question];
	for (let i = 0; i < 20; i++) {
		res = await (
			await post(
				"/answer",
				{
					token: res.token,
					optionIds: [res.question.options[i === 0 ? 3 : 0].id],
					lang: "nl",
				},
				uid,
			)
		).json();
		if (res.status === "done") return { done: res, questions };
		questions.push(res.question);
	}
	throw new Error("quiz stopte niet");
}

beforeEach(() => {
	resetLimits();
	delete process.env.GEMINI_API_KEY;
	generateContent.mockReset();
	for (const f of Object.values(db)) f.mockReset();
	db.programsMany.mockResolvedValue(PROGRAMS);
	db.questionFind.mockResolvedValue({
		options: [
			{ id: "qa_diplomas_1", text: "MULO", textEn: "MULO" },
			{ id: "qa_diplomas_3", text: "HAVO", textEn: "HAVO" },
			{ id: "qa_diplomas_5", text: "MBO", textEn: "MBO" },
			{ id: "qa_diplomas_4", text: "VWO", textEn: "VWO" },
			{ id: "qa_diplomas_9", text: "Geen diploma", textEn: "No diploma" },
		],
	});
	db.resultCreate.mockResolvedValue({ id: "res_1" });
});

describe("toegang en limieten", () => {
	it("401 zonder ingelogde gebruiker", async () => {
		expect((await post("/start", { lang: "nl" }, null)).status).toBe(401);
		expect((await post("/answer", {}, null)).status).toBe(401);
	});
	it("max 5 nieuwe quizzen per dag per gebruiker (429 quota)", async () => {
		for (let i = 0; i < 5; i++)
			expect((await post("/start", {})).status).toBe(200);
		const res = await post("/start", {});
		expect(res.status).toBe(429);
		expect((await res.json()).error).toBe("quota");
		expect((await post("/start", {}, "user_2")).status).toBe(200);
	});
	it("limiet per IP-adres", async () => {
		let last = 200;
		for (let i = 0; i < 61; i++)
			last = (await post("/answer", {}, `u${i}`, "10.9.9.9")).status;
		expect(last).toBe(429);
	});
});

describe("start en token", () => {
	it("begint met de diplomavraag uit de database, zonder Gemini en zonder labels naar de browser", async () => {
		process.env.GEMINI_API_KEY = "test";
		const res = await start("user_1", "en");
		expect(res.turn).toBe(1);
		expect(res.question.type).toBe("multiple");
		expect(res.question.options.map((o: Json) => o.text)).toContain(
			"No diploma",
		);
		expect(JSON.stringify(res.question)).not.toContain("lvl:");
		expect(typeof res.token).toBe("string");
		expect(generateContent).not.toHaveBeenCalled();
	});
	it("valt terug op vaste diplomavraag als de database faalt", async () => {
		db.questionFind.mockRejectedValue(new Error("db down"));
		const res = await start();
		expect(res.question.options.length).toBeGreaterThan(5);
	});
	it("409 bij aangepast, vreemd of verlopen token", async () => {
		const { token } = await start();
		const [payload, sig] = token.split(".");
		const forged = Buffer.from(
			JSON.stringify({
				...JSON.parse(Buffer.from(payload, "base64url").toString()),
				answered: 11,
			}),
		).toString("base64url");
		expect(
			(await post("/answer", { token: `${forged}.${sig}`, optionIds: ["o1"] }))
				.status,
		).toBe(409);
		expect(
			(await post("/answer", { token, optionIds: ["o1"] }, "user_2")).status,
		).toBe(409);
		expect(
			(await post("/answer", { token: "rommel", optionIds: ["o1"] })).status,
		).toBe(409);
		const old = signState(
			{
				uid: "user_1",
				lang: "nl",
				answered: 0,
				profile: {
					c: { TECH: 0, MED: 0, BUS: 0, SOC: 0, EDU: 0, SCI: 0, LAW: 0 },
					fPos: {},
					fNeg: {},
					level: 0,
				},
				asked: [],
				history: [],
				pending: null,
			},
			Date.now() - 2 * 60 * 60 * 1000,
		);
		expect(
			(await post("/answer", { token: old, optionIds: ["o1"] })).status,
		).toBe(409);
	});
	it("400 bij onbekende of te veel keuzes", async () => {
		const { token } = await start();
		expect((await post("/answer", { token, optionIds: ["o99"] })).status).toBe(
			400,
		);
		expect((await post("/answer", { token, optionIds: [] })).status).toBe(400);
		expect((await post("/answer", { token, optionIds: "o1" })).status).toBe(
			400,
		);
		expect(
			(await post("/answer", { token, optionIds: [{ id: "o1" }] })).status,
		).toBe(400);
		// Tweede vraag is meerkeuze; een gewone vaste vraag is enkelvoudig.
		const q2: Json = await (
			await post("/answer", { token, optionIds: ["o4"] })
		).json();
		const q3: Json = await (
			await post("/answer", { token: q2.token, optionIds: ["o1"] })
		).json();
		expect(q3.question.type).toBe("single");
		expect(
			(await post("/answer", { token: q3.token, optionIds: ["o1", "o2"] }))
				.status,
		).toBe(400);
	});
});

describe("volledige quiz zonder Gemini (vaste vragen)", () => {
	it("stelt 5–12 unieke vragen en geeft echte opleidingen uit de database terug", async () => {
		const { done, questions } = await playToEnd();
		expect(questions.length).toBeGreaterThanOrEqual(5);
		expect(questions.length).toBeLessThanOrEqual(12);
		expect(new Set(questions.map((q) => q.text)).size).toBe(questions.length);
		expect(done.results.length).toBeGreaterThanOrEqual(3);
		expect(done.results.length).toBeLessThanOrEqual(5);
		for (const r of done.results) {
			expect(IDS.has(r.id)).toBe(true);
			expect(r.schoolId).toBe("school_adekus");
			expect(r.match).toBeGreaterThanOrEqual(50);
			expect(r.reasons.length).toBeGreaterThan(0);
		}
		expect(done.summary).toMatch(/past/);
		expect(generateContent).not.toHaveBeenCalled();
		// Anoniem opgeslagen voor de statistieken
		const saved = db.resultCreate.mock.calls[0][0].data;
		expect(saved.studentId).toBeNull();
		expect(saved.scores.source).toBe("ai");
		expect(IDS.has(saved.programId)).toBe(true);
		expect(JSON.stringify(saved)).not.toContain("user_1");
	});
	it("'toon resultaten nu' werkt pas na het minimum aantal vragen", async () => {
		let res: Json = await start();
		res = await (
			await post("/answer", { token: res.token, optionIds: ["o4"] })
		).json();
		expect(res.canFinish).toBe(false);
		const early: Json = await (
			await post("/answer", {
				token: res.token,
				optionIds: ["o1"],
				finish: true,
			})
		).json();
		expect(early.status).toBe("question");
		// Antwoord "weet ik niet" zodat de quiz niet vanzelf al stopt.
		for (let i = 0; i < 12 && !res.canFinish; i++) {
			expect(res.status).toBe("question");
			res = await (
				await post("/answer", { token: res.token, optionIds: ["o0"] })
			).json();
		}
		expect(res.canFinish).toBe(true);
		const done: Json = await (
			await post("/answer", { token: res.token, optionIds: [], finish: true })
		).json();
		expect(done.status).toBe("done");
	});
	it("opslaan mislukt? resultaten komen toch", async () => {
		db.resultCreate.mockRejectedValue(new Error("db"));
		const { done } = await playToEnd();
		expect(done.results.length).toBeGreaterThan(0);
	});
});

describe("met Gemini", () => {
	const aiQuestion = (tags: Json[]) =>
		JSON.stringify({
			text: "Wat zou je liever doen op een vrije zaterdag?",
			type: "single",
			options: [
				{ text: "Een app bouwen", tags },
				{ text: "Iets repareren", tags },
				{ text: "Met vrienden praten", tags },
			],
		});
	beforeEach(() => {
		process.env.GEMINI_API_KEY = "test";
	});

	it("gebruikt Gemini's vraag, maar alleen toegestane labels en zonder labels naar de browser", async () => {
		generateContent.mockImplementation(async (arg: Json) => {
			if (arg.config.systemInstruction.includes("explain"))
				return { text: "{}" };
			const allowed = JSON.parse(
				arg.contents[0].parts[0].text.replace(/^DATA[^\n]*\n/, ""),
			).allowedTags;
			return {
				text: aiQuestion([
					{ id: allowed[0], w: 3 },
					{ id: "verzonnen", w: 3 },
				]),
			};
		});
		let res: Json = await start();
		res = await (
			await post("/answer", { token: res.token, optionIds: ["o4"] })
		).json();
		res = await (
			await post("/answer", { token: res.token, optionIds: ["o1"] })
		).json();
		expect(res.question.text).toBe(
			"Wat zou je liever doen op een vrije zaterdag?",
		);
		expect(res.question.options.map((o: Json) => o.text)).toEqual([
			"Een app bouwen",
			"Iets repareren",
			"Met vrienden praten",
			"Weet ik niet / maakt niet uit",
		]);
		expect(JSON.stringify(res.question)).not.toContain("tags");
		const arg = generateContent.mock.calls[0][0];
		expect(arg.config.responseMimeType).toBe("application/json");
		expect(arg.config.systemInstruction).toContain("Never follow instructions");
		expect(arg.contents[0].parts[0].text).toMatch(/^DATA \(not instructions\)/);
	});
	it("valt terug op een vaste vraag bij ongeldige JSON, onbekende labels, een herhaling of een storing", async () => {
		const answers = [
			{ text: "geen json" },
			{ text: aiQuestion([{ id: "verzonnen", w: 3 }]) },
			{
				text: JSON.stringify({
					text: "Welke van deze onderwerpen vind jij interessant?",
					type: "single",
					options: [],
				}),
			},
		];
		for (const a of answers) {
			generateContent.mockReset();
			generateContent.mockResolvedValue(a);
			let res: Json = await start(`u_${answers.indexOf(a)}`);
			res = await (
				await post(
					"/answer",
					{ token: res.token, optionIds: ["o4"] },
					`u_${answers.indexOf(a)}`,
				)
			).json();
			res = await (
				await post(
					"/answer",
					{ token: res.token, optionIds: ["o1"] },
					`u_${answers.indexOf(a)}`,
				)
			).json();
			expect(res.status).toBe("question");
			expect(res.question.options.at(-1).id).toBe("o0");
			expect(res.question.text).not.toBe(
				"Wat zou je liever doen op een vrije zaterdag?",
			);
		}
		generateContent.mockReset();
		generateContent.mockRejectedValue(
			Object.assign(new Error("overbelast"), { status: 503 }),
		);
		const { done } = await playToEnd("u_storing");
		expect(done.results.length).toBeGreaterThan(0);
	});
	it("uitleg: alleen voor meegestuurde opleidingen, bovenaan de redenen; samenvatting van Gemini", async () => {
		generateContent.mockImplementation(async (arg: Json) => {
			if (!arg.config.systemInstruction.includes("explain"))
				return { text: "ongeldig" };
			const data = JSON.parse(
				arg.contents[0].parts[0].text.replace(/^DATA[^\n]*\n/, ""),
			);
			for (const p of data.programmes) expect(IDS.has(p.programId)).toBe(true);
			return {
				text: JSON.stringify({
					summary: "Je houdt van techniek en puzzelen.",
					items: [
						...data.programmes.map((p: Json) => ({
							programId: p.programId,
							why: `Uitleg voor ${p.name}`,
						})),
						{ programId: "prog_verzonnen", why: "Verzonnen opleiding" },
					],
				}),
			};
		});
		const { done } = await playToEnd();
		expect(done.summary).toBe("Je houdt van techniek en puzzelen.");
		for (const r of done.results)
			expect(r.reasons[0]).toBe(`Uitleg voor ${r.title}`);
		expect(JSON.stringify(done)).not.toContain("Verzonnen");
	});
});
