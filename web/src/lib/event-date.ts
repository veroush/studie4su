import type { Language } from "@/lib/i18n/language-context";

const locale = (lang: Language) => (lang === "en" ? "en-US" : "nl-NL");

/** "zaterdag 14 maart 2026" */
export function formatEventDay(date: string, lang: Language) {
	return new Date(date).toLocaleDateString(locale(lang), {
		weekday: "long",
		day: "numeric",
		month: "long",
		year: "numeric",
	});
}

/** "09:00" or "09:00 AM" */
export function formatEventTime(date: string, lang: Language) {
	return new Date(date).toLocaleTimeString(locale(lang), {
		hour: "2-digit",
		minute: "2-digit",
	});
}

/** Today counts as upcoming, also after the event has started. */
export function isUpcoming(date: string) {
	return new Date(date) >= new Date(new Date().setHours(0, 0, 0, 0));
}
