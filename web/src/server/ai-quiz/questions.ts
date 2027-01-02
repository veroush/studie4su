// web/src/server/ai-quiz/questions.ts
// De vaste vragenbank van de AI-quiz, elke vraag in het Nederlands en Engels. De server kiest
// welke vraag het meest oplevert (belief.ts); Gemini schrijft nooit vragen. Zo klopt de taal altijd
// en begint de quiz breed genoeg voor iemand die nog geen idee heeft.
//
// Vier fasen, van algemeen naar specifiek:
//   1 = over jou (geen studiewoorden)   2 = richtingen   3 = onderwerpen   4 = school en vorm
//
// Regels bij aanpassen:
// - Elke vraag moet te beantwoorden zijn met ja / waarschijnlijk / weet ik niet / waarschijnlijk niet / nee.
// - `label` moet passen achter "Past bij jou: ..." en "Suits you: ...".
// - `c`, `f` en `words` zeggen hoe goed een "ja" bij een opleiding past: 1 = helemaal, 0 = niet.
import {
	type Cluster,
	diplomaLevel,
	type IndexedProgram,
	stemRe,
} from "./facets";

export type Text = { nl: string; en: string };
export type Stage = 1 | 2 | 3 | 4;

export type BankQuestion = {
	id: string;
	stage: Stage;
	nl: string;
	en: string;
	label: Text;
	/** Studierichtingen waar een "ja" op wijst. */
	c?: Partial<Record<Cluster, number>>;
	/** Facetten (facets.ts) waar een "ja" op wijst. */
	f?: Record<string, number>;
	/** Zoekwoorden in de naam van de opleiding, voor onderscheid dat geen eigen facet heeft. */
	words?: string[];
	/** Fase 4: een feit uit de database (1 = ja, 0 = nee, null = onbekend). */
	fact?: (p: IndexedProgram) => number | null;
	/** Fase 4: reden bij het resultaat als de leerling "ja" of "nee" zei en het klopt. */
	factYes?: Text;
	factNo?: Text;
	/** "Nee" betekent hier "maakt niet uit" en verandert niets (bijv. bij kosten). */
	oneSided?: boolean;
	/** Alleen stellen aan leerlingen met minstens dit niveau. */
	minLevel?: number;
};

// ── Antwoorden ───────────────────────────────────────────────────────────────────────────────
/** 0 = ja, 1 = waarschijnlijk, 2 = weet ik niet, 3 = waarschijnlijk niet, 4 = nee. */
export type Answer = 0 | 1 | 2 | 3 | 4;
export const UNKNOWN: Answer = 2;

export const ANSWERS: { id: string; nl: string; en: string }[] = [
	{ id: "yes", nl: "Ja", en: "Yes" },
	{ id: "probably", nl: "Waarschijnlijk wel", en: "Probably" },
	{ id: "unknown", nl: "Weet ik niet", en: "Don't know" },
	{ id: "probably-not", nl: "Waarschijnlijk niet", en: "Probably not" },
	{ id: "no", nl: "Nee", en: "No" },
];

