interface IllustrationTileProps {
	children: React.ReactNode;
	className?: string;
}

// Studi's body and props are dark green lines, which disappear on a dark surface.
// This cream tile gives them paper to stand on, the same way About frames its drawings.
export function IllustrationTile({
	children,
	className = "",
}: IllustrationTileProps) {
	return (
		<div
			aria-hidden="true"
			className={`flex items-end justify-center gap-3 rounded-2xl bg-cream px-6 py-4 ${className}`}
		>
			{children}
		</div>
	);
}
