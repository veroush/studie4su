import { beforeEach, describe, expect, it, vi } from "vitest";
import { PROGRAMS, SCHOOLS } from "../../../prisma/catalogue";
import seedSource from "../../../prisma/seed.ts?raw";

const { db } = vi.hoisted(() => ({ db: { programsMany: vi.fn() } }));
vi.mock("../../db", () => ({
	prisma: { studyProgram: { findMany: db.programsMany } },
}));

import quizRoutes from "./quiz";

// De echte catalogus, in de vorm waarin Prisma hem teruggeeft.
const ROWS = PROGRAMS.map((p) => {
	const school = SCHOOLS.find((s) => s.id === p.schoolId);
	return {
		...p,
		school: {
			id: p.schoolId,
			name: school?.name ?? "",
			shortName: school?.shortName ?? null,
		},
	};
});

// biome-ignore lint/suspicious/noExplicitAny: JSON-antwoorden
type Json = any;
const post = (body: unknown) =>
	quizRoutes.request("/recommend", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});
const recommend = async (answers: Json, lang = "nl"): Promise<Json> =>
	(await post({ answers, lang })).json();
const ids = (res: Json): string[] => res.results.map((r: Json) => r.id);
const isMaster = (r: Json) =>
	/niveau: (pre |post )?master/i.test(r.description);

// Leerlingen zoals de quizpagina ze verstuurt.
const CARE = {
	diplomas: ["HAVO"],
	certificates: ["Geen certificaten"],
	interests: [
		"Gezondheidszorg en medisch",
		"Sociale wetenschappen en hulpverlening",
	],
	subjectStrengths: ["Biologie"],
	learningStyle: "Praktisch: met mijn handen werken en direct toepassen",
	preferredField: "Gezondheidszorg en Medisch",
	careerDirection: "Mensen helpen en sociaal werk doen",
};
const FARM = {
	...CARE,
	interests: ["Landbouw en biologie"],
	preferredField: "Landbouw en Biologie",
	careerDirection: "Ondernemerschap en vrijheid",
};
const ART = {
	...CARE,
	interests: ["Kunst en creatief"],
	subjectStrengths: ["Geschiedenis", "Talen (Nederlands, Engels)"],
	preferredField: "Sociale Wetenschappen",
	careerDirection: "Creatief en innovatief werk",
};

beforeEach(() => {
	db.programsMany.mockReset();
	db.programsMany.mockResolvedValue(ROWS);
});

describe("POST /recommend: nieuwe opleidingen komen naar boven", () => {
	it("HAVO + zorg: verpleegkunde bij COVAB hoort erbij", async () => {
		expect(ids(await recommend(CARE))).toContain("prog_covab_verpleegkunde");
	});
	it("HAVO + landbouw: landbouwopleidingen, geen natuurkunde of wiskunde", async () => {
		const res = ids(await recommend(FARM));
		expect(res).toContain("prog_ba2"); // Agronomie (PTC)
		expect(res).toContain("prog_usti_ispa");
		expect(res).not.toContain("prog_aa14");
		expect(res).not.toContain("prog_aa24");
	});
	it("HAVO + kunst: kunst en muziek horen erbij", async () => {
		const res = ids(await recommend(ART));
		expect(res).toContain("prog_ahkco_kunsten");
		expect(res).toContain("prog_cons_music");
	});
	it.each([
		["Biologie", "Lerarenopleiding Biologie"],
		["Wiskunde", "Lerarenopleiding Wiskunde"],
	])("onderwijs + sterk in %s: %s staat bovenaan", async (subject, title) => {
		const res = await recommend({
			...CARE,
			interests: ["Onderwijs en jongeren"],
			subjectStrengths: [subject],
			preferredField: "Onderwijs en Pedagogie",
			careerDirection: "Stabiliteit en zekerheid",
		});
		expect(res.results[0].title).toBe(title);
	});
	it("VWO + milieu: Milieuwetenschappen hoort erbij, ook al staat die in TECH", async () => {
		const res = await recommend({
			...CARE,
			diplomas: ["VWO"],
			interests: ["Natuur en milieu"],
			subjectStrengths: ["Aardrijkskunde"],
			learningStyle: "Mix van theorie en praktijk",
			preferredField: "Natuur- en Milieuwetenschappen",
			careerDirection: "Maatschappelijke impact maken",
		});
		expect(ids(res)).toContain("prog_aa13");
	});
	it("de volgorde van de database maakt niet uit", async () => {
		const first = ids(await recommend(CARE));
		db.programsMany.mockResolvedValue([...ROWS].reverse());
		expect(ids(await recommend(CARE))).toEqual(first);
	});
});