// ── Fase 1: over jou ─────────────────────────────────────────────────────────────────────────
const ABOUT_YOU: Omit<BankQuestion, "stage">[] = [
	{
		id: "help",
		nl: "Komen vrienden vaak naar jou toe als ze hulp nodig hebben?",
		en: "Do friends often come to you when they need help?",
		label: { nl: "mensen helpen", en: "helping people" },
		c: { MED: 0.8, EDU: 0.6, SOC: 0.4, LAW: 0.4, BUS: 0.1 },
		f: {
			people: 1,
			health: 1,
			society: 1,
			faith: 0.9,
			teaching: 0.8,
			hr: 0.8,
			hospitality: 0.6,
		},
	},
	{
		id: "how",
		nl: "Vind je het leuk om uit te zoeken hoe dingen werken?",
		en: "Do you like finding out how things work?",
		label: {
			nl: "uitzoeken hoe dingen werken",
			en: "finding out how things work",
		},
		c: { TECH: 0.7, SCI: 0.8, MED: 0.4 },
		f: {
			computers: 0.9,
			machines: 1,
			electro: 1,
			physics: 0.8,
			research: 0.7,
		},
	},
	{
		id: "hands",
		nl: "Werk je liever met je handen dan aan een bureau?",
		en: "Would you rather work with your hands than sit at a desk?",
		label: { nl: "met je handen werken", en: "working with your hands" },
		c: { TECH: 0.4, MED: 0.5 },
		f: {
			machines: 0.9,
			construction: 0.7,
			electro: 0.8,
			agriculture: 0.8,
			art: 0.9,
			chemistry: 0.5,
			movement: 0.8,
			animals: 0.8,
			music: 0.6,
		},
	},
	{
		id: "outside",
		nl: "Zou je voor je werk veel buiten willen zijn?",
		en: "Would you like to be outside a lot for your work?",
		label: { nl: "buiten werken", en: "working outdoors" },
		f: {
			outdoors: 1,
			agriculture: 0.9,
			environment: 0.7,
			animals: 0.7,
			earth: 0.9,
			construction: 0.5,
			movement: 0.4,
		},
	},
	{
		id: "create",
		nl: "Bedenk je graag zelf dingen, zoals tekeningen, muziek, verhalen of video's?",
		en: "Do you like creating things, such as drawings, music, stories or videos?",
		label: { nl: "creatief bezig zijn", en: "being creative" },
		f: {
			creative: 0.8,
			art: 1,
			music: 1,
			media: 0.7,
			marketing: 0.6,
			construction: 0.4,
		},
	},
	{
		id: "numbers",
		nl: "Vind je het leuk om met cijfers te werken?",
		en: "Do you like working with numbers?",
		label: { nl: "werken met cijfers", en: "working with numbers" },
		c: { BUS: 0.4, SCI: 0.5, TECH: 0.5 },
		f: { math: 1, data: 1, finance: 1, economics: 0.8, physics: 0.8 },
	},
	{
		id: "words",
		nl: "Hou je van lezen, schrijven of discussiëren?",
		en: "Do you like reading, writing or debating?",
		label: {
			nl: "lezen, schrijven en discussiëren",
			en: "reading, writing and debating",
		},
		c: { SOC: 0.5, LAW: 0.8, EDU: 0.6, BUS: 0.3 },
		f: {
			language: 1,
			media: 1,
			law: 0.8,
			teaching: 0.7,
			history: 0.8,
			marketing: 0.6,
			faith: 0.7,
		},
	},
	{
		id: "lead",
		nl: "Neem jij vaak de leiding als je iets in een groep doet?",
		en: "Do you often take the lead when you do something in a group?",
		label: { nl: "de leiding nemen", en: "taking the lead" },
		c: { BUS: 0.5, LAW: 0.4 },
		f: { leadership: 1, business: 0.8, entrepreneur: 0.9, government: 0.7 },
	},
	{
		id: "nature",
		nl: "Vind je dieren, planten of de natuur interessant?",
		en: "Do you find animals, plants or nature interesting?",
		label: {
			nl: "dieren, planten en natuur",
			en: "animals, plants and nature",
		},
		c: { SCI: 0.4, MED: 0.3 },
		f: {
			biology: 1,
			animals: 1,
			environment: 1,
			agriculture: 1,
			earth: 0.6,
		},
	},
	{
		id: "explain",
		nl: "Leg je graag dingen uit aan anderen?",
		en: "Do you like explaining things to others?",
		label: {
			nl: "dingen uitleggen aan anderen",
			en: "explaining things to others",
		},
		c: { EDU: 0.9, SOC: 0.2 },
		f: { teaching: 1, people: 0.4 },
	},
	{
		id: "screen",
		nl: "Zou je het leuk vinden om de hele dag op een computer te werken?",
		en: "Would you enjoy working on a computer all day?",
		label: { nl: "op een computer werken", en: "working on a computer" },
		c: { BUS: 0.3 },
		f: { computers: 1, data: 0.9, finance: 0.6 },
	},
	{
		id: "fair",
		nl: "Kom je op voor anderen als iets oneerlijk is?",
		en: "Do you stand up for others when something is unfair?",
		label: { nl: "opkomen voor anderen", en: "standing up for others" },
		c: { LAW: 0.9, SOC: 0.4 },
		f: { law: 1, government: 0.8, society: 0.9 },
	},
	{
		id: "calm",
		nl: "Blijf jij rustig als iemand gewond raakt?",
		en: "Do you stay calm when someone gets hurt?",
		label: {
			nl: "rustig blijven als iemand hulp nodig heeft",
			en: "staying calm when someone needs help",
		},
		c: { MED: 0.9, SOC: 0.2 },
		f: { health: 1, movement: 0.8, animals: 0.5 },
	},
	{
		id: "earn",
		nl: "Bedenk je vaak manieren om zelf geld te verdienen?",
		en: "Do you often think of ways to earn money yourself?",
		label: { nl: "zelf geld verdienen", en: "earning your own money" },
		c: { BUS: 0.6 },
		f: { entrepreneur: 1, business: 0.8, marketing: 0.9, finance: 0.6 },
	},
	{
		id: "why",
		nl: "Vraag je je vaak af waarom mensen doen wat ze doen?",
		en: "Do you often wonder why people do what they do?",
		label: { nl: "mensen begrijpen", en: "understanding people" },
		c: { SOC: 0.7, EDU: 0.3, LAW: 0.3 },
		f: { psychology: 1, society: 0.9, history: 0.7, people: 0.7, faith: 0.7 },
	},
	{
		id: "strangers",
		nl: "Praat je makkelijk met mensen die je nog niet kent?",
		en: "Do you find it easy to talk to people you don't know yet?",
		label: { nl: "nieuwe mensen ontmoeten", en: "meeting new people" },
		c: { BUS: 0.4, SOC: 0.4, EDU: 0.4, MED: 0.5 },
		f: {
			hospitality: 1,
			marketing: 0.9,
			hr: 0.9,
			media: 0.8,
			people: 0.8,
			international: 0.8,
		},
	},
	{
		// Alleen voor leerlingen die al een bachelor hebben (of bijna).
		id: "master",
		minLevel: 4,
		nl: "Wil je na je bachelor verder met een master?",
		en: "Do you want to continue with a master's after your bachelor's?",
		label: {
			nl: "doorleren na je bachelor",
			en: "studying after your bachelor's",
		},
		fact: (p) => (p.requiredLevel ? (p.requiredLevel >= 4 ? 1 : 0) : null),
		factYes: {
			nl: "Dit is een vervolg op een bachelor",
			en: "This builds on a bachelor's degree",
		},
	},
];

