// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LanguageProvider } from "@/lib/i18n/language-context";
import { PROGRAMS } from "../../../prisma/catalogue";
import { Hero } from "./hero";
import { HERO_CAREERS } from "./hero-careers";

vi.mock("@tanstack/react-router", () => ({
	Link: ({
		to,
		params,
		className,
		children,
	}: {
		to: string;
		params?: { programId: string };
		className?: string;
		children: ReactNode;
	}) => (
		<a
			href={to.replace("$programId", params?.programId ?? "")}
			className={className}
		>
			{children}
		</a>
	),
}));

const fetchMock = vi.fn();

async function renderHero() {
	const view = render(
		<QueryClientProvider client={new QueryClient()}>
			<LanguageProvider>
				<Hero schoolCount={20} programCount={84} />
			</LanguageProvider>
		</QueryClientProvider>,
	);
	await wait(10);
	return view;
}
const wait = (ms: number) =>
	act(async () => {
		await vi.advanceTimersByTimeAsync(ms);
	});
const word = (root: HTMLElement) =>
	root.querySelector(".hero-word")?.textContent;

beforeEach(() => {
	vi.useFakeTimers();
	window.localStorage.clear();
	vi.stubGlobal("fetch", fetchMock);
	fetchMock.mockImplementation(async (url: string) => {
		const program = PROGRAMS.find((p) => url.endsWith(`/${p.id}`));
		return {
			ok: true,
			json: async () => ({
				name: program?.name,
				school: { name: "School", shortName: "SCH" },
			}),
		};
	});
});
afterEach(() => {
	cleanup();
	vi.useRealTimers();
	vi.unstubAllGlobals();
});

describe("HERO_CAREERS", () => {
	it.each(HERO_CAREERS)("$nl is a career of $programId", (career) => {
		const program = PROGRAMS.find((p) => p.id === career.programId);
		const english = career.en.replace(/^an? /, "");
		expect(program?.careers.toLowerCase()).toContain(career.nl);
		expect(program?.careersEn.toLowerCase()).toContain(english);
	});
});

describe("Hero", () => {
	it("shows the first career with its study and the real numbers", async () => {
		const { container } = await renderHero();
		expect(word(container)).toBe("bioloog.");
		expect(container.textContent).toContain("Kan met Biologie bij SCH");
		expect(container.textContent).toContain("84 opleidingen bij 20 scholen");
		expect(
			container.querySelectorAll('a[href="/programs/prog_aa3"]'),
		).toHaveLength(2);
	});

	it("goes to the next career, until it is paused", async () => {
		const { container, getByRole } = await renderHero();
		await wait(3300);
		expect(word(container)).toBe("arts.");
		expect(container.querySelector('[data-scene="doctor"]')).toBeTruthy();
		fireEvent.click(getByRole("button"));
		await wait(10_000);
		expect(word(container)).toBe("arts.");
		fireEvent.click(getByRole("button"));
		await wait(3300);
		expect(word(container)).toBe("rechter.");
	});

	it("waits for the opening screen", async () => {
		const splash = document.createElement("div");
		splash.id = "splash";
		document.body.append(splash);
		const { container } = await renderHero();
		await wait(10_000);
		expect(word(container)).toBe("bioloog.");
		splash.remove();
		await wait(3300);
		expect(word(container)).toBe("arts.");
	});

	it("doesn't link to a program that isn't there", async () => {
		fetchMock.mockResolvedValue({ ok: false, json: async () => ({}) });
		const { container } = await renderHero();
		expect(word(container)).toBe("bioloog.");
		expect(container.querySelector('a[href^="/programs/"]')).toBeNull();
	});
});
