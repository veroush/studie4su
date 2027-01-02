const SITE = "Studie4SU";

/** Route `head()` content: the Dutch title and description search engines see. */
export function pageHead(title: string, description?: string) {
	return {
		meta: [
			{ title: `${title} | ${SITE}` },
			...(description ? [{ name: "description", content: description }] : []),
		],
	};
}