// ── Fase 2: richtingen ───────────────────────────────────────────────────────────────────────
const DIRECTIONS: Omit<BankQuestion, "stage">[] = [
	{
		id: "d-care",
		nl: "Lijkt een baan waarin je voor zieke mensen zorgt je leuk?",
		en: "Would you like a job where you take care of sick people?",
		label: { nl: "voor zieke mensen zorgen", en: "taking care of sick people" },
		c: { MED: 0.8 },
		f: { health: 1, movement: 0.7 },
	},
	{
		id: "d-class",
		nl: "Zie jij jezelf voor de klas staan?",
		en: "Can you picture yourself teaching a class?",
		label: { nl: "voor de klas staan", en: "teaching a class" },
		c: { EDU: 0.95 },
		f: { teaching: 1 },
	},
	{
		id: "d-company",
		nl: "Zou je willen helpen om een bedrijf te leiden?",
		en: "Would you like to help run a company?",
		label: { nl: "een bedrijf leiden", en: "running a company" },
		c: { BUS: 0.8 },
		f: { business: 1, finance: 0.6, entrepreneur: 0.9, marketing: 0.8 },
	},
	{
		id: "d-tech",
		nl: "Zou je techniek willen maken of verbeteren, zoals machines of apps?",
		en: "Would you like to make or improve technology, such as machines or apps?",
		label: {
			nl: "techniek maken en verbeteren",
			en: "making technology better",
		},
		c: { TECH: 0.5 },
		f: { computers: 1, machines: 1, electro: 1, construction: 0.6 },
	},
	{
		id: "d-society",
		nl: "Zou je willen werken aan problemen in de samenleving, zoals armoede?",
		en: "Would you like to work on problems in society, such as poverty?",
		label: {
			nl: "werken aan een betere samenleving",
			en: "working on a better society",
		},
		c: { SOC: 0.6, LAW: 0.5 },
		f: {
			society: 1,
			government: 0.9,
			psychology: 0.7,
			history: 0.5,
			faith: 0.7,
		},
	},
	{
		id: "d-science",
		nl: "Zou je proeven en onderzoek willen doen?",
		en: "Would you like to do experiments and research?",
		label: { nl: "proeven en onderzoek doen", en: "doing experiments" },
		c: { SCI: 0.8 },
		f: { research: 0.9, chemistry: 0.9, biology: 0.8, physics: 0.8 },
	},
	{
		id: "d-law",
		nl: "Zou je met wetten willen werken of het land willen helpen besturen?",
		en: "Would you like to work with laws or help run the country?",
		label: {
			nl: "werken met wetten en regels",
			en: "working with laws and rules",
		},
		c: { LAW: 0.95 },
		f: { law: 1, government: 0.9 },
	},
	{
		id: "d-arts",
		nl: "Zou je van kunst, muziek of ontwerpen je werk willen maken?",
		en: "Would you like to turn art, music or design into your job?",
		label: { nl: "kunst, muziek en ontwerpen", en: "art, music and design" },
		f: { art: 1, music: 1, creative: 0.6, media: 0.4 },
	},
	{
		id: "d-land",
		nl: "Zou je willen werken met gewassen, dieren of voedsel?",
		en: "Would you like to work with crops, animals or food?",
		label: {
			nl: "werken met gewassen, dieren of voedsel",
			en: "working with crops, animals or food",
		},
		f: { agriculture: 1, animals: 0.9, environment: 0.5 },
	},
	{
		id: "d-money",
		nl: "Lijkt een baan die over geld gaat je leuk?",
		en: "Would you like a job that is about money?",
		label: { nl: "werken met geld", en: "working with money" },
		c: { BUS: 0.4 },
		f: { finance: 1, economics: 0.9 },
	},
	{
		id: "d-build",
		nl: "Zou je dingen willen bouwen die mensen jarenlang gebruiken, zoals huizen en wegen?",
		en: "Would you like to build things people use for years, such as houses and roads?",
		label: { nl: "dingen bouwen", en: "building things" },
		f: { construction: 1, machines: 0.6, electro: 0.4, earth: 0.4 },
	},
	{
		id: "d-engines",
		nl: "Zou je willen werken met motoren, machines of elektriciteit?",
		en: "Would you like to work with engines, machines or electricity?",
		label: {
			nl: "werken met machines en elektriciteit",
			en: "working with machines and electricity",
		},
		f: { machines: 1, electro: 1, physics: 0.6 },
	},
	{
		id: "d-guests",
		nl: "Zou je in je werk gasten of klanten willen ontvangen?",
		en: "Would you like a job where you welcome guests or customers?",
		label: {
			nl: "gasten en klanten ontvangen",
			en: "welcoming guests and customers",
		},
		c: { BUS: 0.2 },
		f: { hospitality: 1, marketing: 0.7, international: 0.5, people: 0.4 },
	},
	{
		id: "d-inform",
		nl: "Zou je mensen willen informeren via nieuws, sociale media of boeken?",
		en: "Would you like to inform people through news, social media or books?",
		label: { nl: "mensen informeren", en: "informing people" },
		f: { media: 1, language: 0.9, marketing: 0.5, history: 0.4 },
	},
];

