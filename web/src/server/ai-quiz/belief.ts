// web/src/server/ai-quiz/belief.ts
// De kern van de AI-quiz, zoals Akinator: elke opleiding heeft een kans, elk antwoord maakt
// passende opleidingen kansrijker, en de volgende vraag is er een die de meeste twijfel wegneemt.
// Geen enkel antwoord sluit een opleiding uit, dus een vergissing is later te herstellen.
// Pure logica: geen database, geen AI. De kansen worden steeds opnieuw uit de antwoorden berekend.
import {
	CLUSTERS,
	type Cluster,
	type IndexedProgram,
	isCluster,
	LEVEL_LABELS,
} from "./facets";
import {
	type Answer,
	BANK,
	BANK_BY_ID,
	type BankQuestion,
	questionValue,
	type Stage,
	type Text,
	UNKNOWN,
} from "./questions";

/** Een antwoord. `weak` = door Gemini afgeleid uit eigen woorden; dat telt minder zwaar. */
export type Given = { q: string; a: Answer; weak?: true };
export type Progress = {
	/** Hoogste niveau (facets.ts), 0 = onbekend. */
	level: number;
	given: Given[];
	/** Opleidingen waarvan de leerling zei dat ze niet passen. */
	rejected: string[];
};

export const MIN_QUESTIONS = 10; // eerder raden we niet
export const MAX_QUESTIONS = 20;
export const FINISH_FROM = 8; // vanaf hier mag de leerling zelf stoppen
export const EXTRA_QUESTIONS = 5; // extra vragen na "past niet bij mij"
export const MAX_GUESSES = 3;
const SURE = 0.8; // zo zeker moeten we zijn van het soort opleiding

// Kans op elk antwoord (ja … nee) als een opleiding helemaal wel of helemaal niet bij de vraag past.
const IF_FITS = [0.56, 0.26, 0.1, 0.05, 0.03];
const IF_NOT = [0.03, 0.05, 0.1, 0.26, 0.56];
// Algemene vragen zeggen minder over één opleiding dan specifieke.
const TRUST: Record<Stage, number> = { 1: 0.8, 2: 0.95, 3: 1, 4: 0.8 };
const WEAK_POWER = 0.6;

export type Model = {
	programs: IndexedProgram[];
	/** Opleidingen met hetzelfde onderwerp en niveau, bijv. Werktuigbouwkunde op vier scholen. */
	family: string[];
	familySize: Map<string, number>;
	values: Map<string, number[]>;
};

export function buildModel(programs: IndexedProgram[]): Model {
	const family = programs.map((p) => {
		const main = Object.entries(p.facets)
			.filter(([, v]) => v >= 0.35)
			.map(([k]) => k)
			.sort();
		return `${p.cluster}|${main.join(",")}|${p.requiredLevel >= 4 ? "M" : "B"}`;
	});
	const familySize = new Map<string, number>();
	for (const f of family) familySize.set(f, (familySize.get(f) ?? 0) + 1);
	return {
		programs,
		family,
		familySize,
		values: new Map(
			BANK.map((q) => [q.id, programs.map((p) => questionValue(q, p))]),
		),
	};
}

const normalize = (a: number[]) => {
	const sum = a.reduce((s, x) => s + x, 0);
	return sum > 0 ? a.map((x) => x / sum) : a;
};
export const entropy = (a: number[]) =>
	a.reduce((s, x) => (x > 0 ? s - x * Math.log2(x) : s), 0);

/** Vooropleiding: een master zonder bachelor kan niet; één niveau te laag is alleen lastig. */
function levelFactor(level: number, required: number): number {
	if (!level || !required || level >= required) return 1;
	return required >= 4 ? 0.02 : 0.4;
}

