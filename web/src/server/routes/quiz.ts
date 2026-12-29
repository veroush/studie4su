import { type Context, Hono } from "hono";

import { prisma } from "../../db";
import {
	emptyProfile,
	matchPct,
	type Profile,
	rank,
	reasonsFor,
	selectResults,
} from "../ai-quiz/engine";
import { diplomaLevel, indexPrograms } from "../ai-quiz/facets";

type Cluster = "TECH" | "MED" | "BUS" | "SOC" | "EDU" | "SCI" | "LAW";
type ClusterScores = Record<Cluster, number>;
type ClusterWeights = Partial<ClusterScores>;
type JsonObject = Record<string, unknown>;
type QuizAnswers = {
	diplomas?: string[];
	interests?: string[];
	subjectStrengths?: string[];
	certificates?: string[];
	preferredField?: string;
	careerDirection?: string;
	learningStyle?: string;
};
type ProgramWithSchool = {
	id: string;
	name: string;
	description: string | null;
	levelRequired: string | null;
	duration: string | null;
	tuitionCost: string | null;
	careers: string | null;
	cluster: string;
	school: { id: string; name: string; shortName?: string | null };
};
type QuestionWithOptions = { id: string; [key: string]: unknown };
type QuizDatabase = {
	studyProgram: {
		findUnique(args: unknown): Promise<ProgramWithSchool | null>;
		findMany(args: unknown): Promise<ProgramWithSchool[]>;
	};
	quizResult: { create(args: unknown): Promise<{ id: string }> };
	question: { findMany(args: unknown): Promise<QuestionWithOptions[]> };
};

const db = prisma as unknown as QuizDatabase;
const quizRoutes = new Hono();

const isCluster = (value: string): value is Cluster =>
	["TECH", "MED", "BUS", "SOC", "EDU", "SCI", "LAW"].includes(value);

const readJsonBody = async (c: Context) =>
	(await c.req.json().catch(() => ({}))) as JsonObject;

const toStringArray = (value: unknown): string[] =>
	Array.isArray(value)
		? value.filter((item): item is string => typeof item === "string")
		: [];

const toQuizAnswers = (value: unknown): QuizAnswers => {
	const input = (value && typeof value === "object" ? value : {}) as JsonObject;
	return {
		diplomas: toStringArray(input.diplomas),
		interests: toStringArray(input.interests),
		subjectStrengths: toStringArray(input.subjectStrengths),
		certificates: toStringArray(input.certificates),
		preferredField:
			typeof input.preferredField === "string" ? input.preferredField : "",
		careerDirection:
			typeof input.careerDirection === "string" ? input.careerDirection : "",
		learningStyle:
			typeof input.learningStyle === "string" ? input.learningStyle : "",
	};
};

const asJsonObject = (value: unknown): JsonObject =>
	value && typeof value === "object" && !Array.isArray(value)
		? (value as JsonObject)
		: {};

const createEmptyScores = (): ClusterScores => ({
	TECH: 0,
	MED: 0,
	BUS: 0,
	SOC: 0,
	EDU: 0,
	SCI: 0,
	LAW: 0,
});

// Quiz submission routes for Studie4SU
// Handles two endpoints:
//   POST /api/quiz/submit         ← OLD cluster-based format (kept for backwards compatibility)
//   POST /api/quiz/submit-profile ← NEW profile-based format from the updated quiz page

