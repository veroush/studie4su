import { describe, expect, it } from "vitest";
import {
	BTN,
	chooseSide,
	clampPos,
	DEFAULT_SIZE,
	defaultPos,
	FIG_H,
	MIN_H,
	MIN_W,
	type Pos,
	placeOpen,
	type Side,
} from "./studi-placement";

const SCREENS = {
	desktop: { w: 1440, h: 900 },
	"smallest screen with room beside him": { w: 696, h: 600 },
	tablet: { w: 768, h: 1024 },
	"phone on its side": { w: 844, h: 390 },
	phone: { w: 390, h: 844 },
	"small phone": { w: 320, h: 568 },
	"phone with keyboard": { w: 390, h: 350 },
};

describe.each(Object.entries(SCREENS))("placeOpen on %s", (_name, v) => {
	const spots: Record<string, Pos> = {
		default: defaultPos(v),
		"top left": { x: -50, y: -50 },
		"top right": { x: v.w, y: -50 },
		"bottom left": { x: -50, y: v.h },
		"bottom right": { x: v.w, y: v.h },
		middle: { x: v.w / 2 - BTN / 2, y: v.h / 2 },
	};
	const cases = Object.entries(spots).flatMap(([spot, raw]) =>
		(["left", "right"] as Side[]).map((side) => ({ spot, side, raw })),
	);

	it.each(cases)("fits at $spot, coming from $side", ({ raw, side }) => {
		const p = clampPos(raw, v, true);
		const chosen = chooseSide(p, side, DEFAULT_SIZE, v);
		const at = placeOpen(p, chosen, DEFAULT_SIZE, v);
		const { panel, head, scale } = at;
		const figH = (at.body ? FIG_H : BTN) * scale;

		expect(panel.left).toBeGreaterThanOrEqual(0);
		expect(panel.top).toBeGreaterThanOrEqual(0);
		expect(panel.left + panel.w).toBeLessThanOrEqual(v.w);
		expect(panel.top + panel.h).toBeLessThanOrEqual(v.h);
		expect(panel.w).toBeGreaterThanOrEqual(MIN_W);
		expect(panel.h).toBeGreaterThanOrEqual(MIN_H);

		expect(head.x).toBeGreaterThanOrEqual(0);
		expect(head.y).toBeGreaterThanOrEqual(0);
		expect(head.x + BTN * scale).toBeLessThanOrEqual(v.w);
		expect(head.y + figH).toBeLessThanOrEqual(v.h);

		const apart =
			panel.left + panel.w <= head.x ||
			head.x + BTN * scale <= panel.left ||
			head.y + figH <= panel.top + 0.01;
		expect(apart).toBe(true);
	});
});

describe("body and side", () => {
	it("folds the body away when a phone keyboard is open", () => {
		const v = SCREENS["phone with keyboard"];
		expect(placeOpen(defaultPos(v), "left", DEFAULT_SIZE, v).body).toBe(false);
		const tall = SCREENS.phone;
		expect(placeOpen(defaultPos(tall), "left", DEFAULT_SIZE, tall).body).toBe(
			true,
		);
	});

	it("moves the window to his other side only when it no longer fits", () => {
		const v = SCREENS.desktop;
		expect(chooseSide({ x: 700, y: 500 }, "left", DEFAULT_SIZE, v)).toBe(
			"left",
		);
		expect(chooseSide({ x: 700, y: 500 }, "right", DEFAULT_SIZE, v)).toBe(
			"right",
		);
		expect(chooseSide({ x: 100, y: 500 }, "left", DEFAULT_SIZE, v)).toBe(
			"right",
		);
	});
});