function likelihood(q: BankQuestion, value: number, a: Answer): number {
	const x = 0.5 + (value - 0.5) * TRUST[q.stage];
	return x * IF_FITS[a] + (1 - x) * IF_NOT[a];
}
/** Zegt dit antwoord iets? "Weet ik niet" nooit; "nee" niet als het "maakt niet uit" betekent. */
const isNeutral = (q: BankQuestion, a: Answer) =>
	a === UNKNOWN || (!!q.oneSided && a > UNKNOWN);

/** De kans per opleiding na alle antwoorden (telt op tot 1). */
export function computeBelief(model: Model, progress: Progress): number[] {
	const rejected = new Set(progress.rejected);
	const rejectedFamilies = new Set(
		model.family.filter((_, i) => rejected.has(model.programs[i].id)),
	);
	let belief = model.programs.map((p, i) => {
		if (rejected.has(p.id)) return 0;
		// Aanbod op veel scholen mag een richting niet vanzelf bovenaan zetten.
		const base = 1 / Math.sqrt(model.familySize.get(model.family[i]) ?? 1);
		const similar = rejectedFamilies.has(model.family[i]) ? 0.5 : 1;
		return base * similar * levelFactor(progress.level, p.requiredLevel);
	});
	belief = normalize(belief);
	for (const { q: id, a, weak } of progress.given) {
		const q = BANK_BY_ID.get(id);
		const values = model.values.get(id);
		if (!q || !values || isNeutral(q, a)) continue;
		belief = normalize(
			belief.map((b, i) => {
				const l = likelihood(q, values[i], a);
				return b * (weak ? l ** WEAK_POWER : l);
			}),
		);
	}
	return belief;
}

/** Kans per soort opleiding, hoogste. */
export function topFamily(model: Model, belief: number[]): number {
	const mass = new Map<string, number>();
	belief.forEach((b, i) => {
		mass.set(model.family[i], (mass.get(model.family[i]) ?? 0) + b);
	});
	return Math.max(0, ...mass.values());
}

/** Ongeveer hoeveel opleidingen er nog in de race zijn. */
export const remaining = (belief: number[]) =>
	Math.max(1, Math.round(2 ** entropy(belief)));

/** 0 = geen idee, 1 = helemaal zeker. */
export const confidence = (belief: number[]) =>
	belief.length < 2
		? 1
		: Math.max(
				0,
				Math.round((1 - entropy(belief) / Math.log2(belief.length)) * 100) /
					100,
			);

/** Aantal getikte antwoorden, de vooropleiding meegeteld. */
export const answeredCount = (progress: Progress) =>
	1 + progress.given.filter((g) => !g.weak).length;

/**
 * Voegt antwoorden uit eigen woorden toe. Had de leerling die vraag al beantwoord, dan geldt het
 * nieuwste antwoord: wie zich bedenkt, moet niet vastzitten aan een eerdere tik.
 */
export function mergeSignals(given: Given[], signals: Given[]): Given[] {
	const known = new Set(given.map((g) => g.q));
	return [
		...given.map((g) => {
			const newer = signals.find((s) => s.q === g.q);
			return newer ? { ...g, a: newer.a } : g;
		}),
		...signals.filter((s) => !known.has(s.q)),
	];
}

type Candidate = { q: BankQuestion; gain: number };

function allowedNow(
	q: BankQuestion,
	n: number,
	progress: Progress,
	model: Model,
	belief: number[],
	focused: boolean,
): boolean {
	if (q.minLevel && progress.level < q.minLevel) return false;
	if (q.stage === 1) return n <= 9;
	if (q.stage === 2) return n >= 6;
	if (n < 8) return false;
	if (q.stage === 4) return focused;
	// Een specifiek onderwerp alleen als het al kansrijk is: dus geen vraag over mijnbouw aan
	// iemand die daar nog niets van heeft laten merken.
	const values = model.values.get(q.id) ?? [];
	return belief.reduce((s, b, i) => (values[i] >= 0.6 ? s + b : s), 0) >= 0.15;
}