/* =============================================================
   HELPER: cluster weights for the OLD quiz format
============================================================= */
const answerWeights: Record<string, ClusterWeights> = {
	// These are from the original 10-question cluster quiz.
	// Kept here so the old format still works if needed.
	q1_a: { TECH: 3, MED: 0, BUS: 0, SOC: 0, EDU: 0, SCI: 1, LAW: 0 },
	q1_b: { TECH: 0, MED: 3, BUS: 0, SOC: 1, EDU: 0, SCI: 1, LAW: 0 },
	q1_c: { TECH: 0, MED: 0, BUS: 3, SOC: 0, EDU: 0, SCI: 0, LAW: 1 },
	q1_d: { TECH: 0, MED: 0, BUS: 0, SOC: 3, EDU: 1, SCI: 0, LAW: 0 },
	q1_e: { TECH: 0, MED: 0, BUS: 0, SOC: 0, EDU: 3, SCI: 0, LAW: 0 },
	q1_f: { TECH: 0, MED: 0, BUS: 0, SOC: 0, EDU: 0, SCI: 3, LAW: 0 },
	q1_g: { TECH: 0, MED: 0, BUS: 1, SOC: 0, EDU: 0, SCI: 0, LAW: 3 },
};

// Maps winning cluster → program ID that exists in the database
const clusterToProgramMap: Record<Cluster, string> = {
	TECH: "program_technology",
	MED: "program_medical",
	BUS: "program_business",
	SOC: "program_social_work",
	EDU: "program_education",
	SCI: "program_science",
	LAW: "program_law",
};

/* =============================================================
   POST /api/quiz/submit  ← OLD format
   Body: { answers: ["q1_a", "q2_b", ...], studentId?: string }
============================================================= */
quizRoutes.post("/submit", async (c) => {
	const req = { body: await readJsonBody(c) };
	try {
		const { answers, studentId } = req.body;

		if (!answers || !Array.isArray(answers)) {
			return c.json({ error: "answers must be an array" }, 400);
		}

		// Calculate cluster scores
		const scores = createEmptyScores();
		answers.forEach((answerId) => {
			const weights =
				typeof answerId === "string" ? answerWeights[answerId] : undefined;
			if (weights) {
				Object.entries(weights).forEach(([cluster, points]) => {
					if (isCluster(cluster)) scores[cluster] += points ?? 0;
				});
			}
		});

		// Find the top cluster
		const topCluster = (Object.keys(scores) as Cluster[]).reduce((a, b) =>
			scores[a] >= scores[b] ? a : b,
		);

		// Look up the recommended program
		const programId = clusterToProgramMap[topCluster];
		const program = await db.studyProgram.findUnique({
			where: { id: programId },
			include: { school: true },
		});

		if (!program) {
			return c.json({ error: "Program not found in database" }, 404);
		}

		// Save the result to the database
		// Note: scores is passed as a plain JS object (NOT JSON.stringify) — Prisma handles Json fields
		const result = await db.quizResult.create({
			data: {
				scores: scores, // plain object — Prisma's Json type needs this
				topCluster: topCluster,
				programId: program.id,
				studentId: studentId || null, // null for guest users
			},
		});

		return c.json({
			success: true,
			scores: scores,
			topCluster: topCluster,
			recommendation: {
				program: program.name,
				school: program.school.name,
				careers: program.careers,
			},
			resultId: result.id,
		});
	} catch (err) {
		console.error("Error in POST /api/quiz/submit:", err);
		return c.json(
			{ error: "Something went wrong saving the quiz result." },
			500,
		);
	}
});

