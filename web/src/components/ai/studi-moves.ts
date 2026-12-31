/** What Studi does while he looks up an answer. A different one for every message. */
export const PROMPT_MOVES = [
	"read",
	"write",
	"search",
	"type",
	"scratch",
	"juggle",
	"dance",
	"run",
] as const;

export type PromptMove = (typeof PROMPT_MOVES)[number];

/** "rest" is just his head; "hop" is the little jump when he introduces himself. */
export type Move =
	| PromptMove
	| "rest"
	| "hop"
	| "idle"
	| "wave"
	| "cheer"
	| "shrug";

/**
 * Draws moves from a shuffled bag: all of them play once before any comes back,
 * and a new bag never starts with the move that was just shown.
 */
export function createMovePicker(random: () => number = Math.random) {
	let bag: PromptMove[] = [];
	let last: PromptMove | undefined;
	return (): PromptMove => {
		if (bag.length === 0) {
			bag = [...PROMPT_MOVES];
			for (let i = bag.length - 1; i > 0; i--) {
				const j = Math.floor(random() * (i + 1));
				[bag[i], bag[j]] = [bag[j], bag[i]];
			}
			// Moves are taken from the end.
			if (bag[bag.length - 1] === last) bag.reverse();
		}
		last = bag.pop() as PromptMove;
		return last;
	};
}
