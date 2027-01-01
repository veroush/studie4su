import { describe, expect, it } from "vitest";
import { PROGRAMS } from "../../../prisma/catalogue";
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

describe("facetten en niveaus", () => {
	it("elke opleiding uit de fixture krijgt minstens één facet", () => {
		for (const p of programs)
			expect(Object.keys(p.facets).length, p.name).toBeGreaterThan(0);
	});
	// Faalt dit na een nieuwe opleiding? Voeg dan een zoekwoord of facet toe in facets.ts,
	// anders kan de quiz de opleiding niet van andere onderscheiden.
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