describe("POST /recommend: niveau", () => {
	it.each([
		["zorg", CARE],
		["landbouw", FARM],
		["kunst", ART],
	])("geen masters voor een HAVO-leerling (%s)", async (_name, answers) => {
		expect((await recommend(answers)).results.some(isMaster)).toBe(false);
	});
	it("met een hbo-diploma vervalt de straf voor masters", async () => {
		const LAW = {
			...CARE,
			interests: ["Recht en bestuur"],
			subjectStrengths: ["Geschiedenis"],
			learningStyle: "Theoretisch: lezen, schrijven en analyseren",
			preferredField: "Recht en Bestuur",
			careerDirection: "Stabiliteit en zekerheid",
		};
		expect((await recommend(LAW)).results.some(isMaster)).toBe(false);
		const hbo = await recommend({ ...LAW, diplomas: ["HAVO", "HBO"] });
		expect(hbo.results.some(isMaster)).toBe(true);
	});
	it("een vwo-opleiding blijft zichtbaar voor HAVO, met een waarschuwing", async () => {
		const res = await recommend(CARE);
		const med = res.results.find((r: Json) => r.id === "prog_aa8");
		expect(med?.reasons.join(" ")).toContain("Let op");
	});
});

describe("POST /recommend: antwoord van de API", () => {
	it("houdt dezelfde vorm als voorheen", async () => {
		const res = await recommend(CARE);
		expect(Object.keys(res).sort()).toEqual([
			"results",
			"scores",
			"success",
			"topCluster",
		]);
		expect(res.success).toBe(true);
		expect(res.topCluster).toBe("MED");
		expect(res.scores.MED).toBeGreaterThan(res.scores.TECH);
		expect(res.results.length).toBeGreaterThanOrEqual(3);
		expect(res.results.length).toBeLessThanOrEqual(5);
		for (const r of res.results) {
			expect(Object.keys(r).sort()).toEqual([
				"cluster",
				"description",
				"duration",
				"id",
				"match",
				"reasons",
				"requiredLevel",
				"school",
				"schoolId",
				"title",
				"tuitionCost",
			]);
			expect(r.match).toBeGreaterThanOrEqual(50);
			expect(r.match).toBeLessThanOrEqual(98);
			expect(r.reasons.length).toBeGreaterThan(0);
		}
	});
	it("geeft redenen in de gekozen taal", async () => {
		expect((await recommend(CARE, "nl")).results[0].reasons[0]).toMatch(
			/^Past bij/,
		);
		expect((await recommend(CARE, "en")).results[0].reasons[0]).toMatch(
			/^Matches your/,
		);
	});
	it("400 zonder antwoorden, en lege of rare antwoorden crashen niet", async () => {
		expect((await post({})).status).toBe(400);
		const empty = await recommend({});
		expect(empty.topCluster).toBe("TECH");
		expect(empty.results.length).toBeGreaterThan(0);
		const odd = await post({
			answers: { interests: "x", diplomas: [1, null], preferredField: 5 },
		});
		expect(odd.status).toBe(200);
	});
});

// quiz.ts herkent antwoorden aan hun exacte tekst. Wijzigt een tekst in de seed, dan faalt dit.
describe("antwoordteksten uit prisma/seed.ts", () => {
	const plain = (s: string) => s.replace(/\\(.)/g, "$1");
	const options = [
		...seedSource.matchAll(
			/\btext: '((?:[^'\\]|\\.)*)',\s*textEn: '((?:[^'\\]|\\.)*)',\s*weights: \{([^}]*)\}/g,
		),
	]
		.filter((m) => m[3].trim() !== "")
		.map((m) => [plain(m[1]), plain(m[2])]);

	it("vindt alle antwoorden die meetellen", () => {
		expect(options.length).toBe(46);
	});
	it.each(options)("%s / %s telt in beide talen even zwaar", async (nl, en) => {
		const a = await recommend({ interests: [nl] });
		const b = await recommend({ interests: [en] });
		expect(
			Object.values(a.scores as Record<string, number>).some((n) => n > 0),
		).toBe(true);
		expect(b.scores).toEqual(a.scores);
		expect(ids(b)).toEqual(ids(a));
	});
});