/* =============================================================
   POST /api/quiz/submit-profile  ← NEW format from updated quiz
   Body: {
     answers: {
       diplomas: [],
       certificates: [],
       educationStatus: '',
       interests: [],
       subjectStrengths: [],
       learningStyle: '',
       preferredField: '',
       careerDirection: ''
     },
     topProgramId: 'program_technology',  // ID of the #1 match
     scores: { TECH: 85, MED: 40, ... },  // Match percentages from frontend
     studentId?: string
   }
============================================================= */
quizRoutes.post("/submit-profile", async (c) => {
	const req = { body: await readJsonBody(c) };
	try {
		const { answers, topProgramId, scores, studentId } = req.body;
		const scoreObject = asJsonObject(scores);

		// Validate required fields
		if (!topProgramId || !scores || !answers) {
			return c.json(
				{ error: "Missing required fields: answers, topProgramId, scores" },
				400,
			);
		}

		// Look up the recommended program in the database
		const program = await db.studyProgram.findUnique({
			where: { id: String(topProgramId) },
			include: { school: true },
		});

		if (!program) {
			// Don't crash — just return an error message
			return c.json(
				{ error: `Program "${String(topProgramId)}" not found in database` },
				404,
			);
		}

		// Find the top cluster from the scores object
		// scores looks like: { TECH: 85, MED: 40, BUS: 60, ... }
		const topCluster = Object.keys(scoreObject).reduce(
			(a, b) =>
				(Number(scoreObject[a]) || 0) >= (Number(scoreObject[b]) || 0) ? a : b,
			Object.keys(scoreObject)[0],
		);

		// Save the result to the database
		// We store the full answer profile in the scores field (it's a Json column)
		const result = await db.quizResult.create({
			data: {
				// Store both the cluster scores AND the profile answers in the Json column
				scores: {
					clusterScores: scoreObject,
					profileAnswers: answers, // the full profile answers
				},
				topCluster: topCluster,
				programId: program.id,
				studentId: studentId || null,
			},
		});

		return c.json({
			success: true,
			resultId: result.id,
			topCluster: topCluster,
			recommendation: {
				program: program.name,
				school: program.school.name,
			},
		});
	} catch (err) {
		console.error("Error in POST /api/quiz/submit-profile:", err);
		return c.json(
			{ error: "Something went wrong saving the quiz result." },
			500,
		);
	}
});
//raksha added new scoring endpoint here
/* =============================================================
   POST /api/quiz/recommend  ← NEW scoring endpoint
   Body: {
     answers: {
       diplomas:        string[],
       certificates:    string[],
       educationStatus: string,
       interests:       string[],
       subjectStrengths: string[],
       learningStyle:   string,
       preferredField:  string,
       careerDirection: string
     },
     lang: 'nl' | 'en'   (optional, for translated reason labels)
   }
   Returns: 3 to 5 programs from DB with match % and reasons
============================================================= */

