// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { sceneCss } from "@/components/ai/studi-poses";
import { LanguageProvider } from "@/lib/i18n/language-context";
import { translations } from "@/lib/i18n/translations";
import { QUIZ_SCENES, quizScene } from "./quiz-scenes";
import { SCENES, type SceneName, StudiScene } from "./studi-scene";

const names = Object.keys(SCENES) as SceneName[];

afterEach(cleanup);

describe("quizScene", () => {
	it("shows every scene once, and never the same one twice in a row", () => {
		const turns = Array.from({ length: 40 }, (_, i) => quizScene(i + 1));
		expect(turns.slice(0, QUIZ_SCENES.length)).toEqual([...QUIZ_SCENES]);
		for (let i = 1; i < turns.length; i++)
			expect(turns[i]).not.toBe(turns[i - 1]);
	});

	it("starts at the first scene for odd input", () => {
		for (const turn of [0, -3, Number.NaN])
			expect(quizScene(turn)).toBe(QUIZ_SCENES[0]);
	});

	it("has a line in both languages for every scene", () => {
		for (const lang of ["nl", "en"] as const) {
			const lines: Record<string, string> =
				translations[lang].studiScenes.lines;
			for (const scene of [...QUIZ_SCENES, "celebrate"])
				expect(lines[scene], `${lang} ${scene}`).toBeTruthy();
		}
	});
});

describe("StudiScene", () => {
	it.each(
		names,
	)("draws %s without broken numbers or missing texts", (scene) => {
		const { container } = render(
			<LanguageProvider>
				<StudiScene scene={scene} />
			</LanguageProvider>,
		);
		const svg = container.querySelector(`[data-scene="${scene}"]`);
		expect(svg?.getAttribute("aria-hidden")).toBe("true");
		expect(svg?.querySelector('image[href="/img/studi.svg"]')).toBeTruthy();
		expect(svg?.outerHTML).not.toMatch(/NaN|undefined|studiScenes/);
	});

	it.each(names)("has valid keyframes for %s", (scene) => {
		const css = sceneCss(SCENES[scene].move);
		expect(css).not.toMatch(/NaN|undefined|Infinity/);
		expect(css).toContain(`@keyframes sf-${SCENES[scene].move}-`);
	});
});
