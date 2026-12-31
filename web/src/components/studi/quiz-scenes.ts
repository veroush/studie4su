import type { SceneName } from "./studi-scene";

/** What Studi does at every question. His line is `studiScenes.lines.<scene>`. */
export const QUIZ_SCENES = [
	"confused",
	"search",
	"write",
	"signpost",
	"idea",
	"juggle",
	"telescope",
	"walk",
	"weigh",
	"puzzle",
	"climb",
	"read",
	"type",
	"dance",
] as const satisfies readonly SceneName[];

// After the last one it goes on with the scenes from the second half of the quiz.
const REPEAT_FROM = 6;

/** The same question always gets the same scene, so "previous" shows it again. */
export function quizScene(turn: number): (typeof QUIZ_SCENES)[number] {
	const i = Math.max(1, Math.floor(turn) || 1) - 1;
	return QUIZ_SCENES[
		i < QUIZ_SCENES.length
			? i
			: REPEAT_FROM +
				((i - QUIZ_SCENES.length) % (QUIZ_SCENES.length - REPEAT_FROM))
	];
}
