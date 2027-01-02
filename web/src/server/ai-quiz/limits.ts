// web/src/server/ai-quiz/limits.ts
// Eenvoudige limieten in het geheugen (sliding window) om misbruik en AI-kosten te beperken.
// Let op: per serverproces en weg na een herstart. Prima voor één Node/Nitro-server; bij meerdere
// instanties of Cloudflare Workers is gedeelde opslag nodig (zie Open Decision #1 in CLAUDE.md).

export const LIMITS = {
	startsPerDay: 5, // nieuwe AI-quizzen per gebruiker per 24 uur
	geminiPerDay: 40, // Gemini-aanroepen per gebruiker per 24 uur (daarna vaste redenen)
	// Verzoeken per IP-adres per 10 minuten. Eén quiz is ongeveer 20 verzoeken en een hele klas deelt
	// vaak één IP-adres, dus ruim genoeg voor zo'n 30 leerlingen tegelijk.
	ipPerWindow: 600,
};
const DAY = 24 * 60 * 60 * 1000;
const TEN_MIN = 10 * 60 * 1000;

const buckets = new Map<string, number[]>();

/** Telt een poging mee als die binnen de limiet valt. Geeft false terug als de limiet bereikt is. */
export function take(
	key: string,
	limit: number,
	windowMs: number,
	now = Date.now(),
): boolean {
	const recent = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
	if (recent.length >= limit) {
		buckets.set(key, recent);
		return false;
	}
	recent.push(now);
	buckets.set(key, recent);
	// Af en toe opruimen zodat de map niet blijft groeien.
	if (buckets.size > 5000) {
		for (const [k, ts] of buckets)
			if (!ts.some((t) => now - t < DAY)) buckets.delete(k);
	}
	return true;
}

export const takeStart = (uid: string, now?: number) =>
	take(`start:${uid}`, LIMITS.startsPerDay, DAY, now);
export const takeGemini = (uid: string, now?: number) =>
	take(`gemini:${uid}`, LIMITS.geminiPerDay, DAY, now);
export const takeIp = (ip: string, now?: number) =>
	take(`ip:${ip}`, LIMITS.ipPerWindow, TEN_MIN, now);

/** Alleen voor tests. */
export const resetLimits = () => buckets.clear();
