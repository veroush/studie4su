// web/src/server/lib/gemini.ts
// Gedeelde Gemini-aanroep voor Studi (ai.ts), de AI-quiz (ai-quiz.ts) en de scraper (ai-scraper.ts):
// modellen, fallback-volgorde en tijdslimieten.
import { type GenerateContentParameters, GoogleGenAI } from "@google/genai";

// Modellen in volgorde van voorkeur. Is het eerste model overbelast (503 "high demand") of heeft het
// z'n limiet bereikt (429), dan probeert de server automatisch het volgende model. Elk model heeft
// zijn eigen capaciteit, dus meestal werkt het tweede nog gewoon.
export const MODELS = [
	"gemini-3.6-flash",
	"gemini-3.5-flash-lite",
	"gemini-3.1-flash-lite",
];

// Snelle modellen eerst, voor kleine taken waar iemand op zit te wachten.
export const FAST_MODELS = [
	"gemini-3.5-flash-lite",
	"gemini-3.1-flash-lite",
	"gemini-3.6-flash",
];

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Fouten waarbij een ander model of een nieuwe poging helpt: 404 (model bestaat niet),
// 429 (limiet), 500/502/503/504 (Google heeft een storing of is overbelast).
const FALLBACK_STATUSES = new Set([404, 429, 500, 502, 503, 504]);
const sleep = (ms: number) =>
	new Promise((r) => setTimeout(r, process.env.NODE_ENV === "test" ? 0 : ms));

// Soms neemt Google een vraag aan maar antwoordt nooit. Zonder tijdslimiet blijft de chat dan eindeloos
// "denken". Daarom krijgt elke poging een limiet (langer als er een website gelezen wordt).
const TIMEOUT_MS = 20_000;
const TIMEOUT_WITH_TOOLS_MS = 35_000;

function withTimeout<T>(
	run: (signal: AbortSignal) => Promise<T>,
	ms: number,
): Promise<T> {
	const ctrl = new AbortController();
	let timer: ReturnType<typeof setTimeout>;
	const limit = new Promise<never>((_, reject) => {
		timer = setTimeout(() => {
			ctrl.abort();
			reject(
				Object.assign(
					new Error(`Geen antwoord van Gemini binnen ${ms / 1000} seconden`),
					{ status: 504, timeout: true },
				),
			);
		}, ms);
	});
	return Promise.race([run(ctrl.signal), limit]).finally(() =>
		clearTimeout(timer),
	);
}

// Vraagt Gemini om een antwoord. Het eerste model krijgt een tweede kans na een korte pauze,
// daarna volgen de andere modellen. Andere fouten (bijv. verkeerde key) worden meteen doorgegeven.
// Met `attemptMs` krijgt elke poging een eigen limiet, met `totalMs` alle pogingen samen.
export async function generate(
	params: Omit<GenerateContentParameters, "model">,
	{
		models = MODELS,
		attemptMs = params.config?.tools?.length
			? TIMEOUT_WITH_TOOLS_MS
			: TIMEOUT_MS,
		totalMs = Number.POSITIVE_INFINITY,
	}: { models?: string[]; attemptMs?: number; totalMs?: number } = {},
) {
	const deadline = Date.now() + totalMs;
	// biome-ignore lint/suspicious/noExplicitAny: SDK-fouten hebben geen vast type
	let lastErr: any;
	for (let i = 0; i < models.length; i++) {
		const model = models[i];
		const attempts = i === 0 ? 2 : 1;
		for (let attempt = 1; attempt <= attempts; attempt++) {
			const ms = Math.min(attemptMs, deadline - Date.now());
			if (lastErr && ms <= 0) throw lastErr; // de tijd is op
			try {
				return await withTimeout(
					(signal) =>
						ai.models.generateContent({
							...params,
							// biome-ignore lint/suspicious/noExplicitAny: abortSignal staat niet in elk SDK-type
							config: { ...params.config, abortSignal: signal } as any,
							model,
						}),
					ms,
				);
			} catch (e: unknown) {
				// biome-ignore lint/suspicious/noExplicitAny: SDK-fouten hebben geen vast type
				const err = e as any;
				lastErr = err;
				if (!FALLBACK_STATUSES.has(err?.status)) throw err;
				console.warn(
					`AI: ${model} gaf ${err.status} (poging ${attempt} van ${attempts})`,
				);
				if (err.status === 429 || err.status === 404 || err.timeout) break; // wachten helpt niet: direct naar het volgende model
				if (attempt < attempts) await sleep(700);
			}
		}
	}
	throw lastErr;
}