// ── Fase 3: onderwerpen ──────────────────────────────────────────────────────────────────────
// [id, facet, NL, EN, label NL, label EN]
const TOPICS: [string, string, string, string, string, string][] = [
	[
		"t-computers",
		"computers",
		"Zou je zelf apps of programma's willen maken?",
		"Would you like to make your own apps or programs?",
		"apps en programma's maken",
		"making apps and programs",
	],
	[
		"t-data",
		"data",
		"Vind je het leuk om patronen te ontdekken in cijfers en tabellen?",
		"Do you like finding patterns in figures and tables?",
		"patronen zoeken in cijfers",
		"finding patterns in figures",
	],
	[
		"t-math",
		"math",
		"Los je graag wiskundesommen op?",
		"Do you like solving maths problems?",
		"wiskundesommen oplossen",
		"solving maths problems",
	],
	[
		"t-physics",
		"physics",
		"Ben je nieuwsgierig naar krachten, energie en licht?",
		"Are you curious about forces, energy and light?",
		"leren over krachten en energie",
		"learning about forces and energy",
	],
	[
		"t-chemistry",
		"chemistry",
		"Zou je in een lab stoffen willen mengen en testen?",
		"Would you like to mix and test substances in a lab?",
		"werken in een lab",
		"working in a lab",
	],
	[
		"t-biology",
		"biology",
		"Wil je weten hoe het lichaam, planten en dieren werken?",
		"Do you want to know how the body, plants and animals work?",
		"leren hoe het lichaam, planten en dieren werken",
		"learning how the body, plants and animals work",
	],
	[
		"t-electro",
		"electro",
		"Zou je willen werken met elektriciteit, zoals bedrading of zonnepanelen?",
		"Would you like to work with electricity, such as wiring or solar panels?",
		"werken met elektriciteit",
		"working with electricity",
	],
	[
		"t-machines",
		"machines",
		"Zou je machines willen ontwerpen, bouwen of repareren?",
		"Would you like to design, build or repair machines?",
		"machines bouwen en repareren",
		"building and repairing machines",
	],
	[
		"t-construction",
		"construction",
		"Zou je willen meewerken aan het ontwerp van gebouwen, wegen of bruggen?",
		"Would you like to help design buildings, roads or bridges?",
		"gebouwen, wegen en bruggen ontwerpen",
		"designing buildings, roads and bridges",
	],
	[
		"t-earth",
		"earth",
		"Zou je willen onderzoeken wat er in de grond zit, zoals goud, olie of water?",
		"Would you like to explore what is in the ground, such as gold, oil or water?",
		"onderzoeken wat er in de grond zit",
		"exploring what is in the ground",
	],
	[
		"t-agriculture",
		"agriculture",
		"Zou je gewassen willen telen of voedsel willen produceren?",
		"Would you like to grow crops or produce food?",
		"gewassen telen en voedsel produceren",
		"growing crops and producing food",
	],
	[
		"t-animals",
		"animals",
		"Zou je elke dag met dieren willen werken?",
		"Would you like to work with animals every day?",
		"werken met dieren",
		"working with animals",
	],
	[
		"t-environment",
		"environment",
		"Zou je willen helpen om natuur en klimaat te beschermen?",
		"Would you like to help protect nature and the climate?",
		"natuur en klimaat beschermen",
		"protecting nature and the climate",
	],
	[
		"t-research",
		"research",
		"Zou je maandenlang willen zoeken naar het antwoord op één moeilijke vraag?",
		"Would you like to spend months finding the answer to one difficult question?",
		"onderzoek doen",
		"doing research",
	],
	[
		"t-health",
		"health",
		"Zou je mensen willen helpen om gezond te blijven of te worden?",
		"Would you like to help people get healthy or stay healthy?",
		"mensen helpen met hun gezondheid",
		"helping people with their health",
	],
	[
		"t-movement",
		"movement",
		"Ben je geïnteresseerd in sport en hoe het lichaam beweegt?",
		"Are you interested in sports and how the body moves?",
		"sport en beweging",
		"sports and movement",
	],
	[
		"t-psychology",
		"psychology",
		"Zou je mensen willen helpen die zorgen of moeilijke gevoelens hebben?",
		"Would you like to help people who have worries or difficult feelings?",
		"mensen helpen met hun gevoelens",
		"helping people with their feelings",
	],
	[
		"t-business",
		"business",
		"Zou je willen regelen hoe een bedrijf werkt?",
		"Would you like to organise how a company works?",
		"regelen hoe een bedrijf werkt",
		"organising how a company works",
	],
	[
		"t-finance",
		"finance",
		"Zou je de inkomsten en uitgaven van een bedrijf willen bijhouden?",
		"Would you like to keep track of a company's income and costs?",
		"inkomsten en uitgaven bijhouden",
		"keeping track of income and costs",
	],
	[
		"t-economics",
		"economics",
		"Wil je weten waarom prijzen stijgen en landen rijker of armer worden?",
		"Do you want to know why prices rise and countries get richer or poorer?",
		"begrijpen hoe de economie werkt",
		"understanding how the economy works",
	],
	[
		"t-marketing",
		"marketing",
		"Zou je reclame willen bedenken of producten willen verkopen?",
		"Would you like to come up with ads or sell products?",
		"reclame bedenken en verkopen",
		"coming up with ads and selling",
	],
	[
		"t-entrepreneur",
		"entrepreneur",
		"Zou je later een eigen bedrijf willen beginnen?",
		"Would you like to start your own business one day?",
		"voor jezelf beginnen",
		"starting your own business",
	],
	[
		"t-hr",
		"hr",
		"Zou je personeel willen aannemen en begeleiden?",
		"Would you like to hire staff and help them do well?",
		"personeel begeleiden",
		"helping staff do well",
	],
	[
		"t-hospitality",
		"hospitality",
		"Zou je in een hotel of in het toerisme willen werken?",
		"Would you like to work in a hotel or in tourism?",
		"werken in een hotel of het toerisme",
		"working in a hotel or in tourism",
	],
	[
		"t-international",
		"international",
		"Zou je willen werken met bedrijven uit andere landen?",
		"Would you like to work with companies from other countries?",
		"werken met andere landen",
		"working with other countries",
	],
	[
		"t-law",
		"law",
		"Zou je mensen willen verdedigen of juridisch advies willen geven?",
		"Would you like to defend people or give them legal advice?",
		"mensen verdedigen en juridisch advies geven",
		"defending people and giving legal advice",
	],
	[
		"t-government",
		"government",
		"Zou je bij de overheid willen werken en plannen voor het land willen maken?",
		"Would you like to work for the government and make plans for the country?",
		"plannen maken voor het land",
		"making plans for the country",
	],
	[
		"t-society",
		"society",
		"Zou je gezinnen of buurten willen ondersteunen die het moeilijk hebben?",
		"Would you like to support families or neighbourhoods that are having a hard time?",
		"gezinnen en buurten ondersteunen",
		"supporting families and neighbourhoods",
	],
	[
		"t-history",
		"history",
		"Hou je van verhalen over vroeger en over verschillende culturen?",
		"Do you like stories about the past and about different cultures?",
		"geschiedenis en cultuur",
		"history and culture",
	],
	[
		"t-language",
		"language",
		"Werk je graag met taal, zoals teksten schrijven of verbeteren?",
		"Do you like working with language, such as writing or improving texts?",
		"werken met taal",
		"working with language",
	],
	[
		"t-teaching",
		"teaching",
		"Zou je leerkracht willen worden?",
		"Would you like to become a teacher?",
		"lesgeven",
		"teaching",
	],
	[
		"t-leadership",
		"leadership",
		"Zou je later leiding willen geven aan een team?",
		"Would you like to be in charge of a team later?",
		"leiding geven aan een team",
		"being in charge of a team",
	],
	[
		"t-art",
		"art",
		"Zou je in je studie veel willen tekenen, schilderen of dingen maken?",
		"Would you like a study where you draw, paint or make things a lot?",
		"tekenen, schilderen en dingen maken",
		"drawing, painting and making things",
	],
	[
		"t-music",
		"music",
		"Zou je elke dag met muziek bezig willen zijn?",
		"Would you like to work on music every day?",
		"met muziek bezig zijn",
		"working on music",
	],
	[
		"t-media",
		"media",
		"Zou je nieuws, interviews of berichten willen maken?",
		"Would you like to make news stories, interviews or posts?",
		"nieuws en interviews maken",
		"making news stories and interviews",
	],
	[
		"t-faith",
		"faith",
		"Zou je meer willen leren over geloof en de zin van het leven?",
		"Would you like to learn more about faith and the meaning of life?",
		"nadenken over geloof en de zin van het leven",
		"thinking about faith and the meaning of life",
	],
];

