// web/src/server/ai-quiz/engine.ts
// Deterministische kern van de AI-quiz: profiel bijwerken, opleidingen scoren, bepalen welke
// vraag het meeste oplevert (zoals Akinator) en wanneer we genoeg weten. Geen database, geen AI:
// alles hier is pure logica, zodat de uitkomst voorspelbaar en testbaar is.
import {
	CLUSTER_LABELS,
	CLUSTERS,
	type Cluster,
	FACET_BY_ID,
	FACETS,
	type IndexedProgram,
	isCluster,
	LEVEL_LABELS,
} from "./facets";

export type Lang = "nl" | "en";
/** Een label op een antwoordoptie: facet-id, "c:<CLUSTER>" of "lvl:<niveau>", met gewicht w. */
export type Tag = { id: string; w: number };

export type Profile = {
	c: Record<Cluster, number>;
	fPos: Record<string, number>;
	fNeg: Record<string, number>;
	/** Hoogste behaalde niveau (zie LEVEL_LABELS), 0 = onbekend. */
	level: number;
};

export const MIN_TURNS = 5;
export const MAX_TURNS = 12;
// Aantal kandidaten waarover we de volgende vraag kiezen. Ruim genoeg voor alle opleidingen van één
// richting: EDU heeft er 28 en TECH 34. Bij een kleiner aantal vallen gelijke scores alfabetisch af.
const TOP_K = 40;
const BETA = 6; // hoe scherp de kansverdeling over opleidingen is
const W_CLUSTER = 1.0;
const W_FACET = 0.8;
const W_NEG = 0.5;
const MAX_SCORE = W_CLUSTER + W_FACET;

export const emptyProfile = (): Profile => ({
	c: { TECH: 0, MED: 0, BUS: 0, SOC: 0, EDU: 0, SCI: 0, LAW: 0 },
	fPos: {},
	fNeg: {},
	level: 0,
});

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Alle dimensies waarover de quiz een vraag kan stellen: facetten met zoekwoorden + de 7 clusters. */
export const DIMENSIONS: string[] = [
	...FACETS.filter((f) => f.name?.length).map((f) => f.id),
	...CLUSTERS.map((c) => `c:${c}`),
];
export const isDimension = (id: string) => DIMENSIONS.includes(id);

/** Past de labels van een gekozen antwoord toe. Geeft een nieuw profiel terug (geen mutatie). */
export function applyTags(profile: Profile, tags: Tag[]): Profile {
	const next: Profile = {
		c: { ...profile.c },
		fPos: { ...profile.fPos },
		fNeg: { ...profile.fNeg },
		level: profile.level,
	};
	for (const { id, w } of tags) {
		if (!Number.isFinite(w)) continue;
		if (id.startsWith("lvl:")) {
			const lvl = Number(id.slice(4));
			if (Number.isInteger(lvl) && lvl >= 0 && lvl <= 5)
				next.level = Math.max(next.level, lvl);
			continue;
		}
		if (id.startsWith("c:")) {
			const cl = id.slice(2);
			if (isCluster(cl)) next.c[cl] = round2(next.c[cl] + w);
			continue;
		}
		const facet = FACET_BY_ID.get(id);
		if (!facet || w === 0) continue;
		if (w > 0) next.fPos[id] = round2((next.fPos[id] ?? 0) + w);
		else next.fNeg[id] = round2((next.fNeg[id] ?? 0) - w);
		// Een facet zegt ook iets over de richting: half gewicht naar de bijbehorende clusters.
		for (const [cl, lean] of Object.entries(facet.lean ?? {})) {
			if (isCluster(cl))
				next.c[cl] = round2(next.c[cl] + 0.5 * w * (lean ?? 0));
		}
	}
	return next;
}

export type ScoreParts = {
	cluster: number;
	facet: number;
	neg: number;
	elig: number;
};
export type Ranked = {
	program: IndexedProgram;
	score: number;
	parts: ScoreParts;
};

function normalizedClusters(
	c: Record<Cluster, number>,
): Record<Cluster, number> {
	const vals = CLUSTERS.map((k) => c[k]);
	const min = Math.min(...vals);
	const max = Math.max(...vals);
	const out = {} as Record<Cluster, number>;
	for (const k of CLUSTERS) out[k] = max > min ? (c[k] - min) / (max - min) : 0;
	return out;
}

/** Straf als de leerling (nog) niet het vereiste niveau heeft. Onbekend = geen straf. */
export function eligibility(level: number, required: number): number {
	if (!level || !required || level >= required) return 0;
	return -Math.min(1, 0.5 * (required - level));
}

