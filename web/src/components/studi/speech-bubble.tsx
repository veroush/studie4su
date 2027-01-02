const TAIL = {
	right: "-right-1.5 top-1/2 -translate-y-1/2",
	down: "-bottom-1.5 left-[30%]",
};

/**
 * What Studi says next to a scene; the tail points at him. Only small talk, so it is
 * hidden from screen readers. The animation comes with the scene (scene-props.tsx).
 */
export function SpeechBubble({
	children,
	tail = "right",
	className = "bg-cream",
}: {
	children: React.ReactNode;
	tail?: keyof typeof TAIL;
	/** The colour of the bubble. */
	className?: string;
}) {
	return (
		<p
			aria-hidden="true"
			className={`studi-says relative rounded-xl px-3 py-2 text-sm font-semibold leading-snug text-ink md:px-4 md:py-2.5 md:text-base ${className}`}
		>
			{children}
			<span className={`absolute h-3 w-3 rotate-45 bg-inherit ${TAIL[tail]}`} />
		</p>
	);
}
