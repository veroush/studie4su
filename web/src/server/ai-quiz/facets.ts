// web/src/server/ai-quiz/facets.ts
// Vaste woordenlijst ("facetten") waarmee de AI-quiz opleidingen en antwoorden beschrijft.
// Een facet heeft zoekwoorden (stems) die in de naam of omschrijving van een opleiding uit de
// database moeten voorkomen. Gemini mag alleen facetten uit deze lijst gebruiken; de server
// rekent er zelf mee. Zo blijft de ranking voorspelbaar en gebaseerd op echte database-rijen.

export type Cluster = "TECH" | "MED" | "BUS" | "SOC" | "EDU" | "SCI" | "LAW";
export const CLUSTERS: Cluster[] = [
	"TECH",
	"MED",
	"BUS",
	"SOC",
	"EDU",
	"SCI",
	"LAW",
];
export const isCluster = (v: unknown): v is Cluster =>
	typeof v === "string" && (CLUSTERS as string[]).includes(v);

export const CLUSTER_LABELS: Record<"nl" | "en", Record<Cluster, string>> = {
	nl: {
		TECH: "techniek en IT",
		MED: "gezondheid en zorg",
		BUS: "bedrijf en economie",
		SOC: "mens en maatschappij",
		EDU: "onderwijs",
		SCI: "wetenschap en natuur",
		LAW: "recht en bestuur",
	},
	en: {
		TECH: "technology and IT",
		MED: "health and care",
		BUS: "business and economics",
		SOC: "people and society",
		EDU: "education",
		SCI: "science and nature",
		LAW: "law and governance",
	},
};

export type Facet = {
	id: string;
	nl: string;
	en: string;
	/** Korte omschrijving voor Gemini: waar gaat dit facet over? */
	hint: string;
	/** Studierichting waar dit facet bij hoort (telt mee in de cluster-score). */
	lean?: Partial<Record<Cluster, number>>;
	/** Zoekwoorden in de naam van de opleiding (sterk signaal). */
	name?: string[];
	/** Zoekwoorden in omschrijving/beroepen (zwakker signaal, bijv. vakkenpakket). */
	text?: string[];
};