// Maps each answer value to cluster point weights.
// Every question contributes to one or more clusters.
// CHANGED: removed all hardcoded program data — scoring is now
// driven purely by cluster weights against real DB programs.
const ANSWER_WEIGHTS: Record<string, ClusterWeights> = {
	// ── interests ──────────────────────────────────────────────
	// NL
	"Technologie en computers": { TECH: 3 },
	"Gezondheidszorg en medisch": { MED: 3 },
	"Economie en business": { BUS: 3 },
	"Onderwijs en jongeren": { EDU: 3 },
	"Natuur en milieu": { SCI: 3, TECH: 3 }, // Milieuwetenschappen staat ook in TECH
	"Recht en bestuur": { LAW: 3 },
	"Kunst en creatief": { SOC: 2 },
	"Landbouw en biologie": { TECH: 2, SCI: 2 }, // landbouwopleidingen staan in TECH
	"Sociale wetenschappen en hulpverlening": { SOC: 3 },
	// EN
	"Technology and computers": { TECH: 3 },
	"Healthcare and medical": { MED: 3 },
	"Economics and business": { BUS: 3 },
	"Education and youth": { EDU: 3 },
	"Nature and environment": { SCI: 3, TECH: 3 },
	"Law and governance": { LAW: 3 },
	"Art and creative work": { SOC: 2 },
	"Agriculture and biology": { TECH: 2, SCI: 2 },
	"Social sciences and welfare": { SOC: 3 },

	// ── subjectStrengths ───────────────────────────────────────
	// NL
	Wiskunde: { TECH: 2, SCI: 2, BUS: 1 },
	"Informatica / Computer Science": { TECH: 3 },
	Biologie: { MED: 2, SCI: 3 },
	Scheikunde: { SCI: 3, MED: 1 },
	"Natuur- en Scheikunde": { TECH: 2, SCI: 2 },
	Economie: { BUS: 3 },
	Geschiedenis: { SOC: 2, LAW: 1 },
	"Talen (Nederlands, Engels)": { SOC: 2, EDU: 2, LAW: 1 },
	Aardrijkskunde: { SCI: 2 },
	Maatschappijleer: { SOC: 2, LAW: 2, EDU: 1 },
	// EN
	Mathematics: { TECH: 2, SCI: 2, BUS: 1 },
	"Computer Science / ICT": { TECH: 3 },
	Biology: { MED: 2, SCI: 3 },
	Chemistry: { SCI: 3, MED: 1 },
	Physics: { TECH: 2, SCI: 2 },
	Economics: { BUS: 3 },
	History: { SOC: 2, LAW: 1 },
	"Languages (Dutch, English)": { SOC: 2, EDU: 2, LAW: 1 },
	Geography: { SCI: 2 },
	"Social Studies": { SOC: 2, LAW: 2, EDU: 1 },

	// ── preferredField ─────────────────────────────────────────
	// NL
	"ICT en Technologie": { TECH: 5 },
	"Gezondheidszorg en Medisch": { MED: 5 },
	"Business en Economie": { BUS: 5 },
	"Onderwijs en Pedagogie": { EDU: 5 },
	"Natuur- en Milieuwetenschappen": { SCI: 5, TECH: 4 },
	"Recht en Bestuur": { LAW: 5 },
	"Landbouw en Biologie": { TECH: 4, SCI: 3 },
	"Sociale Wetenschappen": { SOC: 5 },
	// EN
	"ICT and Technology": { TECH: 5 },
	"Healthcare and Medical": { MED: 5 },
	"Business and Economics": { BUS: 5 },
	"Education and Pedagogy": { EDU: 5 },
	"Natural and Environmental Sciences": { SCI: 5, TECH: 4 },
	"Law and Governance": { LAW: 5 },
	"Agriculture and Biology": { TECH: 4, SCI: 3 },
	"Social Sciences": { SOC: 5 },

	// ── certificates ───────────────────────────────────────────
	// NL
	"ICT certificaten (bijv. CISCO, CompTIA)": { TECH: 2 },
	"Talenopleidingen (bijv. Engels, Spaans)": { SOC: 1, EDU: 1 },
	"Bedrijfskunde / Management cursus": { BUS: 2 },
	"Gezondheidszorg cursus": { MED: 2 },
	"Technische cursus (bijv. lassen, elektra)": { TECH: 2 },
	"Landbouw / Natuur cursus": { SCI: 2 },
	"Juridische / Bestuurskunde cursus": { LAW: 2 },
	"Onderwijscursus / Pedagogie": { EDU: 2 },
	// EN
	"ICT certificates (e.g. CISCO, CompTIA)": { TECH: 2 },
	"Language courses (e.g. English, Spanish)": { SOC: 1, EDU: 1 },
	"Business / Management course": { BUS: 2 },
	"Healthcare course": { MED: 2 },
	"Technical course (e.g. welding, electrical)": { TECH: 2 },
	"Agriculture / Nature course": { SCI: 2 },
	"Legal / Public Administration course": { LAW: 2 },
	"Education course / Pedagogy": { EDU: 2 },

	// ── careerDirection ────────────────────────────────────────
	// NL
	"Hoog salaris en carrièremogelijkheden": { BUS: 2, TECH: 1 },
	"Mensen helpen en sociaal werk doen": { MED: 2, SOC: 2 },
	"Creatief en innovatief werk": { TECH: 1, SOC: 1 },
	"Maatschappelijke impact maken": { SOC: 2, EDU: 1, LAW: 1 },
	"Stabiliteit en zekerheid": { EDU: 1, LAW: 1, BUS: 1 },
	"Ondernemerschap en vrijheid": { BUS: 2 },
	// EN
	"High salary and career opportunities": { BUS: 2, TECH: 1 },
	"Helping people and social work": { MED: 2, SOC: 2 },
	"Creative and innovative work": { TECH: 1, SOC: 1 },
	"Making a social impact": { SOC: 2, EDU: 1, LAW: 1 },
	"Stability and security": { EDU: 1, LAW: 1, BUS: 1 },
	"Entrepreneurship and freedom": { BUS: 2 },

	// ── learningStyle ──────────────────────────────────────────
	// NL
	"Praktisch: met mijn handen werken en direct toepassen": { TECH: 1, MED: 1 },
	"Theoretisch: lezen, schrijven en analyseren": { SOC: 1, LAW: 1, SCI: 1 },
	"Mix van theorie en praktijk": { BUS: 1, EDU: 1 },
	"Door samenwerken in groepsverband": { SOC: 1, EDU: 1 },
	"Door opdrachten zelfstandig uit te voeren": { TECH: 1, SCI: 1 },
	// EN
	"Practically: hands-on and direct application": { TECH: 1, MED: 1 },
	"Theoretically: reading, writing and analysis": { SOC: 1, LAW: 1, SCI: 1 },
	"Mix of theory and practice": { BUS: 1, EDU: 1 },
	"Through collaboration in groups": { SOC: 1, EDU: 1 },
	"By completing tasks independently": { TECH: 1, SCI: 1 },
};