/** Alle vragen die nu mogen, met hoeveel twijfel ze naar verwachting wegnemen (bits). */
export function rankQuestions(
	model: Model,
	belief: number[],
	progress: Progress,
): Candidate[] {
	const n = answeredCount(progress);
	const asked = new Set(progress.given.map((g) => g.q));
	const base = entropy(belief);
	const focused = topFamily(model, belief) > 0.45 || 2 ** base < 8;
	const out: Candidate[] = [];
	for (const q of BANK) {
		if (asked.has(q.id)) continue;
		if (!allowedNow(q, n, progress, model, belief, focused)) continue;
		const values = model.values.get(q.id) ?? [];
		let expected = 0;
		for (const a of [0, 1, 2, 3, 4] as Answer[]) {
			const joint = belief.map((b, i) => b * likelihood(q, values[i], a));
			const pa = joint.reduce((s, x) => s + x, 0);
			expected += pa * (isNeutral(q, a) ? base : entropy(normalize(joint)));
		}
		out.push({ q, gain: base - expected });
	}
	return out.sort((a, b) => b.gain - a.gain);
}

/** Kiest willekeurig uit de beste vragen (max 3), zodat de quiz niet elke keer hetzelfde is. */
export function pickQuestion(
	ranked: Candidate[],
	random: () => number = Math.random,
): BankQuestion | null {
	// Een vraag die niets oplevert (alle opleidingen scoren gelijk) slaan we over.
	const useful = ranked.filter((c) => c.gain > 0.005);
	if (!useful.length) return null;
	const best = useful
		.filter((c) => c.gain >= 0.85 * useful[0].gain)
		.slice(0, 3);
	return best[Math.min(best.length - 1, Math.floor(random() * best.length))].q;
}

/**
 * Tijd om te raden? `guessedAt` = bij hoeveel antwoorden de vorige gok was (null = nog niet geraden).
 */
export function shouldGuess(
	model: Model,
	belief: number[],
	ranked: Candidate[],
	n: number,
	guessedAt: number | null,
): boolean {
	if (!ranked.some((c) => c.gain > 0.005)) return true;
	if (
		guessedAt === null ? n >= MAX_QUESTIONS : n >= guessedAt + EXTRA_QUESTIONS
	)
		return true;
	if (guessedAt === null ? n < MIN_QUESTIONS : n < guessedAt + 2) return false;
	return (
		topFamily(model, belief) >= SURE &&
		(ranked[0].gain < 0.12 || Math.max(...belief) > 0.6)
	);
}

// ── Resultaat ────────────────────────────────────────────────────────────────────────────────
const YES_SHARE = [1, 0.75, 0.5, 0.25, 0];
const STAGE_WEIGHT: Record<Stage, number> = { 1: 1, 2: 1.3, 3: 1.6, 4: 0.8 };

/** Hoe goed de antwoorden bij de opleiding passen, als percentage (50-98). */
export function matchPercent(
	model: Model,
	index: number,
	progress: Progress,
): number {
	let sum = 0;
	let weight = 0;
	for (const { q: id, a } of progress.given) {
		const q = BANK_BY_ID.get(id);
		const v = model.values.get(id)?.[index];
		if (!q || v === undefined || isNeutral(q, a)) continue;
		const w = STAGE_WEIGHT[q.stage] * Math.abs(YES_SHARE[a] - 0.5) * 2;
		sum += w * (1 - Math.abs(YES_SHARE[a] - v));
		weight += w;
	}
	const agreement = weight ? sum / weight : 0.5;
	const required = model.programs[index].requiredLevel;
	const short = progress.level > 0 && progress.level < required ? 12 : 0;
	const pct = 50 + 96 * (agreement - 0.5) - short;
	return Math.round(Math.max(50, Math.min(98, pct)));
}

/** Past de vooropleiding bij de toelatingseisen? Null als een van beide onbekend is. */
function levelReason(level: number, required: number): Text | null {
	if (!level || !required) return null;
	if (level < required)
		return {
			nl: `Let op: hiervoor heb je meestal ${LEVEL_LABELS.nl[required]} nodig`,
			en: `Note: this usually requires ${LEVEL_LABELS.en[required]}`,
		};
	return {
		nl: "Je vooropleiding past bij de toelatingseisen",
		en: "Your prior education fits the admission requirements",
	};
}

