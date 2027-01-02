// Where Studi and his chat window go. Pure maths, so it can be tested without a browser.
export type Pos = { x: number; y: number };
export type Size = { w: number; h: number };
/** The side of Studi the chat window is on. */
export type Side = "left" | "right";
export type Rect = { left: number; top: number; w: number; h: number };

export const BTN = 72; // his head, which is the button
export const NECK = { x: 31, y: 66 }; // where the body starts, inside the button
export const FIG_H = 158; // from his cap to his feet
export const MARGIN = 8; // smallest distance to the edge of the screen
export const DEFAULT_SIZE: Size = { w: 352, h: 512 };
export const MIN_W = 280;
export const MIN_H = 240;
const GAP = 24; // between his head and the window: room for his arms
const ARM_L = 22; // how far his arms stick out next to his head
const ARM_R = 12;
const SLACK = 24; // the other side must be this much roomier, so it doesn't flip back and forth
const PHONE_SCALE = 0.62;

/** Is there room for the window next to him, wherever he stands? */
export function fitsBeside(v: Size) {
	return v.w >= 2 * (MIN_W + GAP + MARGIN) + BTN;
}

export function defaultPos(v: Size): Pos {
	return { x: v.w - BTN - 16, y: v.h - BTN - 16 };
}

const clamp = (n: number, min: number, max: number) =>
	Math.max(min, Math.min(n, Math.max(min, max)));

const standsBeside = (v: Size) => v.h >= FIG_H + MARGIN * 2;

/** `pos` is his head while the chat is closed. Standing up, he needs room above and for his arms. */
export function clampPos(p: Pos, v: Size, open: boolean): Pos {
	const standing = open && fitsBeside(v) && standsBeside(v);
	return {
		x: clamp(
			p.x,
			standing ? ARM_L : MARGIN,
			v.w - BTN - (standing ? ARM_R : MARGIN),
		),
		y: clamp(p.y, standing ? MARGIN + FIG_H - BTN : MARGIN, v.h - BTN - MARGIN),
	};
}

const room = (x: number, side: Side, v: Size) =>
	(side === "left" ? x : v.w - x - BTN) - GAP - MARGIN;

/** Stay on the same side as long as the window fits there. */
export function chooseSide(p: Pos, prev: Side, size: Size, v: Size): Side {
	const other: Side = prev === "left" ? "right" : "left";
	const here = room(p.x, prev, v);
	const there = room(p.x, other, v);
	const need = Math.min(size.w, Math.max(here, there));
	return here >= need || here + SLACK >= there ? prev : other;
}

export interface Placement {
	beside: boolean;
	/** False when the screen is too low for his body, e.g. with a phone keyboard open. */
	body: boolean;
	scale: number;
	head: Pos;
	panel: Rect;
	maxW: number;
	maxH: number;
}

/** Everything for an open chat. `p` must already be clamped with `clampPos`. */
export function placeOpen(p: Pos, side: Side, size: Size, v: Size): Placement {
	if (fitsBeside(v)) {
		const body = standsBeside(v);
		const head = body ? { x: p.x, y: p.y + BTN - FIG_H } : p;
		const maxW = room(p.x, side, v);
		const maxH = v.h - MARGIN * 2;
		const w = Math.min(size.w, maxW);
		const h = Math.min(size.h, maxH);
		return {
			beside: true,
			body,
			scale: 1,
			head,
			panel: {
				w,
				h,
				left: side === "left" ? p.x - GAP - w : p.x + BTN + GAP,
				// The bottom lines up with his feet.
				top: clamp(p.y + BTN - h, MARGIN, v.h - MARGIN - h),
			},
			maxW,
			maxH,
		};
	}
	// No room beside him: a smaller Studi stands on top of the window.
	const space = v.h - MARGIN * 2;
	const body = space - FIG_H * PHONE_SCALE >= MIN_H;
	const figure = (body ? FIG_H : BTN) * PHONE_SCALE;
	const maxW = Math.max(0, v.w - MARGIN * 2);
	const maxH = Math.max(0, space - figure);
	const w = Math.min(size.w, maxW);
	const h = Math.min(size.h, maxH);
	const panel = { w, h, left: v.w - MARGIN - w, top: v.h - MARGIN - h };
	return {
		beside: false,
		body,
		scale: PHONE_SCALE,
		head: {
			x: panel.left + w - BTN * PHONE_SCALE - 20,
			y: panel.top - figure,
		},
		panel,
		maxW,
		maxH,
	};
}