export function rank(profile: Profile, programs: IndexedProgram[]): Ranked[] {
	const cn = normalizedClusters(profile.c);
	const posNorm = Math.sqrt(
		Object.values(profile.fPos).reduce((s, v) => s + v * v, 0),
	);
	const negMax = Math.max(0, ...Object.values(profile.fNeg));
	return programs
		.map((program) => {
			const cluster = isCluster(program.cluster) ? cn[program.cluster] : 0;
			let facet = 0;
			let neg = 0;
			for (const [f, v] of Object.entries(program.facets)) {
				if (posNorm > 0 && profile.fPos[f])
					facet += (profile.fPos[f] / posNorm) * v;
				if (negMax > 0 && profile.fNeg[f])
					neg += (profile.fNeg[f] / negMax) * v;
			}
			const elig = eligibility(profile.level, program.requiredLevel);
			const parts = { cluster, facet, neg: Math.min(1, neg), elig };
			const score =
				W_CLUSTER * cluster + W_FACET * facet - W_NEG * parts.neg + elig;
			return { program, score, parts };
		})
		.sort(
			(a, b) =>
				b.score - a.score || a.program.name.localeCompare(b.program.name),
		);
}

/** Kansverdeling over de gerangschikte opleidingen (softmax). */
export function distribution(ranked: Ranked[]): number[] {
	if (!ranked.length) return [];
	const max = ranked[0].score;
	const exps = ranked.map((r) => Math.exp(BETA * (r.score - max)));
	const sum = exps.reduce((a, b) => a + b, 0);
	return exps.map((e) => e / sum);
}

/** 0 = geen idee, 1 = helemaal zeker (1 − genormaliseerde entropie). */
export function confidence(probs: number[]): number {
	if (probs.length < 2) return 1;
	const h = -probs.reduce((s, p) => (p > 0 ? s + p * Math.log(p) : s), 0);
	return round2(Math.max(0, 1 - h / Math.log(probs.length)));
}

const binaryEntropy = (q: number) =>
	q <= 0 || q >= 1 ? 0 : -(q * Math.log2(q) + (1 - q) * Math.log2(1 - q));

// Alleen een duidelijk aanwezig facet telt (een vak dat alleen in het vakkenpakket staat is zwak).
const PRESENT = 0.35;
const hasDimension = (p: IndexedProgram, dim: string) =>
	dim.startsWith("c:")
		? p.cluster === dim.slice(2)
		: (p.facets[dim] ?? 0) >= PRESENT;

/**
 * Kiest de dimensies die de huidige top-kandidaten het best in tweeën splitsen (hoogste entropie),
 * zoals Akinator. Dimensies die al gevraagd zijn komen niet terug.
 */
export function pickDimensions(
	ranked: Ranked[],
	asked: string[],
	n = 2,
): { id: string; h: number }[] {
	const top = ranked.slice(0, TOP_K);
	const probs = distribution(top);
	const done = new Set(asked);
	const open = DIMENSIONS.filter((d) => !done.has(d));
	const splitting = open
		.map((id) => {
			const q = top.reduce(
				(s, r, i) => (hasDimension(r.program, id) ? s + probs[i] : s),
				0,
			);
			return { id, h: round2(binaryEntropy(q)) };
		})
		.filter((d) => d.h > 0)
		.sort(
			(a, b) =>
				b.h - a.h || DIMENSIONS.indexOf(a.id) - DIMENSIONS.indexOf(b.id),
		)
		.slice(0, n);
	if (splitting.length || !top.length) return splitting;
	// Niets splitst meer: bevestig dan eigenschappen van de huidige favoriet ("Is het X?"),
	// daarna van de andere top-kandidaten, en anders een willekeurige nog open dimensie.
	const order = (id: string) => {
		const i = top.findIndex((r) => hasDimension(r.program, id));
		return i === -1 ? TOP_K : i;
	};
	return [...open]
		.sort(
			(a, b) =>
				order(a) - order(b) || DIMENSIONS.indexOf(a) - DIMENSIONS.indexOf(b),
		)
		.slice(0, n)
		.map((id) => ({ id, h: 0 }));
}

/** Weten we genoeg? */
export function shouldStop(
	answered: number,
	probs: number[],
	bestH: number,
	finish = false,
): boolean {
	if (answered >= MAX_TURNS) return true;
	if (answered < MIN_TURNS) return false;
	if (finish) return true;
	const top1 = probs[0] ?? 0;
	const top5 = probs.slice(0, 5).reduce((a, b) => a + b, 0);
	return top1 >= 0.5 || top5 >= 0.95 || bestH < 0.1;
}

