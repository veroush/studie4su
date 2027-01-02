/** "University" in the database reads "Universiteit" in Dutch; unknown types stay as they are. */
export function schoolTypeLabel(type: string, t: (key: string) => string) {
	return type === "University" ? t("schools.typeUniversity") : type;
}

/** "Leysweg 86, Paramaribo" → ["Paramaribo"]; "Paramaribo en Nickerie" → both. */
export function schoolPlaces(location: string | null | undefined): string[] {
	const place = location?.split(",").pop()?.trim() ?? "";
	return place.split(/\s+en\s+|\s*[&/]\s*/).filter(Boolean);
}
