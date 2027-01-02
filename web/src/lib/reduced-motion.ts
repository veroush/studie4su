/** True when the visitor asked their device for less movement. */
export function prefersReducedMotion() {
	return (
		typeof window !== "undefined" &&
		!!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
	);
}