// Let op bij zoekwoorden: "natuur" zit ook in "natuurkunde" en "communicatie" ook in
// "Informatie & Communicatietechnologie". Daarom zijn sommige woorden specifieker gekozen.
export const FACETS: Facet[] = [
	{
		id: "computers",
		nl: "computers en programmeren",
		en: "computers and programming",
		hint: "software, apps, ICT, data",
		lean: { TECH: 2 },
		name: [
			"informatie",
			"ict",
			"computer",
			"software",
			"informatica",
			"data science",
		],
	},
	{
		id: "data",
		nl: "data en statistiek",
		en: "data and statistics",
		hint: "analysing numbers and data",
		lean: { SCI: 1, TECH: 1 },
		name: ["statist", "data"],
		text: ["statistiek"],
	},
	{
		id: "math",
		nl: "wiskunde",
		en: "mathematics",
		hint: "school subject maths",
		lean: { SCI: 1, TECH: 1 },
		name: ["wiskunde"],
		text: ["wiskunde", "mathemat"],
	},
	{
		id: "physics",
		nl: "natuurkunde",
		en: "physics",
		hint: "school subject physics",
		lean: { TECH: 1, SCI: 1 },
		name: ["natuurkunde"],
		text: ["natuurkunde", "physics"],
	},
	{
		id: "chemistry",
		nl: "scheikunde en lab",
		en: "chemistry and lab work",
		hint: "chemistry, experiments, laboratory",
		lean: { SCI: 2 },
		name: [
			"scheikunde",
			"laborator",
			"food",
			"chemical",
			"process engineering",
		],
		text: ["scheikunde", "chemi"],
	},
	{
		id: "biology",
		nl: "biologie",
		en: "biology",
		hint: "living things, plants, the human body",
		lean: { SCI: 1, MED: 1 },
		name: ["biolog", "animal", "agronom"],
		text: ["biologie", "biology"],
	},
	{
		id: "electro",
		nl: "elektrotechniek",
		en: "electrical engineering",
		hint: "electricity, circuits, energy",
		lean: { TECH: 2 },
		name: ["elektro", "electro"],
	},
	{
		id: "machines",
		nl: "machines en werktuigen",
		en: "machines and mechanics",
		hint: "engines, mechanics, building machines",
		lean: { TECH: 2 },
		name: ["werktuig", "mechani"],
	},
	{
		id: "construction",
		nl: "bouwen en infrastructuur",
		en: "construction and infrastructure",
		hint: "buildings, roads, bridges, water works",
		lean: { TECH: 2 },
		name: ["bouwkunde", "infrastructuur", "civiel", "civil"],
	},
	{
		id: "earth",
		nl: "aarde, mijnbouw en olie",
		en: "earth, mining and oil",
		hint: "geology, mining, petroleum, water",
		lean: { TECH: 1, SCI: 1 },
		name: [
			"geowetenschap",
			"geoscien",
			"mining",
			"mineral",
			"petroleum",
			"hydrolog",
		],
	},
	{
		id: "agriculture",
		nl: "landbouw en voedsel",
		en: "agriculture and food",
		hint: "farming, crops, food production",
		lean: { TECH: 1, SCI: 1 },
		name: ["agrar", "agronom", "agri", "food", "landbouw", "crop", "gewas"],
	},
	{
		id: "animals",
		nl: "dieren",
		en: "animals",
		hint: "animal care and production",
		lean: { SCI: 1, TECH: 1 },
		name: ["animal", "dier"],
	},
	{
		id: "environment",
		nl: "milieu en duurzaamheid",
		en: "environment and sustainability",
		hint: "nature conservation, climate, sustainable use",
		lean: { SCI: 2 },
		name: ["milieu", "sustainab", "duurza", "natural resources"],
	},
	{
		id: "outdoors",
		nl: "buiten werken",
		en: "working outdoors",
		hint: "field work outside an office",
		lean: { TECH: 1, SCI: 1 },
		name: [
			"agrar",
			"agronom",
			"geowetenschap",
			"geoscien",
			"mining",
			"hydrolog",
			"milieu",
			"infrastructuur",
			"natural resources",
		],
	},
	{
		id: "research",
		nl: "onderzoek doen",
		en: "doing research",
		hint: "experiments, science, academic research",
		lean: { SCI: 2 },
		name: [
			"natuurkunde",
			"scheikunde",
			"biolog",
			"wiskunde",
			"science",
			"laborator",
			"statist",
			"onderzoek",
			"research",
		],
		text: [],
	},
	{
		id: "health",
		nl: "gezondheid en patiënten",
		en: "health and patients",
		hint: "medicine, care for patients",
		lean: { MED: 3 },
		name: [
			"geneeskunde",
			"fysiotherap",
			"health",
			"gezondheid",
			"medisch",
			"verpleeg",
		],
	},
	{
		id: "movement",
		nl: "lichaam en beweging",
		en: "body and movement",
		hint: "physiotherapy, sports, rehabilitation",
		lean: { MED: 2 },
		name: ["fysiotherap", "sport", "beweg"],
	},
	{
		id: "people",
		nl: "met mensen werken",
		en: "working with people",
		hint: "helping, guiding or caring for people",
		lean: { SOC: 1, EDU: 1, MED: 1 },
		name: [
			"psycholog",
			"human resource",
			"pedagog",
			"fysiotherap",
			"geneeskunde",
			"sociolog",
			"hospitality",
			"public health",
		],
	},
	{
		id: "business",
		nl: "bedrijf en management",
		en: "business and management",
		hint: "running and organising companies",
		lean: { BUS: 3 },
		name: ["bedrijfskunde", "business", "management", "enterprise"],
	},
	{
		id: "finance",
		nl: "geld en boekhouden",
		en: "money and accounting",
		hint: "finance, accounting, control",
		lean: { BUS: 2 },
		name: ["financ", "accounting", "control"],
	},
	{
		id: "economics",
		nl: "economie",
		en: "economics",
		hint: "how markets and economies work",
		lean: { BUS: 2 },
		name: ["econom"],
		text: ["economie", "econom"],
	},
	{
		id: "marketing",
		nl: "marketing en verkoop",
		en: "marketing and sales",
		hint: "selling, promotion, real estate",
		lean: { BUS: 2 },
		name: ["marketing", "makelaar", "vastgoed"],
	},
	{
		id: "entrepreneur",
		nl: "ondernemen",
		en: "entrepreneurship",
		hint: "starting your own business, innovation",
		lean: { BUS: 2 },
		name: ["enterprise", "ondernem", "innovation", "agribusiness", "small"],
	},
	{
		id: "hr",
		nl: "personeel en organisatie",
		en: "people and organisations (HR)",
		hint: "human resources, staff, teams",
		lean: { BUS: 2, SOC: 1 },
		name: ["human resource"],
	},
	{
		id: "hospitality",
		nl: "toerisme en gastvrijheid",
		en: "tourism and hospitality",
		hint: "hotels, tourism, guests",
		lean: { BUS: 2 },
		name: ["hospitality", "touris", "toeris"],
	},
	{
		id: "international",
		nl: "internationaal",
		en: "international",
		hint: "working across countries",
		lean: { BUS: 1 },
		name: ["international"],
	},
	{
		id: "law",
		nl: "recht en regels",
		en: "law and rules",
		hint: "laws, justice, legal work",
		lean: { LAW: 3 },
		name: ["recht", "law", "juridi", "mediation"],
	},
	{
		id: "government",
		nl: "overheid en bestuur",
		en: "government and public administration",
		hint: "public sector, policy, governance",
		lean: { LAW: 1, SOC: 2 },
		name: ["public administration", "governance", "bestuur", "overheid"],
	},
	{
		id: "psychology",
		nl: "psychologie",
		en: "psychology",
		hint: "how people think and behave",
		lean: { SOC: 3 },
		name: ["psycholog"],
	},
	{
		id: "society",
		nl: "samenleving",
		en: "society",
		hint: "sociology, social issues, communities",
		lean: { SOC: 3 },
		name: ["sociolog", "maatschap", "social", "sociaal"],
	},
	{
		id: "history",
		nl: "geschiedenis en cultuur",
		en: "history and culture",
		hint: "the past, culture, heritage",
		lean: { SOC: 2 },
		name: ["geschiedenis", "history", "cultuur"],
	},
	{
		id: "language",
		nl: "taal en communicatie",
		en: "language and communication",
		hint: "writing, languages, communication",
		lean: { SOC: 2, EDU: 1 },
		name: ["taal", "nederlands", "language", "taal en communicatie"],
	},
	{
		id: "teaching",
		nl: "lesgeven",
		en: "teaching",
		hint: "teaching and education",
		lean: { EDU: 3 },
		name: [
			"pedagog",
			"leraar",
			"leraren",
			"educat",
			"wetenschappelijke vorming",
		],
	},
	{
		id: "creative",
		nl: "creatief en ontwerpen",
		en: "creative work and design",
		hint: "design, ideas, making things",
		lean: { SOC: 1, TECH: 1 },
		name: [
			"marketing",
			"bouwkunde",
			"taal en communicatie",
			"innovation",
			"design",
		],
	},
	{
		id: "leadership",
		nl: "leidinggeven",
		en: "leadership",
		hint: "leading teams and organisations",
		lean: { BUS: 1, SOC: 1 },
		name: [
			"management",
			"administration",
			"governance",
			"executive",
			"master of business",
		],
	},
	{
		id: "art",
		nl: "kunst en vormgeving",
		en: "art and visual design",
		hint: "drawing, painting, fashion, crafts",
		lean: { SOC: 1 },
		name: [
			"kunst",
			"beeldende",
			"tekenen",
			"textiele",
			"handvaardigheid",
			"mode",
		],
	},
	{
		id: "music",
		nl: "muziek en geluid",
		en: "music and sound",
		hint: "playing music, singing, sound engineering",
		lean: { SOC: 1 },
		name: ["music", "muziek", "sound"],
	},
	{
		// Niet het losse woord "communicatie": dat zit ook in ICT-opleidingen.
		id: "media",
		nl: "journalistiek en media",
		en: "journalism and media",
		hint: "news, writing for media, public relations",
		lean: { SOC: 1 },
		name: ["journalist", "communicatiemanagement", "taal en communicatie"],
		text: ["journalist", "redacteur", "voorlichter"],
	},
	{
		id: "faith",
		nl: "geloof en zingeving",
		en: "faith and meaning",
		hint: "theology, church, ethics, spiritual care",
		lean: { SOC: 1 },
		name: ["theolog", "godsdienst"],
		text: ["theolog", "kerk", "geestelijk"],
	},
	// Zachte facetten: geen zoekwoorden, ze tellen alleen mee via de studierichting.
	{
		id: "hands-on",
		nl: "praktisch bezig zijn",
		en: "hands-on work",
		hint: "practical work, using your hands",
		lean: { TECH: 1, MED: 1 },
	},
	{
		id: "theory",
		nl: "theorie en analyseren",
		en: "theory and analysis",
		hint: "reading, writing, thinking things through",
		lean: { SOC: 1, LAW: 1, SCI: 1 },
	},
];