/** Vaste redenen op basis van de eigen antwoorden (ook als Gemini niet beschikbaar is). */
export function reasonsFor(
	model: Model,
	index: number,
	progress: Progress,
): Text[] {
	const out: { text: Text; s: number; stage: Stage }[] = [];
	for (const { q: id, a } of progress.given) {
		const q = BANK_BY_ID.get(id);
		const v = model.values.get(id)?.[index];
		if (!q || v === undefined || isNeutral(q, a)) continue;
		if (q.fact) {
			const text = a < UNKNOWN && v === 1 ? q.factYes : null;
			const no = a > UNKNOWN && v === 0 ? q.factNo : null;
			const reason = text ?? no;
			if (reason) out.push({ text: reason, s: 0.5, stage: 4 });
		} else if (a < UNKNOWN && v >= 0.6) {
			out.push({
				text: {
					nl: `Past bij jou: ${q.label.nl}`,
					en: `Suits you: ${q.label.en}`,
				},
				s: v * YES_SHARE[a] * STAGE_WEIGHT[q.stage],
				stage: q.stage,
			});
		}
	}
	// Hooguit één reden per fase: drie keer bijna hetzelfde zegt niets extra's.
	const reasons = out
		.sort((x, y) => y.s - x.s)
		.filter((r, i, all) => all.findIndex((x) => x.stage === r.stage) === i)
		.slice(0, 3)
		.map((r) => r.text);
	const required = model.programs[index].requiredLevel;
	const level = levelReason(progress.level, required);
	if (level) reasons.push(level);
	if (!reasons.length)
		reasons.push({
			nl: "Algemene match met jouw profiel",
			en: "General match with your profile",
		});
	return reasons;
}

/** Weten we genoeg voor een eerlijke gok? Zonder één "ja" is elke opleiding een slag in de lucht. */
export function hasMatch(
	model: Model,
	belief: number[],
	progress: Progress,
): boolean {
	const likes = progress.given.some(
		(g) => g.a < UNKNOWN && (BANK_BY_ID.get(g.q)?.stage ?? 4) < 4,
	);
	return likes && topFamily(model, belief) >= 0.08;
}

/** De gok (eerste) en maximaal vier andere kansrijke opleidingen, als index in model.programs. */
export function pickResults(belief: number[]): number[] {
	const order = belief
		.map((b, i) => ({ b, i }))
		.filter((x) => x.b > 0)
		.sort((x, y) => y.b - x.b);
	const best = order[0]?.b ?? 0;
	return order
		.slice(0, 5)
		.filter((x, k) => k < 3 || x.b >= 0.02 * best)
		.map((x) => x.i);
}

/** Kans per studierichting (voor de statistieken en de samenvatting). */
export function clusterMass(
	model: Model,
	belief: number[],
): Record<Cluster, number> {
	const mass = Object.fromEntries(CLUSTERS.map((c) => [c, 0])) as Record<
		Cluster,
		number
	>;
	model.programs.forEach((p, i) => {
		if (isCluster(p.cluster)) mass[p.cluster] += belief[i];
	});
	for (const c of CLUSTERS) mass[c] = Math.round(mass[c] * 100) / 100;
	return mass;
}

/** De onderwerpen waar de leerling "ja" of "waarschijnlijk" op zei (voor de statistieken). */
export function likedFacets(given: Given[]): Record<string, number> {
	const out: Record<string, number> = {};
	for (const { q: id, a } of given) {
		const q = BANK_BY_ID.get(id);
		if (q?.stage !== 3 || a >= UNKNOWN) continue;
		for (const facet of Object.keys(q.f ?? {})) out[facet] = YES_SHARE[a];
	}
	return out;
}
