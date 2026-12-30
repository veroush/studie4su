import { describe, expect, it } from "vitest";
import { PROGRAMS, SCHOOLS } from "../../../prisma/catalogue";
import {
	answeredCount,
	buildModel,
	computeBelief,
	EXTRA_QUESTIONS,
	type Given,
	hasMatch,
	MAX_QUESTIONS,
	MIN_QUESTIONS,
	matchPercent,
	type Progress,
	pickQuestion,
	pickResults,
	rankQuestions,
	reasonsFor,
	remaining,
	shouldGuess,
	topFamily,
} from "./belief";
import { FACETS, indexPrograms, type ProgramRow } from "./facets";
import { isWrongLanguage } from "./prompts";
import {
	ANSWERS,
	type Answer,
	BANK,
	BANK_BY_ID,
	type BankQuestion,
	isEvening,
	isShort,
	LEVEL_TEXT,
	levelOptions,
	tuitionIsLow,
} from "./questions";

// De echte catalogus, met de scholen erbij zoals Prisma ze teruggeeft.
const schools = new Map(SCHOOLS.map((s) => [s.id, s]));
const rows = PROGRAMS.map((p) => ({
	...p,
	school: schools.get(p.schoolId) ?? null,
})) as ProgramRow[];
const programs = indexPrograms(rows);
const model = buildModel(programs);
const indexOf = (id: string) => {
	const i = programs.findIndex((p) => p.id === id);
	if (i < 0) throw new Error(`onbekende opleiding ${id}`);
	return i;
};

/** Vaste reeks "willekeurige" getallen, zodat elke testrun hetzelfde is. */
function seeded(seed: number) {
	let s = seed;
	return () => {
		s = (s * 1664525 + 1013904223) % 4294967296;
		return s / 4294967296;
	};
}
/** Het eerlijke antwoord van een leerling bij wie opleiding i precies past. */
const honest =
	(i: number) =>
	(q: BankQuestion): Answer => {
		const v = model.values.get(q.id)?.[i] ?? 0;
		return v >= 0.75 ? 0 : v >= 0.55 ? 1 : v >= 0.45 ? 2 : v >= 0.25 ? 3 : 4;
	};

function play(
	level: number,
	answer: (q: BankQuestion, nth: number) => Answer,
	random: () => number,
	given: Given[] = [],
) {
	const progress: Progress = { level, given: [...given], rejected: [] };
	const asked: BankQuestion[] = [];
	for (;;) {
		const belief = computeBelief(model, progress);
		const ranked = rankQuestions(model, belief, progress);
		const n = answeredCount(progress);
		const next = shouldGuess(model, belief, ranked, n, null)
			? null
			: pickQuestion(ranked, random);
		if (!next) return { progress, belief, asked, n };
		progress.given.push({ q: next.id, a: answer(next, asked.length) });
		asked.push(next);
	}
}