export const FACET_BY_ID = new Map(FACETS.map((f) => [f.id, f]));

export type ProgramRow = {
	id: string;
	name: string;
	description: string | null;
	cluster: string;
	duration: string | null;
	levelRequired: string | null;
	tuitionCost: string | null;
	careers: string | null;
	school: { id: string; name: string; shortName?: string | null } | null;
};

/** Opleiding met voorberekend facet-profiel en vereist niveau. */
export type IndexedProgram = ProgramRow & {
	/** Genormaliseerde facetvector (lengte 1), alleen facetten > 0. */
	facets: Record<string, number>;
	/** Vereist niveau (zie LEVELS), 0 = onbekend. */
	requiredLevel: number;
};

// Niveaus: 1 MULO/LBO, 2 HAVO/MBO/NATIN, 3 VWO, 4 HBO/bachelor, 5 universitair/master.
export const LEVEL_LABELS: Record<"nl" | "en", Record<number, string>> = {
	nl: {
		1: "MULO",
		2: "HAVO/MBO",
		3: "VWO",
		4: "een bachelordiploma",
		5: "een masterdiploma",
	},
	en: {
		1: "MULO",
		2: "HAVO/MBO",
		3: "VWO",
		4: "a bachelor's degree",
		5: "a master's degree",
	},
};

