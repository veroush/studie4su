// web/src/server/ai-quiz/templates.ts
// Vaste vragen voor de AI-quiz. Ze worden gebruikt voor de twee startvragen en als terugvaloptie
// wanneer Gemini niet beschikbaar is (geen key, storing, limiet of een ongeldig antwoord).
// Zo werkt de quiz altijd, alleen minder persoonlijk geformuleerd.
import type { Lang, Tag } from "./engine";
import { CLUSTER_LABELS, diplomaLevel, FACET_BY_ID, isCluster } from "./facets";

export type QuestionType = "single" | "multiple";
export type PendingOption = { id: string; text: string; tags: Tag[] };
export type Pending = {
	qid: string;
	/** Dimensies waar deze vraag over gaat (komen daarna niet meer terug). */
	dims: string[];
	type: QuestionType;
	text: string;
	options: PendingOption[];
	source: "anchor" | "ai" | "template";
};

export const IDK_ID = "o0";
export const idkOption = (lang: Lang): PendingOption => ({
	id: IDK_ID,
	text:
		lang === "en"
			? "I don't know / doesn't matter"
			: "Weet ik niet / maakt niet uit",
	tags: [],
});

/** Startvraag 1: hoogste diploma. Normaal uit de database (q_diplomas), anders deze lijst. */
const DIPLOMAS: { nl: string; en: string }[] = [
	{ nl: "MULO", en: "MULO" },
	{ nl: "LBO / LTO", en: "LBO / LTO" },
	{ nl: "HAVO", en: "HAVO" },
	{ nl: "VWO", en: "VWO" },
	{ nl: "MBO", en: "MBO" },
	{ nl: "HBO", en: "HBO" },
	{ nl: "Universitair diploma", en: "University degree" },
	{ nl: "NATIN diploma", en: "NATIN diploma" },
	{ nl: "Geen diploma", en: "No diploma" },
];

export function levelQuestion(
	lang: Lang,
	options?: { text: string; textEn: string | null }[],
): Pending {
	const src = options?.length
		? options.map((o) => ({ nl: o.text, en: o.textEn || o.text }))
		: DIPLOMAS;
	return {
		qid: "q1",
		dims: ["anchor:level"],
		type: "multiple",
		source: "anchor",
		text:
			lang === "en"
				? "Which diplomas have you completed?"
				: "Welke diploma's heb jij behaald?",
		options: src.slice(0, 12).map((o, i) => ({
			id: `o${i + 1}`,
			text: (lang === "en" ? o.en : o.nl).slice(0, 80),
			tags: [{ id: `lvl:${diplomaLevel(o.nl) || diplomaLevel(o.en)}`, w: 1 }],
		})),
	};
}

/** Startvraag 2: brede interesses (meerdere keuzes), raakt alle 7 richtingen. */
export function interestsQuestion(lang: Lang): Pending {
	const opts: { nl: string; en: string; tags: Tag[] }[] = [
		{
			nl: "Technologie en computers",
			en: "Technology and computers",
			tags: [
				{ id: "c:TECH", w: 3 },
				{ id: "computers", w: 1 },
			],
		},
		{
			nl: "Gezondheid en zorg",
			en: "Health and care",
			tags: [
				{ id: "c:MED", w: 3 },
				{ id: "health", w: 1 },
			],
		},
		{
			nl: "Economie en business",
			en: "Economics and business",
			tags: [
				{ id: "c:BUS", w: 3 },
				{ id: "business", w: 1 },
			],
		},
		{
			nl: "Onderwijs en jongeren",
			en: "Education and young people",
			tags: [
				{ id: "c:EDU", w: 3 },
				{ id: "teaching", w: 1 },
			],
		},
		{
			nl: "Natuur, milieu en landbouw",
			en: "Nature, environment and agriculture",
			tags: [
				{ id: "c:SCI", w: 2 },
				{ id: "environment", w: 1 },
				{ id: "agriculture", w: 1 },
			],
		},
		{
			nl: "Recht en bestuur",
			en: "Law and governance",
			tags: [
				{ id: "c:LAW", w: 3 },
				{ id: "law", w: 1 },
			],
		},
		{
			nl: "Mensen en samenleving",
			en: "People and society",
			tags: [
				{ id: "c:SOC", w: 3 },
				{ id: "society", w: 1 },
			],
		},
		{
			nl: "Wetenschap en onderzoek",
			en: "Science and research",
			tags: [
				{ id: "c:SCI", w: 2 },
				{ id: "research", w: 1 },
			],
		},
		{
			nl: "Kunst, muziek en media",
			en: "Art, music and media",
			tags: [
				{ id: "c:SOC", w: 2 },
				{ id: "art", w: 1 },
				{ id: "music", w: 1 },
				{ id: "media", w: 1 },
			],
		},
	];
	return {
		qid: "q2",
		dims: ["anchor:interests"],
		type: "multiple",
		source: "anchor",
		text:
			lang === "en"
				? "Which of these topics interest you?"
				: "Welke van deze onderwerpen vind jij interessant?",
		options: [
			...opts.map((o, i) => ({
				id: `o${i + 1}`,
				text: lang === "en" ? o.en : o.nl,
				tags: o.tags,
			})),
			idkOption(lang),
		],
	};
}

// Schoolvakken krijgen een andere formulering ("Vind je X een leuk vak?").
const SUBJECTS = new Set([
	"math",
	"physics",
	"chemistry",
	"biology",
	"economics",
]);

/** Akinator-achtige vraag over één dimensie, met een vaste schaal als antwoord. */
export function dimensionQuestion(
	dim: string,
	lang: Lang,
	qid: string,
): Pending | null {
	let text: string;
	if (dim.startsWith("c:")) {
		const cl = dim.slice(2);
		if (!isCluster(cl)) return null;
		text =
			lang === "en"
				? `Can you picture yourself working in ${CLUSTER_LABELS.en[cl]}?`
				: `Zie jij jezelf later werken in ${CLUSTER_LABELS.nl[cl]}?`;
	} else {
		const f = FACET_BY_ID.get(dim);
		if (!f) return null;
		const label = f[lang];
		if (SUBJECTS.has(dim))
			text =
				lang === "en"
					? `Do you enjoy ${label} as a school subject?`
					: `Vind jij ${label} een leuk vak?`;
		else
			text =
				lang === "en"
					? `Does ${label} sound like something you'd enjoy?`
					: `Lijkt ${label} jou leuk om mee bezig te zijn?`;
	}
	const scale: [string, string, number][] = [
		["Ja, heel graag", "Yes, very much", 3],
		["Een beetje", "A little", 1],
		["Niet echt", "Not really", -1],
		["Nee, zeker niet", "Definitely not", -2],
	];
	return {
		qid,
		dims: [dim],
		type: "single",
		source: "template",
		text,
		options: [
			...scale.map(([nl, en, w], i) => ({
				id: `o${i + 1}`,
				text: lang === "en" ? en : nl,
				tags: [{ id: dim, w }],
			})),
			idkOption(lang),
		],
	};
}