// Fijner onderscheid binnen een onderwerp, herkend aan de naam van de opleiding. Deze vragen komen
// pas aan bod als zo'n opleiding al kansrijk is.
const DETAILS: Omit<BankQuestion, "stage">[] = [
	{
		id: "x-nursing",
		nl: "Zou je elke dag aan het bed van patiënten willen staan?",
		en: "Would you like to be at patients' bedsides every day?",
		label: { nl: "patiënten verplegen", en: "nursing patients" },
		words: ["verpleeg"],
	},
	{
		id: "x-doctor",
		nl: "Zou je willen uitzoeken wat een patiënt heeft en de behandeling willen kiezen?",
		en: "Would you like to find out what is wrong with a patient and choose the treatment?",
		label: { nl: "patiënten behandelen", en: "treating patients" },
		words: ["geneeskunde"],
	},
	{
		id: "x-teeth",
		nl: "Zou je mensen willen helpen om hun gebit gezond te houden?",
		en: "Would you like to help people keep their teeth healthy?",
		label: {
			nl: "zorgen voor een gezond gebit",
			en: "caring for people's teeth",
		},
		words: ["oral health", "tandheelkund", "mondzorg"],
	},
	{
		id: "x-geography",
		nl: "Vind je landen, kaarten en landschappen interessant?",
		en: "Do you find countries, maps and landscapes interesting?",
		label: {
			nl: "landen, kaarten en landschappen",
			en: "countries, maps and landscapes",
		},
		words: ["aardrijkskunde", "geowetenschap"],
	},
	{
		id: "x-spanish",
		nl: "Zou je veel met de Spaanse taal willen doen?",
		en: "Would you like to use Spanish a lot?",
		label: { nl: "werken met Spaans", en: "working with Spanish" },
		words: ["spaans"],
	},
	{
		id: "x-cooking",
		nl: "Zou je willen koken of in een restaurant willen werken?",
		en: "Would you like to cook or work in a restaurant?",
		label: { nl: "koken en bedienen", en: "cooking and serving" },
		words: ["horeca"],
	},
	{
		id: "x-fashion",
		nl: "Hou je van kleding, stoffen en mode?",
		en: "Do you like clothes, fabrics and fashion?",
		label: { nl: "kleding en mode", en: "clothes and fashion" },
		words: ["textiel", "mode,", "mode "],
	},
	{
		id: "x-networks",
		nl: "Zou je computernetwerken willen aanleggen en beveiligen?",
		en: "Would you like to set up and secure computer networks?",
		label: {
			nl: "computernetwerken beveiligen",
			en: "securing computer networks",
		},
		words: ["network", "system network", "netwerk"],
	},
	{
		id: "x-oil",
		nl: "Zou je in de olie- en gassector willen werken?",
		en: "Would you like to work in the oil and gas sector?",
		label: { nl: "werken met olie en gas", en: "working with oil and gas" },
		words: ["petroleum"],
	},
	{
		id: "x-water",
		nl: "Zou je willen onderzoeken hoe rivieren en grondwater stromen?",
		en: "Would you like to study how rivers and groundwater flow?",
		label: { nl: "onderzoek naar water", en: "studying water" },
		words: ["hydrolog"],
	},
	{
		id: "x-houses",
		nl: "Zou je huizen willen verkopen of verhuren?",
		en: "Would you like to sell or rent out houses?",
		label: { nl: "huizen verkopen", en: "selling houses" },
		words: ["vastgoed", "makelaar"],
	},
	{
		id: "x-events",
		nl: "Zou je feesten, congressen of andere evenementen willen organiseren?",
		en: "Would you like to organise parties, conferences or other events?",
		label: { nl: "evenementen organiseren", en: "organising events" },
		words: ["special events", "events", "evenement", "meetings"],
	},
	{
		id: "x-sound",
		nl: "Zou je geluid willen opnemen en bewerken?",
		en: "Would you like to record and edit sound?",
		label: {
			nl: "geluid opnemen en bewerken",
			en: "recording and editing sound",
		},
		words: ["sound"],
	},
];

