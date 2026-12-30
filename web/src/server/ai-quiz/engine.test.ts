import { describe, expect, it } from "vitest";
import { PROGRAMS } from "../../../prisma/catalogue";
import {
	eligibility,
	emptyProfile,
	matchPct,
	type Profile,
	rank,
	reasonsFor,
	selectResults,
} from "./engine";
import {
	diplomaLevel,
	indexPrograms,
	type ProgramRow,
	programFacets,
	requiredLevelOf,
} from "./facets";

// Echte namen/teksten uit prisma/seed.ts (ingekort).
const row = (
	id: string,
	name: string,
	cluster: string,
	description: string,
	levelRequired: string | null = "VWO Diploma of gelijkgesteld",
): ProgramRow => ({
	id,
	name,
	cluster,
	description,
	levelRequired,
	duration: "3 jaar",
	tuitionCost: "SRD 4.200",
	careers: null,
	school: { id: "school_adekus", name: "AdeKUS" },
});
const FIXTURE = [
	row(
		"p_ict",
		"Informatie & CommunicatienTechnologie",
		"TECH",
		"Niveau: bachelor",
		"Een middelbare school diploma van: VWO HAVO NATIN",
	),
	row(
		"p_elec",
		"Elektrotechniek",
		"TECH",
		"Vakkenpakket: Natuurkunde en Wiskunde I | Niveau: bachelor",
	),
	row(
		"p_wtb",
		"Werktuigbouwkunde",
		"TECH",
		"Vakkenpakket: Wiskunde 1, Natuurkunde en Scheikunde | Niveau: bachelor",
	),
	row(
		"p_infra",
		"Infrastructuur–Civiele Techniek",
		"TECH",
		"Vakkenpakket: Wiskunde I, Natuurkunde en Scheikunde | Niveau: bachelor",
	),
	row(
		"p_agro",
		"Agronomie",
		"TECH",
		"Vakkenpakket: Wiskunde Natuurkunde Biologie en Scheikunde | Niveau: bachelor",
	),
	row(
		"p_med",
		"Geneeskunde",
		"MED",
		"Vakkenpakket: Biologie, natuurkunde, scheikunde en wiskunde-1 | Niveau: bachelor",
	),
	row(
		"p_fysio",
		"Fysiotherapie",
		"MED",
		"Vakkenpakket: Wiskunde 1, Scheikunde, Natuurkunde, Biologie | Niveau: bachelor",
	),
	row(
		"p_bk",
		"Bedrijfskunde",
		"BUS",
		"Vakkenpakket: Economie I | Economie II | Wiskunde | Niveau: bachelor",
	),
	row(
		"p_acc",
		"Financial Accounting",
		"BUS",
		"Vakkenpakket: Wiskunde/Statistiek Economie 1 | Niveau: bachelor",
		"Een havo-, vwo-, mbo-4-diploma",
	),
	row(
		"p_mkt",
		"Marketing Management",
		"BUS",
		"Vakkenpakket: Wiskunde/Statistiek Economie 1 | Niveau: bachelor",
		"Een havo-, vwo-, mbo-4-diploma",
	),
	row(
		"p_mba",
		"Master of Business Administration",
		"BUS",
		"Niveau: master",
		"Degree A Bachelor degree",
	),
	row(
		"p_psy",
		"Psychologie",
		"SOC",
		"Vakkenpakket: Nederlands | Engels | Wiskunde | Niveau: bachelor",
	),
	row(
		"p_hist",
		"Geschiedenis",
		"SOC",
		"Vakkenpakket: Elk pakket geeft toegang | Niveau: bachelor",
	),
	row(
		"p_edu",
		"Onderwijs- en Pedagogische Wetenschappen",
		"EDU",
		"Niveau: bachelor",
	),
	row(
		"p_bio",
		"Biologie",
		"SCI",
		"Vakkenpakket: Biologie | Natuurkunde | Scheikunde | Wiskunde | Niveau: bachelor",
	),
	row(
		"p_law",
		"Rechtswetenschappen",
		"LAW",
		"Vakkenpakket: Nederlands | Engels | Wiskunde | Niveau: bachelor",
	),
];
const programs = indexPrograms(FIXTURE);
const profile = (
	c: Partial<Profile["c"]>,
	fPos: Profile["fPos"],
	level: number,
): Profile => {
	const p = emptyProfile();
	return { ...p, c: { ...p.c, ...c }, fPos, level };
};

