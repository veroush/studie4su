import { describe, expect, it } from "vitest";
import { PROGRAMS } from "../../../prisma/catalogue";
import {
	applyTags,
	askedAfter,
	confidence,
	DIMENSIONS,
	distribution,
	eligibility,
	emptyProfile,
	MAX_TURNS,
	MIN_TURNS,
	matchPct,
	pickDimensions,
	rank,
	reasonsFor,
	selectResults,
	shouldStop,
} from "./engine";
import {
	diplomaLevel,
	indexPrograms,
	type ProgramRow,
	programFacets,
	requiredLevelOf,
} from "./facets";
import {
	dimensionQuestion,
	interestsQuestion,
	levelQuestion,
} from "./templates";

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

// Speelt een quiz met vaste vragen: liked = dimensies waar de leerling "ja" op zegt.
function play(level: string, interests: string[], liked: string[]) {
	let profile = emptyProfile();
	const lq = levelQuestion("nl");
	const lvl = lq.options.find((o) => o.text === level);
	if (!lvl) throw new Error(`onbekend niveau ${level}`);
	profile = applyTags(profile, lvl.tags);
	const chosen = interestsQuestion("nl").options.filter((o) =>
		interests.includes(o.text),
	);
	profile = applyTags(
		profile,
		chosen.flatMap((o) => o.tags),
	);
	let asked = askedAfter(
		[],
		chosen.flatMap((o) => o.tags),
		true,
	);
	let answered = 2;
	const questions: string[] = [];
	for (;;) {
		const ranked = rank(profile, programs);
		const dims = pickDimensions(ranked, asked, 2);
		if (
			shouldStop(answered, distribution(ranked), dims[0]?.h ?? 0) ||
			!dims.length
		)
			return { ranked, answered, questions, profile };
		const d = dims[0].id;
		questions.push(d);
		profile = applyTags(profile, [{ id: d, w: liked.includes(d) ? 3 : -1 }]);
		asked = askedAfter(asked, [], false).concat(d);
		answered++;
	}
}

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
	it("applyTags is puur en verwerkt facetten, clusters en niveau", () => {
		const p0 = emptyProfile();
		const p1 = applyTags(p0, [
			{ id: "computers", w: 3 },
			{ id: "c:MED", w: 2 },
			{ id: "math", w: -2 },
			{ id: "lvl:3", w: 1 },
			{ id: "bestaat-niet", w: 9 },
		]);
		expect(p0).toEqual(emptyProfile());
		expect(p1.fPos.computers).toBe(3);
		expect(p1.fNeg.math).toBe(2);
		expect(p1.c.MED).toBe(2);
		expect(p1.c.TECH).toBeGreaterThan(0); // lean van "computers"
		expect(p1.level).toBe(3);
		expect(applyTags(p1, [{ id: "lvl:1", w: 1 }]).level).toBe(3); // hoogste niveau blijft
	});
	it("straft opleidingen boven het niveau van de leerling, maar verbergt ze niet", () => {
		expect(eligibility(3, 4)).toBeLessThan(0);
		expect(eligibility(4, 4)).toBe(0);
		expect(eligibility(0, 4)).toBe(0);
		const vwo = applyTags(emptyProfile(), [
			{ id: "lvl:3", w: 1 },
			{ id: "c:BUS", w: 3 },
			{ id: "business", w: 3 },
			{ id: "leadership", w: 3 },
		]);
		const ranked = rank(vwo, programs);
		expect(ranked.map((r) => r.program.id)).toContain("p_mba");
		expect(ranked.findIndex((r) => r.program.id === "p_mba")).toBeGreaterThan(
			ranked.findIndex((r) => r.program.id === "p_bk"),
		);
	});
	it("verdeling telt op tot 1 en zekerheid stijgt met een duidelijk profiel", () => {
		const flat = distribution(rank(emptyProfile(), programs));
		expect(flat.reduce((a, b) => a + b, 0)).toBeCloseTo(1);
		const sharp = distribution(
			rank(
				applyTags(emptyProfile(), [
					{ id: "c:EDU", w: 5 },
					{ id: "teaching", w: 3 },
				]),
				programs,
			),
		);
		expect(confidence(sharp)).toBeGreaterThan(confidence(flat));
	});
	it("matchPct blijft tussen 50 en 98", () => {
		expect(matchPct(-1)).toBe(50);
		expect(matchPct(100)).toBe(98);
	});
});

