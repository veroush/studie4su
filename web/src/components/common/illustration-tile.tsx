interface IllustrationTileProps {
	children: React.ReactNode;
	className?: string;
}

// The stickmen are black line art, which disappears on dark green. This cream
// tile gives them paper to stand on, the same way About frames its drawings.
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