describe("facetten en niveaus", () => {
	it("elke opleiding uit de fixture krijgt minstens één facet", () => {
		for (const p of programs)
			expect(Object.keys(p.facets).length, p.name).toBeGreaterThan(0);
	});
	// Faalt dit na een nieuwe opleiding? Voeg dan een zoekwoord of facet toe in facets.ts,
	// anders kunnen beide quizzen de opleiding niet van andere onderscheiden.
	it("elke opleiding uit de catalogus wordt herkend", () => {
		const unknown = PROGRAMS.filter(
			(p) => !Object.keys(programFacets(p)).length,
		).map((p) => p.id);
		// FHR Prebachelor is een algemeen voorbereidend jaar zonder eigen onderwerp.
		expect(unknown).toEqual(["prog_ca10"]);
	});
	it("ICT-opleidingen tellen niet als media", () => {
		expect(
			programFacets({
				name: "Informatie & Communicatie Technologie",
				description: null,
				careers: null,
			}).media,
		).toBeUndefined();
	});
	it("zoekwoorden matchen alleen aan het begin van een woord", () => {
		expect(
			programFacets({
				name: "Werktuigbouwkunde",
				description: null,
				careers: null,
			}).construction,
		).toBeUndefined();
		expect(
			programFacets({
				name: "Rechtswetenschappen",
				description: null,
				careers: null,
			}).research,
		).toBeUndefined();
		expect(
			programFacets({
				name: "Informatie & CommunicatienTechnologie",
				description: null,
				careers: null,
			}).creative,
		).toBeUndefined();
		expect(
			programFacets({ name: "Bouwkunde", description: null, careers: null })
				.construction,
		).toBeGreaterThan(0);
	});
	it("leidt diploma- en toelatingsniveaus af", () => {
		expect(diplomaLevel("MULO")).toBe(1);
		expect(diplomaLevel("HAVO")).toBe(2);
		expect(diplomaLevel("NATIN diploma")).toBe(2);
		expect(diplomaLevel("VWO")).toBe(3);
		expect(diplomaLevel("HBO")).toBe(4);
		expect(diplomaLevel("Universitair diploma")).toBe(5);
		expect(diplomaLevel("Geen diploma")).toBe(0);
		expect(
			requiredLevelOf({
				description: "Niveau: master",
				levelRequired: "Degree",
			}),
		).toBe(4);
		expect(
			requiredLevelOf({
				description: "Niveau: bachelor",
				levelRequired: "VWO Diploma of gelijkgesteld",
			}),
		).toBe(3);
		expect(
			requiredLevelOf({
				description: "",
				levelRequired: "Een havo-, vwo-, mbo-4-diploma",
			}),
		).toBe(2);
		expect(
			requiredLevelOf({
				description: "",
				levelRequired:
					"Een diploma op het niveau van Voorbereidend Wetenschappelijk...",
			}),
		).toBe(3);
		expect(requiredLevelOf({ description: null, levelRequired: null })).toBe(0);
	});
});

describe("profiel en score", () => {
	it("straft opleidingen boven het niveau van de leerling, maar verbergt ze niet", () => {
		expect(eligibility(3, 4)).toBeLessThan(0);
		expect(eligibility(4, 4)).toBe(0);
		expect(eligibility(0, 4)).toBe(0);
		const vwo = profile({ BUS: 6 }, { business: 3, leadership: 3 }, 3);
		const ranked = rank(vwo, programs);
		expect(ranked.map((r) => r.program.id)).toContain("p_mba");
		expect(ranked.findIndex((r) => r.program.id === "p_mba")).toBeGreaterThan(
			ranked.findIndex((r) => r.program.id === "p_bk"),
		);
	});
	it("matchPct blijft tussen 50 en 98", () => {
		expect(matchPct(-1)).toBe(50);
		expect(matchPct(100)).toBe(98);
	});
	it("geeft 3 tot 5 unieke resultaten met redenen", () => {
		const care = profile({ MED: 5 }, { health: 3 }, 3);
		const res = selectResults(rank(care, programs));
		expect(res[0].program.cluster).toBe("MED");
		expect(res.length).toBeGreaterThanOrEqual(3);
		expect(res.length).toBeLessThanOrEqual(5);
		expect(new Set(res.map((r) => r.program.id)).size).toBe(res.length);
		for (const r of res)
			expect(reasonsFor(r, care, "nl").length).toBeGreaterThan(0);
		expect(reasonsFor(res[0], care, "en").join(" ")).toMatch(/health/);
	});
});