describe("adaptieve vragen", () => {
	it("kiest dimensies die de kandidaten splitsen en herhaalt nooit", () => {
		const ranked = rank(
			applyTags(emptyProfile(), [{ id: "c:TECH", w: 3 }]),
			programs,
		);
		const first = pickDimensions(ranked, [], 2);
		expect(first.length).toBe(2);
		for (const d of first) expect(DIMENSIONS).toContain(d.id);
		const again = pickDimensions(
			ranked,
			first.map((d) => d.id),
			5,
		);
		for (const d of again) expect(first.map((x) => x.id)).not.toContain(d.id);
	});
	it("na de brede startvraag tellen alleen de gekozen richtingen als gevraagd", () => {
		expect(
			askedAfter(
				["anchor:interests"],
				[
					{ id: "c:TECH", w: 3 },
					{ id: "computers", w: 1 },
				],
				true,
			),
		).toEqual(["anchor:interests", "c:TECH"]);
		expect(
			askedAfter(
				["math"],
				[
					{ id: "math", w: 3 },
					{ id: "lvl:3", w: 1 },
				],
				false,
			),
		).toEqual(["math"]);
	});
	it("stopt pas na MIN_TURNS en uiterlijk bij MAX_TURNS", () => {
		const certain = [0.9, 0.05, 0.05];
		expect(shouldStop(MIN_TURNS - 1, certain, 1)).toBe(false);
		expect(shouldStop(MIN_TURNS, certain, 1)).toBe(true);
		expect(
			shouldStop(
				MIN_TURNS,
				[0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1],
				0.9,
			),
		).toBe(false);
		expect(
			shouldStop(
				MIN_TURNS,
				[0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1],
				0.9,
				true,
			),
		).toBe(true);
		expect(shouldStop(MAX_TURNS, [0.1, 0.9], 1)).toBe(true);
	});
	it("vaste vragen hebben een 'weet ik niet'-optie en geldige labels", () => {
		const q = dimensionQuestion("computers", "nl", "q3");
		expect(q?.options.at(-1)?.id).toBe("o0");
		expect(
			q?.options.every((o) => o.tags.every((t) => t.id === "computers")),
		).toBe(true);
		expect(dimensionQuestion("c:LAW", "en", "q4")?.text).toContain("law");
		expect(dimensionQuestion("bestaat-niet", "nl", "q5")).toBeNull();
	});
});

describe("persona's komen bij de juiste opleiding uit", () => {
	const cases: [string, string, string[], string[], string][] = [
		[
			"ICT",
			"MBO",
			["Technologie en computers"],
			["computers", "creative"],
			"p_ict",
		],
		[
			"arts",
			"VWO",
			["Gezondheid en zorg"],
			["health", "people", "biology"],
			"p_med",
		],
		[
			"leraar",
			"VWO",
			["Onderwijs en jongeren"],
			["teaching", "people"],
			"p_edu",
		],
		["jurist", "VWO", ["Recht en bestuur"], ["law", "language"], "p_law"],
		[
			"accountant",
			"HAVO",
			["Economie en business"],
			["finance", "data", "math"],
			"p_acc",
		],
	];
	it.each(cases)("%s", (_name, level, interests, liked, expected) => {
		const { ranked, answered, questions } = play(level, interests, liked);
		expect(answered).toBeGreaterThanOrEqual(MIN_TURNS);
		expect(answered).toBeLessThanOrEqual(MAX_TURNS);
		expect(new Set(questions).size).toBe(questions.length);
		expect(
			selectResults(ranked)
				.slice(0, 3)
				.map((r) => r.program.id),
		).toContain(expected);
	});
	it("geeft 3 tot 5 unieke resultaten met redenen", () => {
		const { ranked, profile } = play("VWO", ["Gezondheid en zorg"], ["health"]);
		const res = selectResults(ranked);
		expect(res.length).toBeGreaterThanOrEqual(3);
		expect(res.length).toBeLessThanOrEqual(5);
		expect(new Set(res.map((r) => r.program.id)).size).toBe(res.length);
		for (const r of res)
			expect(reasonsFor(r, profile, "nl").length).toBeGreaterThan(0);
		expect(reasonsFor(res[0], profile, "en").join(" ")).toMatch(/[a-z]/);
	});
});
