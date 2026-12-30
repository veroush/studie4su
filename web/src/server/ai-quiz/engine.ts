// web/src/server/ai-quiz/engine.ts
// Scoort opleidingen op een profiel, voor de traditionele quiz (routes/quiz.ts). De AI-quiz
// rekent met kansen, zie belief.ts. Geen database, geen AI: alles hier is pure logica, zodat de
// uitkomst voorspelbaar en testbaar is.
import {
	CLUSTER_LABELS,
	CLUSTERS,
	type Cluster,
	FACET_BY_ID,
	type IndexedProgram,
	isCluster,
	LEVEL_LABELS,
} from "./facets";

export type Lang = "nl" | "en";

export type Profile = {
	c: Record<Cluster, number>;
	fPos: Record<string, number>;
	fNeg: Record<string, number>;
	/** Hoogste behaalde niveau (zie LEVEL_LABELS), 0 = onbekend. */
	level: number;
};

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

/** Past de vooropleiding bij de toelatingseisen? Null als een van beide onbekend is. */
export function levelReason(
	level: number,
	required: number,
	lang: Lang,
): string | null {
	if (!level || !required) return null;
	if (level < required)
		return lang === "en"
			? `Note: this usually requires ${LEVEL_LABELS.en[required]}`
			: `Let op: hiervoor heb je meestal ${LEVEL_LABELS.nl[required]} nodig`;
	return lang === "en"
		? "Your prior education fits the admission requirements"
		: "Je vooropleiding past bij de toelatingseisen";
}

/** Vaste, uitlegbare redenen. */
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
	const levelNote = levelReason(profile.level, req, lang);
	if (levelNote) out.push(levelNote);
	if (!out.length)
		out.push(
			lang === "en"
				? "General match with your profile"
				: "Algemene match met jouw profiel",
		);
	return out;
}