// ── Fase 4: school en vorm ───────────────────────────────────────────────────────────────────
// Alleen feiten uit de database. Staat iets er niet in, dan telt het niet mee (null).
export function tuitionIsLow(tuition: string | null): number | null {
	const t = (tuition ?? "").toLowerCase();
	if (!t || /niet gepubl|vraag na|not published/.test(t)) return null;
	const srd = /\bsrd\b/.test(t);
	const foreign = /€|\beur\b|\busd\b|\$/.test(t);
	if (srd === foreign) return null; // geen bedrag, of een mix: niet te vergelijken
	return srd ? 1 : 0;
}
export function isEvening(duration: string | null): number | null {
	const d = (duration ?? "").toLowerCase();
	if (/avond|deeltijd|evening|part-?time/.test(d)) return 1;
	if (/voltijd|full-?time/.test(d)) return 0;
	return null;
}
export function isShort(duration: string | null): number | null {
	const d = (duration ?? "").toLowerCase();
	if (/\d+\s*(maanden|months)/.test(d)) return 1;
	const m = /(\d+(?:[.,]\d+)?)\s*(jaar|year)/.exec(d);
	return m ? (Number.parseFloat(m[1].replace(",", ".")) <= 3 ? 1 : 0) : null;
}

const PRACTICAL: Omit<BankQuestion, "stage">[] = [
	{
		id: "s-theory",
		nl: "Leer je liever uit boeken en theorie dan in de praktijk?",
		en: "Do you prefer learning from books and theory over learning by doing?",
		label: {
			nl: "leren uit boeken en theorie",
			en: "learning from books and theory",
		},
		fact: (p) => {
			const type = p.school?.type?.toLowerCase() ?? "";
			return type.includes("univers") ? 1 : type.includes("hbo") ? 0 : null;
		},
		factYes: {
			nl: "Dit is een universitaire opleiding, met veel theorie",
			en: "This is a university program, with a lot of theory",
		},
		factNo: {
			nl: "Dit is een hbo-opleiding, gericht op de praktijk",
			en: "This is an HBO program, focused on practice",
		},
	},
	{
		id: "s-evening",
		nl: "Studeer je liever 's avonds of in deeltijd, naast een baan?",
		en: "Would you rather study in the evening or part-time, next to a job?",
		label: { nl: "studeren naast een baan", en: "studying next to a job" },
		fact: (p) => isEvening(p.duration),
		factYes: {
			nl: "Je kunt deze opleiding 's avonds of in deeltijd doen",
			en: "You can do this program in the evening or part-time",
		},
	},
	{
		id: "s-cost",
		oneSided: true,
		nl: "Is het voor jou heel belangrijk dat de studie weinig kost?",
		en: "Is it very important to you that the study doesn't cost much?",
		label: { nl: "goedkoop studeren", en: "studying at a low cost" },
		fact: (p) => tuitionIsLow(p.tuitionCost),
		factYes: {
			nl: "Het collegegeld is in SRD",
			en: "The tuition fee is in SRD",
		},
	},
	{
		id: "s-short",
		oneSided: true,
		nl: "Wil je graag binnen drie jaar klaar zijn?",
		en: "Would you like to finish within three years?",
		label: { nl: "snel klaar zijn", en: "finishing quickly" },
		fact: (p) => isShort(p.duration),
		factYes: {
			nl: "De opleiding duurt drie jaar of korter",
			en: "The program takes three years or less",
		},
	},
];