/**
 * Welke dimensies tellen na een antwoord als "gevraagd"? Altijd de dimensies van de vraag zelf.
 * Bij de brede startvraag alleen de gekozen richtingen (c:...), zodat er daarna nog wel
 * gerichte vervolgvragen over bijvoorbeeld "computers" of "landbouw" kunnen komen.
 */
export function askedAfter(
	dims: string[],
	chosenTags: Tag[],
	anchor: boolean,
): string[] {
	const fromTags = chosenTags
		.map((t) => t.id)
		.filter((id) => isDimension(id) && (!anchor || id.startsWith("c:")));
	return [...new Set([...dims, ...fromTags])];
}

/** Kiest 3–5 aanbevelingen; meerdere richtingen alleen als ze echt dichtbij komen. */
export function selectResults(ranked: Ranked[]): Ranked[] {
	const seen = new Set<string>();
	const unique = ranked.filter((r) => {
		const key = `${r.program.name.trim().toLowerCase()}@${r.program.school?.id ?? ""}`;
		if (seen.has(key)) return false;
		seen.add(key);
		return true;
	});
	if (!unique.length) return [];
	const best = unique[0];
	const bar = 0.7 * best.score;
	let list = unique
		.filter(
			(r) =>
				r.program.cluster === best.program.cluster ||
				best.score <= 0 ||
				r.score >= bar,
		)
		.slice(0, 5);
	if (list.length < 3) {
		for (const r of unique)
			if (list.length < 3 && !list.includes(r)) list.push(r);
	}
	if (
		list.length > 3 &&
		best.score > 0 &&
		list[2].score - list[3].score > 0.25 * best.score
	)
		list = list.slice(0, 3);
	return list;
}

export const matchPct = (score: number) =>
	Math.min(
		98,
		Math.round(50 + 48 * Math.max(0, Math.min(1, score / MAX_SCORE))),
	);

/** Facetten die het meest bijdragen aan de match, sterkste eerst. */
export function topFacets(
	profile: Profile,
	program: IndexedProgram,
	n = 2,
): string[] {
	const posNorm =
		Math.sqrt(Object.values(profile.fPos).reduce((s, v) => s + v * v, 0)) || 1;
	return Object.entries(program.facets)
		.map(([f, v]) => ({ f, s: ((profile.fPos[f] ?? 0) / posNorm) * v }))
		.filter((x) => x.s > 0.05)
		.sort((a, b) => b.s - a.s)
		.slice(0, n)
		.map((x) => x.f);
}

/** Vaste, uitlegbare redenen (worden ook gebruikt als Gemini niet beschikbaar is). */
export function reasonsFor(r: Ranked, profile: Profile, lang: Lang): string[] {
	const out: string[] = [];
	const cl = r.program.cluster;
	if (isCluster(cl) && r.parts.cluster >= 0.5) {
		out.push(
			lang === "en"
				? `Matches your interest in ${CLUSTER_LABELS.en[cl]}`
				: `Past bij jouw interesse in ${CLUSTER_LABELS.nl[cl]}`,
		);
	}
	for (const f of topFacets(profile, r.program)) {
		const label = FACET_BY_ID.get(f)?.[lang];
		if (label)
			out.push(
				lang === "en"
					? `You told us you like ${label}`
					: `Je gaf aan dat je ${label} leuk vindt`,
			);
	}
	const req = r.program.requiredLevel;
	if (profile.level && req) {
		if (profile.level < req) {
			out.push(
				lang === "en"
					? `Note: this usually requires ${LEVEL_LABELS.en[req]}`
					: `Let op: hiervoor heb je meestal ${LEVEL_LABELS.nl[req]} nodig`,
			);
		} else {
			out.push(
				lang === "en"
					? "Your prior education fits the admission requirements"
					: "Je vooropleiding past bij de toelatingseisen",
			);
		}
	}
	if (!out.length)
		out.push(
			lang === "en"
				? "General match with your profile"
				: "Algemene match met jouw profiel",
		);
	return out;
}

/** De sterkste richting in het profiel (voor QuizResult.topCluster en de samenvatting). */
export function topCluster(profile: Profile, fallback?: string): Cluster {
	const best = CLUSTERS.reduce(
		(a, b) => (profile.c[b] > profile.c[a] ? b : a),
		CLUSTERS[0],
	);
	if (profile.c[best] > 0) return best;
	return isCluster(fallback) ? fallback : best;
}