/** Niveau van een gekozen diploma-antwoord (tekst uit de quizvraag q_diplomas). */
export function diplomaLevel(text: string): number {
	const t = text.toLowerCase();
	if (/univers|master/.test(t)) return 5;
	if (/\bhbo\b|bachelor/.test(t)) return 4;
	if (/\bvwo\b/.test(t)) return 3;
	if (/\bhavo\b|\bmbo\b|natin|imeao/.test(t)) return 2;
	if (/mulo|lbo|lto/.test(t)) return 1;
	return 0;
}

/** Leidt het vereiste niveau af uit de vrije tekst in de database. 0 = onbekend. */
export function requiredLevelOf(
	p: Pick<ProgramRow, "description" | "levelRequired">,
): number {
	const desc = (p.description ?? "").toLowerCase();
	const req = (p.levelRequired ?? "").toLowerCase();
	if (/niveau:\s*(post\s*master)/.test(desc)) return 5;
	if (/niveau:\s*(pre\s*master|master)/.test(desc)) return 4;
	if (/master(diploma|'s)?\s*(degree|diploma)|masterdiploma/.test(req))
		return 5;
	if (/bachelor|\bbsc\b|degree|mo-b|\bhbo\b/.test(req) && !/havo|vwo/.test(req))
		return 4;
	if (/havo|mbo|natin|imeao|middelbare|hoger algemeen vormend/.test(req))
		return 2;
	if (/vwo|voorbereidend wetenschappelijk/.test(req)) return 3;
	return 0;
}

// Zoekwoorden matchen alleen aan het begin van een woord: "bouwkunde" telt dus niet
// in "Werktuigbouwkunde" en "wetenschap" niet in "Rechtswetenschappen".
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const stemRe = (stems: string[] | undefined) =>
	stems?.length
		? new RegExp(`(^|[^\\p{L}\\p{N}])(${stems.map(escapeRe).join("|")})`, "u")
		: null;
const FACET_RES = FACETS.map((f) => ({
	id: f.id,
	name: stemRe(f.name),
	// Zonder eigen `text`-lijst gelden de naam-zoekwoorden ook voor de omschrijving.
	text: stemRe(f.text ?? f.name),
}));

/** Berekent het facet-profiel van één opleiding uit naam (×2) en omschrijving/beroepen (×1). */
export function programFacets(
	p: Pick<ProgramRow, "name" | "description" | "careers">,
): Record<string, number> {
	const name = p.name.toLowerCase();
	const text = `${p.description ?? ""} ${p.careers ?? ""}`.toLowerCase();
	const raw: Record<string, number> = {};
	for (const f of FACET_RES) {
		let v = 0;
		if (f.name?.test(name)) v += 2;
		if (f.text?.test(text)) v += 1;
		if (v > 0) raw[f.id] = v;
	}
	const norm =
		Math.sqrt(Object.values(raw).reduce((s, v) => s + v * v, 0)) || 1;
	const out: Record<string, number> = {};
	for (const [k, v] of Object.entries(raw)) out[k] = v / norm;
	return out;
}

export function indexPrograms(rows: ProgramRow[]): IndexedProgram[] {
	return rows
		.filter((p) => isCluster(p.cluster))
		.map((p) => ({
			...p,
			facets: programFacets(p),
			requiredLevel: requiredLevelOf(p),
		}));
}