const withStage = (
	stage: Stage,
	list: Omit<BankQuestion, "stage">[],
): BankQuestion[] => list.map((q) => ({ ...q, stage }));

export const BANK: BankQuestion[] = [
	...withStage(1, ABOUT_YOU),
	...withStage(2, DIRECTIONS),
	...TOPICS.map(
		([id, facet, nl, en, labelNl, labelEn]): BankQuestion => ({
			id,
			stage: 3,
			nl,
			en,
			label: { nl: labelNl, en: labelEn },
			f: { [facet]: 1 },
		}),
	),
	...withStage(3, DETAILS),
	...withStage(4, PRACTICAL),
];
export const BANK_BY_ID = new Map(BANK.map((q) => [q.id, q]));

const WORD_RES = new Map(BANK.map((q) => [q.id, stemRe(q.words)]));

/** Hoe goed past een "ja" op deze vraag bij deze opleiding? 0 = niet, 1 = helemaal. */
export function questionValue(q: BankQuestion, p: IndexedProgram): number {
	if (q.fact) return q.fact(p) ?? 0.5;
	if (q.words) return WORD_RES.get(q.id)?.test(p.name.toLowerCase()) ? 1 : 0;
	let v = q.c?.[p.cluster as Cluster] ?? 0;
	const strongest = Math.max(0, ...Object.values(p.facets));
	if (strongest > 0) {
		for (const [facet, weight] of Object.entries(q.f ?? {})) {
			// Hoofdonderwerp van de opleiding telt helemaal, een bijvak maar een beetje.
			const share = (p.facets[facet] ?? 0) / strongest;
			v = Math.max(v, weight * (share >= 0.6 ? 1 : share >= 0.3 ? 0.35 : 0));
		}
	}
	return v;
}

// ── Vraag 1: vooropleiding ───────────────────────────────────────────────────────────────────
export const LEVEL_ID = "level";
export const LEVEL_TEXT: Text = {
	nl: "Wat is de hoogste opleiding die je hebt afgerond of nu afrondt?",
	en: "What is the highest education you have finished, or are finishing now?",
};
/** Terugvallijst als de diplomavraag (q_diplomas) niet uit de database gelezen kan worden. */
const DIPLOMAS: Text[] = [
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

/** De opties van vraag 1, met het niveau dat erbij hoort (0 = onbekend). */
export function levelOptions(
	fromDb?: { text: string; textEn: string | null }[],
): { id: string; text: Text; level: number }[] {
	const src = fromDb?.length
		? fromDb.map((o) => ({ nl: o.text, en: o.textEn || o.text }))
		: DIPLOMAS;
	return src.slice(0, 12).map((o, i) => ({
		id: `o${i + 1}`,
		text: { nl: o.nl.slice(0, 80), en: o.en.slice(0, 80) },
		level: diplomaLevel(o.nl) || diplomaLevel(o.en),
	}));
}
