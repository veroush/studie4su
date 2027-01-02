import { BTN, MARGIN, type Pos, type Size } from "./studi-placement";

const WIDTH = 288;
const GAP = 14;

const BUBBLE_CSS = `
.studi-bubble { animation: studi-bubble-in .35s cubic-bezier(.3,1.5,.5,1); }
@keyframes studi-bubble-in { from { opacity: 0; transform: scale(.6); } to { opacity: 1; transform: none; } }
`;

export interface BubbleCopy {
	bubbleTitle: string;
	bubbleText: string;
	bubbleAsk: string;
	bubbleClose: string;
	hintMove: string;
	hintReset: string;
}

/**
 * What Studi says next to his face while the chat is closed. With `onAsk` it is the
 * introduction with buttons; without it, it only shows while the mouse is on him.
 */
export function StudiBubble({
	pos,
	screen,
	copy,
	onAsk,
	onClose,
}: {
	pos: Pos;
	screen: Size;
	copy: BubbleCopy;
	onAsk?: () => void;
	onClose?: () => void;
}) {
	const onLeft = pos.x + BTN / 2 > screen.w / 2;
	const above = pos.y + BTN / 2 > screen.h / 2;
	const room = (onLeft ? pos.x : screen.w - pos.x - BTN) - GAP - MARGIN;
	const style = {
		width: Math.min(WIDTH, room),
		...(onLeft
			? { right: screen.w - pos.x + GAP }
			: { left: pos.x + BTN + GAP }),
		// The edge next to his head stays put; the bubble grows away from the screen edge.
		...(above ? { bottom: screen.h - pos.y - BTN } : { top: pos.y }),
		transformOrigin: `${onLeft ? "right" : "left"} ${above ? "bottom" : "top"}`,
	};
	const tail = `absolute h-4 w-4 rotate-45 border-gold bg-cream ${
		onLeft
			? "-right-[9px] border-r-2 border-t-2"
			: "-left-[9px] border-b-2 border-l-2"
	} ${above ? "bottom-6" : "top-6"}`;
	const text = (
		<>
			<span className="block font-display text-base font-bold leading-snug text-green">
				{copy.bubbleTitle}
			</span>
			<span className="mt-1 block text-sm leading-snug text-ink">
				{copy.bubbleText}
			</span>
		</>
	);

	return (
		<div
			data-studi-ignore=""
			data-testid="studi-bubble"
			className={`studi-bubble fixed z-50 rounded-2xl border-2 border-gold bg-cream text-left shadow-xl [--focus:var(--color-green)] ${
				onAsk ? "" : "pointer-events-none"
			}`}
			style={style}
		>
			<style>{BUBBLE_CSS}</style>
			<span aria-hidden="true" className={tail} />
			{onAsk ? (
				<>
					<button
						type="button"
						onClick={onAsk}
						className="group relative block w-full cursor-pointer rounded-2xl p-4 pr-10 text-left"
					>
						{text}
						<span className="mt-3 inline-block rounded-lg bg-green px-3 py-1.5 text-sm font-semibold text-white group-hover:bg-green-deep">
							{copy.bubbleAsk}
						</span>
					</button>
					<button
						type="button"
						onClick={onClose}
						aria-label={copy.bubbleClose}
						className="absolute right-0 top-0 flex h-11 w-11 cursor-pointer items-center justify-center text-base text-ink-muted hover:text-ink"
					>
						✕
					</button>
				</>
			) : (
				<div aria-hidden="true" className="relative p-4">
					{text}
					<span className="mt-2 block border-t border-cream-line pt-2 text-xs text-ink-muted">
						{copy.hintMove} · {copy.hintReset}
					</span>
				</div>
			)}
		</div>
	);
}
