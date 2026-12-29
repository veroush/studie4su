import { useEffect } from "react";

/** Keeps the browser tab in the chosen language, or on the loaded school or program. */
export function usePageTitle(title: string | undefined) {
	useEffect(() => {
		if (title) document.title = `${title} | Studie4SU`;
	}, [title]);
}
