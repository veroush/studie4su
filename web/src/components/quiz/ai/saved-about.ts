// Bewaart wat een bezoeker typte tijdens het inloggen: alleen in dit tabblad, tot de quiz begint.
const KEY = "studie4su-quiz-about";

export function saveAbout(about: string) {
	try {
		if (about) sessionStorage.setItem(KEY, about);
		else sessionStorage.removeItem(KEY);
	} catch {
		// Opslag geblokkeerd: dan typt de leerling het opnieuw.
	}
}

export function readAbout(): string {
	try {
		return sessionStorage.getItem(KEY) ?? "";
	} catch {
		return "";
	}
}