describe("vragenbank", () => {
	it("elke vraag heeft een eigen id en tekst in de juiste taal", () => {
		expect(new Set(BANK.map((q) => q.id)).size).toBe(BANK.length);
		expect(new Set(BANK.map((q) => q.nl)).size).toBe(BANK.length);
		for (const q of [...BANK, { id: "level", ...LEVEL_TEXT, label: null }]) {
			expect(q.nl, q.id).not.toBe(q.en);
			expect(q.nl.endsWith("?") && q.en.endsWith("?"), q.id).toBe(true);
			expect(isWrongLanguage(q.nl, "nl"), q.nl).toBe(false);
			expect(isWrongLanguage(q.en, "en"), q.en).toBe(false);
			if (!q.label) continue;
			expect(q.label.nl && q.label.en, q.id).toBeTruthy();
			expect(isWrongLanguage(q.label.nl, "nl"), q.label.nl).toBe(false);
			expect(isWrongLanguage(q.label.en, "en"), q.label.en).toBe(false);
		}
	});
	it("gebruikt alleen bestaande facetten en dekt elk onderwerp", () => {
		const known = new Set(FACETS.map((f) => f.id));
		const covered = new Set(BANK.flatMap((q) => Object.keys(q.f ?? {})));
		for (const f of covered) expect(known).toContain(f);
		for (const f of known) expect(covered).toContain(f);
	});
	it("vragen over de leerling noemen geen studierichting", () => {
		const studyWords =
			/techniek|technology|recht\b|\blaw\b|economie|econom|geneeskunde|medicine|onderwijs|education|studie|\bstudy|opleiding|program/i;
		for (const q of BANK.filter((x) => x.stage === 1 && !x.minLevel)) {
			expect(q.nl).not.toMatch(studyWords);
			expect(q.en).not.toMatch(studyWords);
		}
	});
	it("elke vraag met zoekwoorden herkent een opleiding uit de catalogus", () => {
		for (const q of BANK.filter((x) => x.words))
			expect(Math.max(...(model.values.get(q.id) ?? [])), q.id).toBe(1);
	});
	it("leest kosten, vorm en duur alleen als ze er echt staan", () => {
		expect(tuitionIsLow("SRD 5.000 per jaar (2026-2027)")).toBe(1);
		expect(tuitionIsLow("USD 1.500 per jaar")).toBe(0);
		expect(tuitionIsLow("€ 1.750 per jaar + € 100 e-books")).toBe(0);
		expect(tuitionIsLow("€ 500 + SRD 250 inschrijfgeld")).toBeNull();
		expect(
			tuitionIsLow("Niet gepubliceerd, vraag na bij de school"),
		).toBeNull();
		expect(
			tuitionIsLow("SRD 5.000 inschrijfgeld + collegegeld (vraag na)"),
		).toBeNull();
		expect(tuitionIsLow(null)).toBeNull();
		expect(isEvening("4 jaar (deeltijd, avond)")).toBe(1);
		expect(isEvening("4 jaar (voltijd)")).toBe(0);
		expect(isEvening("4 jaar")).toBeNull();
		expect(isShort("2,5 jaar")).toBe(1);
		expect(isShort("5 maanden")).toBe(1);
		expect(isShort("4 jaar (avond)")).toBe(0);
		expect(isShort(null)).toBeNull();
	});
	it("vraag 1 leest het niveau uit de diploma-opties", () => {
		const opts = levelOptions([
			{ text: "Universitair diploma", textEn: "University degree" },
			{ text: "Geen diploma", textEn: null },
		]);
		expect(opts.map((o) => o.level)).toEqual([5, 0]);
		expect(opts[1].text.en).toBe("Geen diploma");
		expect(levelOptions().length).toBeGreaterThan(5);
	});
});

describe("van algemeen naar specifiek", () => {
	it("begint met minstens vijf vragen over de leerling zelf en herhaalt niets", () => {
		const random = seeded(3);
		for (const id of ["prog_covab_verpleegkunde", "prog_ba9", "prog_aa20"]) {
			const i = indexOf(id);
			const { asked } = play(3, honest(i), random);
			expect(asked.slice(0, 5).map((q) => q.stage)).toEqual([1, 1, 1, 1, 1]);
			expect(asked.slice(0, 7).every((q) => q.stage <= 2)).toBe(true);
			expect(new Set(asked.map((q) => q.id)).size).toBe(asked.length);
		}
	});
	it("vraagt alleen naar een onderwerp dat al kansrijk is", () => {
		const nurse = indexOf("prog_covab_verpleegkunde");
		const { progress } = play(2, honest(nurse), seeded(5));
		const belief = computeBelief(model, progress);
		const ids = rankQuestions(model, belief, progress).map((c) => c.q.id);
		expect(ids).not.toContain("t-earth");
		expect(ids).not.toContain("x-oil");
	});
	it("de mastervraag is alleen voor wie een bachelor heeft", () => {
		const ids = (level: number) => {
			const p: Progress = { level, given: [], rejected: [] };
			return rankQuestions(model, computeBelief(model, p), p).map(
				(c) => c.q.id,
			);
		};
		expect(ids(2)).not.toContain("master");
		expect(ids(4)).toContain("master");
	});
	it("niet elke quiz begint met dezelfde vraag", () => {
		const p: Progress = { level: 3, given: [], rejected: [] };
		const ranked = rankQuestions(model, computeBelief(model, p), p);
		const random = seeded(1);
		const first = new Set(
			Array.from({ length: 30 }, () => pickQuestion(ranked, random)?.id),
		);
		expect(first.size).toBeGreaterThan(1);
	});
});