// Clusters are coarse (TECH covers ICT, civil engineering and agriculture), so each
// answer also points to topics from the AI quiz (ai-quiz/facets.ts). Programs are matched
// on both. New programs only need to be recognised there, not here.
// [NL answer, EN answer, topics]. The texts must match the database, like ANSWER_WEIGHTS.
const FACET_ANSWERS: [
	nl: string,
	en: string,
	topics: Record<string, number>,
][] = [
	// ── interests ──────────────────────────────────────────────
	["Technologie en computers", "Technology and computers", { computers: 2 }],
	[
		"Gezondheidszorg en medisch",
		"Healthcare and medical",
		{ health: 2, people: 1 },
	],
	[
		"Economie en business",
		"Economics and business",
		{ business: 1, economics: 1 },
	],
	["Onderwijs en jongeren", "Education and youth", { teaching: 2, people: 1 }],
	[
		"Natuur en milieu",
		"Nature and environment",
		{ environment: 2, biology: 1 },
	],
	["Recht en bestuur", "Law and governance", { law: 2, government: 1 }],
	[
		// Extra weight: "field you want to work in" has no art option to add to it.
		"Kunst en creatief",
		"Art and creative work",
		{ art: 4, music: 4, media: 2, creative: 1 },
	],
	[
		"Landbouw en biologie",
		"Agriculture and biology",
		{ agriculture: 2, biology: 1, animals: 1 },
	],
	[
		"Sociale wetenschappen en hulpverlening",
		"Social sciences and welfare",
		{ society: 2, psychology: 1, people: 1 },
	],
	// ── subjectStrengths ───────────────────────────────────────
	// Heavy enough that "teacher + biology" ranks the biology teacher program first.
	["Wiskunde", "Mathematics", { math: 3 }],
	[
		"Informatica / Computer Science",
		"Computer Science / ICT",
		{ computers: 3, data: 3 },
	],
	["Biologie", "Biology", { biology: 3 }],
	["Scheikunde", "Chemistry", { chemistry: 3 }],
	["Natuur- en Scheikunde", "Physics", { physics: 3, chemistry: 3 }],
	["Economie", "Economics", { economics: 3, finance: 3 }],
	["Geschiedenis", "History", { history: 3 }],
	[
		"Talen (Nederlands, Engels)",
		"Languages (Dutch, English)",
		{ language: 3, media: 3 },
	],
	["Aardrijkskunde", "Geography", { earth: 3, environment: 3 }],
	["Maatschappijleer", "Social Studies", { society: 3, government: 3 }],
	// ── preferredField ─────────────────────────────────────────
	["ICT en Technologie", "ICT and Technology", { computers: 3 }],
	["Gezondheidszorg en Medisch", "Healthcare and Medical", { health: 3 }],
	[
		"Business en Economie",
		"Business and Economics",
		{ business: 3, economics: 1 },
	],
	["Onderwijs en Pedagogie", "Education and Pedagogy", { teaching: 3 }],
	[
		"Natuur- en Milieuwetenschappen",
		"Natural and Environmental Sciences",
		{ environment: 3, research: 1 },
	],
	["Recht en Bestuur", "Law and Governance", { law: 3, government: 1 }],
	[
		"Landbouw en Biologie",
		"Agriculture and Biology",
		{ agriculture: 3, biology: 1 },
	],
	["Sociale Wetenschappen", "Social Sciences", { society: 3, psychology: 1 }],
	// ── certificates ───────────────────────────────────────────
	[
		"ICT certificaten (bijv. CISCO, CompTIA)",
		"ICT certificates (e.g. CISCO, CompTIA)",
		{ computers: 1 },
	],
	[
		"Talenopleidingen (bijv. Engels, Spaans)",
		"Language courses (e.g. English, Spanish)",
		{ language: 1 },
	],
	[
		"Bedrijfskunde / Management cursus",
		"Business / Management course",
		{ business: 1 },
	],
	["Gezondheidszorg cursus", "Healthcare course", { health: 1 }],
	[
		"Technische cursus (bijv. lassen, elektra)",
		"Technical course (e.g. welding, electrical)",
		{ electro: 1, machines: 1, construction: 1 },
	],
	[
		"Landbouw / Natuur cursus",
		"Agriculture / Nature course",
		{ agriculture: 1 },
	],
	[
		"Juridische / Bestuurskunde cursus",
		"Legal / Public Administration course",
		{ law: 1 },
	],
	[
		"Onderwijscursus / Pedagogie",
		"Education course / Pedagogy",
		{ teaching: 1 },
	],
	// ── careerDirection ────────────────────────────────────────
	[
		"Hoog salaris en carrièremogelijkheden",
		"High salary and career opportunities",
		{ finance: 1, leadership: 1 },
	],
	[
		"Mensen helpen en sociaal werk doen",
		"Helping people and social work",
		{ people: 1, society: 1 },
	],
	[
		"Creatief en innovatief werk",
		"Creative and innovative work",
		{ creative: 1, entrepreneur: 1 },
	],
	[
		"Maatschappelijke impact maken",
		"Making a social impact",
		{ society: 1, government: 1 },
	],
	[
		"Ondernemerschap en vrijheid",
		"Entrepreneurship and freedom",
		{ entrepreneur: 2 },
	],
];
const ANSWER_FACETS = new Map(
	FACET_ANSWERS.flatMap(([nl, en, topics]) => [
		[nl, topics] as const,
		[en, topics] as const,
	]),
);

