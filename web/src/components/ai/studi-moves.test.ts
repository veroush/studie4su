import { describe, expect, it } from "vitest";
import { createMovePicker, PROMPT_MOVES } from "./studi-moves";
import { POSE_CSS } from "./studi-poses";

describe("createMovePicker", () => {
	it("plays every move once before any comes back", () => {
		const next = createMovePicker();
		for (let round = 0; round < 50; round++) {
			const bag = PROMPT_MOVES.map(() => next());
			expect(new Set(bag).size).toBe(PROMPT_MOVES.length);
		}
	});

	it("never plays the same move twice in a row", () => {
		const next = createMovePicker();
		let last = next();
		for (let i = 0; i < 2000; i++) {
			const move = next();
			expect(move).not.toBe(last);
			last = move;
		}
	});
});

describe("POSE_CSS", () => {
	it("has valid numbers and an animation for every move", () => {
		expect(POSE_CSS).not.toMatch(/NaN|undefined|Infinity/);
		for (const move of PROMPT_MOVES)
			expect(POSE_CSS).toContain(`@keyframes sf-${move}-`);
	});
});
