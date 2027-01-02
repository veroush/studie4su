/**
 * Studi, the mascot. Decorative: his name is always in the text next to him.
 * The drawing has a thin cream edge, so it works on dark and light surfaces.
 * Same artwork as GraduateLoader, which fills him up while the site loads.
 */
export function Studi({ className = "" }: { className?: string }) {
	return (
		<img
			src="/img/studi.svg"
			alt=""
			width={162}
			height={146}
			draggable={false}
			className={`flex-shrink-0 object-contain ${className}`}
		/>
	);
}