/** Turns the answers into the profile that the AI quiz engine ranks programs with. */
function buildProfile(
	scores: ClusterScores,
	allAnswers: string[],
	diplomas: string[],
): Profile {
	const profile: Profile = {
		...emptyProfile(),
		c: { ...scores },
		level: Math.max(0, ...diplomas.map(diplomaLevel)),
	};
	for (const answer of allAnswers) {
		for (const [topic, pts] of Object.entries(
			ANSWER_FACETS.get(answer) ?? {},
		)) {
			profile.fPos[topic] = (profile.fPos[topic] ?? 0) + pts;
		}
	}
	return profile;
}

quizRoutes.post("/recommend", async (c) => {
	const req = { body: await readJsonBody(c) };
	try {
		const { answers, lang = "nl" } = req.body;
		const quizAnswers = toQuizAnswers(answers);

		if (!answers) {
			return c.json({ error: "answers is required" }, 400);
		}

		// ── 1. Calculate cluster scores from all answers ──────────
		const scores = createEmptyScores();

		// Collect all answer values into one flat array
		const allAnswers = [
			...(quizAnswers.interests || []),
			...(quizAnswers.subjectStrengths || []),
			...(quizAnswers.certificates || []),
			quizAnswers.preferredField || "",
			quizAnswers.careerDirection || "",
			quizAnswers.learningStyle || "",
		].filter(Boolean);

		// Add points for each answer
		allAnswers.forEach((answer) => {
			const weights = ANSWER_WEIGHTS[answer];
			if (weights) {
				Object.entries(weights).forEach(([cluster, pts]) => {
					if (isCluster(cluster)) scores[cluster] += pts ?? 0;
				});
			}
		});

		// ── 2. Find the strongest cluster ─────────────────────────
		// If somehow all scores are 0 (all answers skipped), fall back to TECH
		const ranking = { ...scores };
		if (Object.values(ranking).every((score) => score === 0)) ranking.TECH = 1;
		const topCluster = (Object.keys(ranking) as Cluster[]).reduce((a, b) =>
			ranking[a] >= ranking[b] ? a : b,
		);

		// ── 3. Rank all programs from the DB on this profile ──────
		// Same matching as the AI quiz: cluster + topics, minus a penalty for programs
		// above the student's level. Other clusters show up when they come close.
		const programs = await db.studyProgram.findMany({
			include: {
				school: { select: { id: true, name: true, shortName: true } },
			},
			take: 500,
		});
		const profile = buildProfile(
			ranking,
			allAnswers,
			quizAnswers.diplomas ?? [],
		);
		const picks = selectResults(rank(profile, indexPrograms(programs)));

		// ── 4. Return results ─────────────────────────────────────
		return c.json({
			success: true,
			scores,
			topCluster,
			results: picks.map((pick) => ({
				id: pick.program.id,
				title: pick.program.name,
				school: pick.program.school?.name ?? "",
				schoolId: pick.program.school?.id ?? "",
				description: pick.program.description || "",
				requiredLevel: pick.program.levelRequired || "",
				duration: pick.program.duration || "",
				tuitionCost: pick.program.tuitionCost || "",
				cluster: pick.program.cluster,
				match: matchPct(pick.score),
				reasons: reasonsFor(pick, profile, lang === "en" ? "en" : "nl"),
			})),
		});
	} catch (err) {
		console.error("Error in POST /api/quiz/recommend:", err);
		return c.json(
			{ error: "Something went wrong calculating recommendations." },
			500,
		);
	}
});

