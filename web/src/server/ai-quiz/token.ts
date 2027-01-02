// web/src/server/ai-quiz/token.ts
// De quiz bewaart niets op de server: de tussenstand reist mee in een ondertekend token.
// De browser kan het token lezen (base64) maar niet aanpassen zonder dat de handtekening breekt.
// Het token is gebonden aan de ingelogde gebruiker en verloopt na 45 minuten zonder activiteit.
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { Progress } from "./belief";

/** Alleen vraag-id's en antwoorden, nooit vraagteksten of wat de leerling zelf typte. */
export type QuizState = Progress & {
	v: 2;
	uid: string;
	iat: number;
	exp: number;
	/** De vraag die nu openstaat (LEVEL_ID voor vraag 1), of null als er geraden is. */
	pending: string | null;
	/** Bij vraag 1: het niveau per optie (o1, o2, ...). */
	levels?: number[];
	/** De opleiding die nu als gok op het scherm staat. */
	guess: string | null;
	guesses: number;
	/** Bij hoeveel antwoorden de laatste gok was. */
	guessedAt: number | null;
};

export const TOKEN_TTL_MS = 45 * 60 * 1000;
export const MAX_TOKEN_BYTES = 16 * 1024;

// Sleutel afgeleid van BETTER_AUTH_SECRET (wordt nooit gelogd of teruggegeven). Ontbreekt die,
// dan een willekeurige sleutel per proces: veilig, maar tokens vervallen dan bij een herstart.
let key: Buffer | null = null;
const signingKey = () => {
	if (!key) {
		const secret = process.env.BETTER_AUTH_SECRET;
		key = secret
			? createHmac("sha256", secret).update("ai-quiz-v1").digest()
			: randomBytes(32);
	}
	return key;
};

const mac = (payload: string) =>
	createHmac("sha256", signingKey()).update(payload).digest("base64url");

export function signState(
	state: Omit<QuizState, "iat" | "exp" | "v">,
	now = Date.now(),
): string {
	const full: QuizState = { ...state, v: 2, iat: now, exp: now + TOKEN_TTL_MS };
	const payload = Buffer.from(JSON.stringify(full)).toString("base64url");
	return `${payload}.${mac(payload)}`;
}

/** Geeft de tussenstand terug, of null als het token ongeldig, verlopen of van iemand anders is. */
export function verifyState(
	token: unknown,
	uid: string,
	now = Date.now(),
): QuizState | null {
	if (typeof token !== "string" || token.length > MAX_TOKEN_BYTES) return null;
	const dot = token.indexOf(".");
	if (dot <= 0 || dot !== token.lastIndexOf(".")) return null;
	const payload = token.slice(0, dot);
	const given = Buffer.from(token.slice(dot + 1));
	const expected = Buffer.from(mac(payload));
	if (given.length !== expected.length || !timingSafeEqual(given, expected))
		return null;
	try {
		const state = JSON.parse(
			Buffer.from(payload, "base64url").toString("utf8"),
		) as QuizState;
		if (
			state?.v !== 2 ||
			state.uid !== uid ||
			typeof state.exp !== "number" ||
			state.exp < now
		)
			return null;
		return state;
	} catch {
		return null;
	}
}