describe("kansen", () => {
	it("tellen op tot 1; weet ik niet verandert niets; niets valt definitief af", () => {
		const base: Progress = { level: 0, given: [], rejected: [] };
		const before = computeBelief(model, base);
		expect(before.reduce((a, b) => a + b, 0)).toBeCloseTo(1);
		expect(
			computeBelief(model, { ...base, given: [{ q: "help", a: 2 }] }),
		).toEqual(before);
		const no = computeBelief(model, {
			...base,
			given: BANK.filter((q) => q.stage < 4).map((q) => ({ q: q.id, a: 4 })),
		});
		for (const b of no) expect(b).toBeGreaterThan(0);
	});
	it("'nee' bij kosten betekent 'maakt niet uit'", () => {
		const base: Progress = { level: 0, given: [], rejected: [] };
		expect(
			computeBelief(model, { ...base, given: [{ q: "s-cost", a: 4 }] }),
		).toEqual(computeBelief(model, base));
		expect(
			computeBelief(model, { ...base, given: [{ q: "s-cost", a: 0 }] }),
		).not.toEqual(computeBelief(model, base));
	});
	it("eigen woorden tellen minder zwaar dan een getikt antwoord", () => {
		const i = indexOf("prog_covab_verpleegkunde");
		const p = (given: Given[]) =>
			computeBelief(model, { level: 2, given, rejected: [] })[i];
		const none = p([]);
		const weak = p([{ q: "t-health", a: 0, weak: true }]);
		const tapped = p([{ q: "t-health", a: 0 }]);
		expect(weak).toBeGreaterThan(none);
		expect(tapped).toBeGreaterThan(weak);
	});
	it("eigen woorden tellen niet als gestelde vraag", () => {
		expect(
			answeredCount({
				level: 2,
				given: [{ q: "help", a: 0, weak: true }],
				rejected: [],
			}),
		).toBe(1);
	});
	it("masters vallen bijna weg zonder bachelor", () => {
		const share = (level: number) => {
			const b = computeBelief(model, { level, given: [], rejected: [] });
			return b.reduce(
				(s, x, i) => (programs[i].requiredLevel >= 4 ? s + x : s),
				0,
			);
		};
		expect(share(3)).toBeLessThan(0.02);
		expect(share(4)).toBeGreaterThan(0.1);
	});
	it("een afgewezen opleiding komt niet terug en verwante worden minder kansrijk", () => {
		const i = indexOf("prog_aa23"); // Werktuigbouwkunde AdeKUS
		const twin = indexOf("prog_ba11"); // Werktuigbouwkunde PTC
		const { progress } = play(3, honest(i), seeded(7));
		const before = computeBelief(model, progress);
		const after = computeBelief(model, {
			...progress,
			rejected: ["prog_aa23"],
		});
		expect(after[i]).toBe(0);
		expect(pickResults(after)).not.toContain(i);
		const other = indexOf("prog_covab_verpleegkunde");
		expect(after[twin] / after[other]).toBeLessThan(
			before[twin] / before[other],
		);
	});
});