const QUESTION_KEY_MAP: Record<string, string> = {
	q_diplomas: "diplomas",
	q_certificates: "certificates",
	q_educationstatus: "educationStatus",
	q_interests: "interests",
	q_subjectstrengths: "subjectStrengths",
	q_learningstyle: "learningStyle",
	q_preferredfield: "preferredField",
	q_careerdirection: "careerDirection",
};

/* =============================================================
   GET /api/quiz/questions
   ADDED: returns all active questions with their answer options,
   ordered by orderIndex. Used by quiz.js to load questions from
   DB instead of hardcoded questionsData.
   Returns a questionKey derived from the stable seed ID
   (e.g. 'q_interests' → 'interests') so quiz state keys match.
============================================================= */
quizRoutes.get("/questions", async (c) => {
	try {
		const questions = await db.question.findMany({
			where: { isActive: true },
			orderBy: { orderIndex: "asc" },
			include: {
				options: {
					select: {
						id: true,
						text: true,
						textEn: true,
					},
				},
			},
		});

		// Strip the 'q_' prefix from the seed ID to get the quiz state key
		// e.g. 'q_interests' → 'interests', 'q_preferredfield' → 'preferredfield'
		// quiz.js uses these as keys in quizState.answers
		const shaped = questions.map((q) => ({
			...q,
			questionKey: QUESTION_KEY_MAP[q.id] ?? q.id.replace(/^q_/, ""),
		}));

		return c.json(shaped);
	} catch (err) {
		console.error("Error in GET /api/quiz/questions:", err);
		return c.json({ error: "Could not load questions." }, 500);
	}
});

export default quizRoutes;
