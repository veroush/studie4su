// web/src/server/routes/ai-scraper.ts
// AI-invulhulp voor de adminformulieren (school, opleiding, open dag). Gemini leest de website en deze route
// geeft alleen gecontroleerde velden terug. Er wordt hier NOOIT iets opgeslagen: dat gebeurt pas als de
// beheerder het formulier zelf verstuurt. Login en adminrol worden in app.ts gecontroleerd (/admin/*).
import type { Schema } from "@google/genai";
import { Hono } from "hono";
import { prisma } from "../../db";
import { take } from "../ai-quiz/limits";
import {
	fieldSchemas,
	fieldsPrompt,
	isScrapeType,
	listPrompt,
	listSchema,
	parseFields,
	parseOptions,
	publicUrl,
	sameSiteUrl,
	siteHost,
} from "../ai-scraper/prompts";
import { generate } from "../lib/gemini";
import type { AuthVariables } from "../middleware/session";

const aiScraperRoutes = new Hono<{ Variables: AuthVariables }>();

const SCRAPES_PER_DAY = 100; // per beheerder
const DAY = 24 * 60 * 60 * 1000;

type SchoolRow = {
	id: string;
	name: string;
	shortName: string | null;
	website: string | null;
};

/** Fout met een duidelijke melding voor de beheerder. */
class ScrapeError extends Error {
	status: 422 | 502;
	constructor(message: string, status: 422 | 502) {
		super(message);
		this.status = status;
	}
}

// Laat Gemini de pagina('s) lezen. Kon geen enkele pagina geopend worden, dan gebruiken we het antwoord niet:
// het zou dan verzonnen kunnen zijn.
async function readPage(
	prompt: { system: string; user: string },
	schema: Schema,
): Promise<string | undefined> {
	const response = await generate({
		contents: [{ role: "user", parts: [{ text: prompt.user }] }],
		config: {
			systemInstruction: prompt.system,
			tools: [{ urlContext: {} }],
			responseMimeType: "application/json",
			responseSchema: schema,
			// "Denk-tokens" tellen mee, dus ruim genomen; weinig denken houdt het snel.
			maxOutputTokens: 16384,
			// biome-ignore lint/suspicious/noExplicitAny: thinkingLevel is in de SDK een enum
			thinkingConfig: { thinkingLevel: "LOW" as any },
		},
	});
	const pages =
		response.candidates?.[0]?.urlContextMetadata?.urlMetadata ?? [];
	if (!pages.some((p) => String(p.urlRetrievalStatus).endsWith("SUCCESS"))) {
		throw new ScrapeError(
			"The website could not be opened. Check the URL or try another page of the site.",
			422,
		);
	}
	return response.text;
}

const normalize = (s: string | null | undefined) =>
	(s ?? "")
		.toLowerCase()
		.replace(/[^\p{L}\p{N}]+/gu, " ")
		.trim();

/** Zoekt de school in de database: eerst op naam of afkorting, dan op website. Bij twijfel geen keuze. */
export function matchSchool(
	schools: SchoolRow[],
	schoolName: string,
	pageUrl: string,
): SchoolRow | null {
	const name = normalize(schoolName);
	const byName = name
		? schools.filter(
				(s) => normalize(s.name) === name || normalize(s.shortName) === name,
			)
		: [];
	if (byName.length) return byName.length === 1 ? byName[0] : null;
	const host = siteHost(pageUrl);
	const byHost = schools.filter((s) => host && siteHost(s.website) === host);
	return byHost.length === 1 ? byHost[0] : null;
}

aiScraperRoutes.post("/", async (c) => {
	const body = await c.req.json().catch(() => ({}));
	const type = body?.type;
	if (!isScrapeType(type)) return c.json({ error: "Invalid type" }, 400);
	const url = publicUrl(body?.url);
	if (!url)
		return c.json(
			{ error: "Enter a valid public website URL, e.g. https://example.sr" },
			400,
		);

	const uid = (c.get("user") as { id?: string } | null)?.id ?? "admin";
	if (!take(`scraper:${uid}`, SCRAPES_PER_DAY, DAY))
		return c.json(
			{ error: "Daily limit for AI fill-in reached. Try again tomorrow." },
			429,
		);

	try {
		let choice =
			typeof body.choice?.name === "string" && body.choice.name.trim()
				? {
						name: [body.choice.name, body.choice.detail]
							.filter((x) => typeof x === "string" && x.trim())
							.join(" - ")
							.slice(0, 400),
						url: sameSiteUrl(body.choice.url, url),
					}
				: null;

		// Een pagina kan meerdere opleidingen of open dagen bevatten: dan kiest de beheerder er eerst een.
		if (type !== "school" && !choice) {
			const options = parseOptions(
				await readPage(listPrompt(type, url), listSchema),
				url,
			);
			if (!options)
				throw new ScrapeError("The AI gave an unusable answer. Try again.", 502);
			if (options.length === 0)
				throw new ScrapeError(
					type === "program"
						? "No programs found on this page."
						: "No open houses found on this page.",
					422,
				);
			if (options.length > 1) return c.json({ status: "choose", options });
			choice = options[0];
		}

		const urls = [...new Set([choice?.url ?? url, url])];
		const parsed = parseFields(
			type,
			await readPage(fieldsPrompt(type, urls, choice?.name), fieldSchemas[type]),
		);
		if (!parsed)
			throw new ScrapeError("The AI gave an unusable answer. Try again.", 502);
		const { fields, notes, schoolName } = parsed;
		if (Object.keys(fields).length === 0)
			throw new ScrapeError("No usable information found on this page.", 422);

		if (type !== "school") {
			const schools: SchoolRow[] = await prisma.school.findMany({
				select: { id: true, name: true, shortName: true, website: true },
			});
			const school = matchSchool(schools, schoolName, url);
			if (school) fields.schoolId = school.id;
			else
				notes.push(
					schoolName
						? `School "${schoolName}" was not recognized. Select the school yourself, or add it first.`
						: "The school was not recognized. Select it yourself.",
				);
		}
		return c.json({ status: "done", fields, notes });
	} catch (err: unknown) {
		if (err instanceof ScrapeError)
			return c.json({ error: err.message }, err.status);
		console.error("AI scraper error:", err);
		const status = (err as { status?: number })?.status;
		// 404 = het laatste reservemodel bestaat niet meer; de modellen daarvoor waren dan overbelast.
		if (status && [404, 429, 500, 503, 504].includes(status))
			return c.json(
				{ error: "The AI is busy right now. Wait a minute and try again." },
				503,
			);
		return c.json(
			{ error: "The AI is not available right now. Try again later." },
			502,
		);
	}
});

export default aiScraperRoutes;