describe("raden", () => {
	it("nooit vóór het minimum, altijd bij het maximum, en na een afwijzing binnen 5 vragen", () => {
		const progress: Progress = {
			level: 2,
			given: ["t-health", "d-care", "x-nursing", "help", "calm"].map((q) => ({
				q,
				a: 0 as Answer,
			})),
			rejected: [],
		};
		const sure = computeBelief(model, progress);
		const ranked = [{ q: BANK[0], gain: 0.05 }];
		expect(topFamily(model, sure)).toBeGreaterThan(0.8);
		const at = (n: number, guessedAt: number | null) =>
			shouldGuess(model, sure, ranked, n, guessedAt);
		expect(at(MIN_QUESTIONS - 1, null)).toBe(false);
		expect(at(MIN_QUESTIONS, null)).toBe(true);
		const flat = computeBelief(model, { level: 0, given: [], rejected: [] });
		const open = [{ q: BANK[0], gain: 0.5 }];
		expect(shouldGuess(model, flat, open, MAX_QUESTIONS - 1, null)).toBe(false);
		expect(shouldGuess(model, flat, open, MAX_QUESTIONS, null)).toBe(true);
		expect(shouldGuess(model, flat, open, 12, 12)).toBe(false);
		expect(shouldGuess(model, flat, open, 12 + EXTRA_QUESTIONS, 12)).toBe(true);
		expect(shouldGuess(model, flat, [], 3, null)).toBe(true);
	});
	it.each([
		["overal 'weet ik niet'", 2],
		["overal 'nee'", 4],
	] as [string, Answer][])("%s: eerlijk geen match", (_name, a) => {
		const { progress, belief, n } = play(3, () => a, seeded(9));
		expect(n).toBe(MAX_QUESTIONS);
		expect(hasMatch(model, belief, progress)).toBe(false);
	});
	it("herstelt van één verkeerd antwoord", () => {
		const random = seeded(13);
		const ids = [
			"prog_covab_verpleegkunde",
			"prog_ba9",
			"prog_unasat_se",
			"prog_aa17",
			"prog_cons_music",
			"prog_iol_wiskunde",
		];
		for (const id of ids) {
			const i = indexOf(id);
			const { belief } = play(
				programs[i].requiredLevel || 3,
				(q, nth) => {
					const a = honest(i)(q);
					return nth === 3 ? ((4 - a) as Answer) : a;
				},
				random,
			);
			expect(pickResults(belief), id).toContain(i);
		}
	});
	it("geeft redenen in beide talen en een match tussen 50 en 98%", () => {
		const i = indexOf("prog_covab_verpleegkunde");
		const { progress, belief } = play(2, honest(i), seeded(17));
		const results = pickResults(belief);
		expect(results[0]).toBe(i);
		expect(results.length).toBeGreaterThanOrEqual(3);
		expect(results.length).toBeLessThanOrEqual(5);
		for (const r of results) {
			const pct = matchPercent(model, r, progress);
			expect(pct).toBeGreaterThanOrEqual(50);
			expect(pct).toBeLessThanOrEqual(98);
			for (const reason of reasonsFor(model, r, progress)) {
				expect(reason.nl).toBeTruthy();
				expect(isWrongLanguage(reason.en, "en"), reason.en).toBe(false);
			}
		}
		expect(reasonsFor(model, i, progress)[0].en).toMatch(/^Suits you: /);
	});
});

// Speelt de quiz voor elke opleiding uit de catalogus, met een leerling bij wie die precies past.
// Zakt dit na een nieuwe opleiding of vraag? Dan is iets niet meer goed te onderscheiden.
describe("simulatie met de echte catalogus", () => {
	const results = (seed: number, wrong: number, unsure: number) => {
		const random = seeded(seed);
		let hits = 0;
		let questions = 0;
		programs.forEach((p, i) => {
			const { belief, n } = play(
				p.requiredLevel || 3,
				(q) => {
					const x = random();
					if (x < unsure) return 2;
					const a = honest(i)(q);
					return x < unsure + wrong ? ((4 - a) as Answer) : a;
				},
				random,
			);
			questions += n;
			if (pickResults(belief).includes(i)) hits++;
		});
		return {
			top5: hits / programs.length,
			questions: questions / programs.length,
		};
	};
	it("consequente antwoorden: bijna altijd in de top 5", () => {
		const r = results(21, 0, 0);
		expect(r.top5).toBeGreaterThan(0.95);
		expect(r.questions).toBeLessThan(16);
	});
	it("5% vergissingen en 10% twijfel: meestal in de top 5", () => {
		expect(results(22, 0.05, 0.1).top5).toBeGreaterThan(0.8);
	});
	it("het aantal overgebleven opleidingen krimpt", () => {
		const i = indexOf("prog_unasat_se");
		const { progress, belief } = play(2, honest(i), seeded(23));
		const start = computeBelief(model, { ...progress, given: [] });
		expect(remaining(start)).toBeGreaterThan(80);
		expect(remaining(belief)).toBeLessThan(10);
	});
	it("de antwoorden staan in de volgorde ja tot nee", () => {
		expect(ANSWERS.map((a) => a.id)).toEqual([
			"yes",
			"probably",
			"unknown",
			"probably-not",
			"no",
		]);
		expect(BANK_BY_ID.size).toBe(BANK.length);
	});
});
