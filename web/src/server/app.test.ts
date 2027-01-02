import { beforeEach, describe, expect, it, vi } from "vitest";

const { getSession, handler } = vi.hoisted(() => ({
	getSession: vi.fn(),
	handler: vi.fn(async () => new Response("{}")),
}));

vi.mock("#/lib/auth", () => ({ auth: { api: { getSession }, handler } }));
vi.mock("#/db", () => {
	const table = {
		findMany: async () => [],
		findFirst: async () => ({ aboutUs: { hero: {}, team: [] } }),
		create: async () => ({}),
	};
	return { prisma: new Proxy({}, { get: () => table }) };
});

import app from "./app";

const post = (body: unknown) => ({
	method: "POST",
	headers: { "Content-Type": "application/json" },
	body: JSON.stringify(body),
});

beforeEach(() => {
	getSession.mockReset().mockResolvedValue(null);
	handler.mockClear();
});

describe("session lookups", () => {
	it("skips them on public routes and on Better Auth's own routes", async () => {
		for (const path of ["/api/schools", "/api/programs", "/api/about"]) {
			expect((await app.request(path)).status, path).toBe(200);
		}
		const visit = await app.request(
			"/api/track/pageview",
			post({ type: "visit" }),
		);
		expect(visit.status).toBe(201);
		await app.request("/api/auth/get-session");
		expect(handler).toHaveBeenCalledTimes(1);
		expect(getSession).not.toHaveBeenCalled();
	});

	it("still looks up who registered for open days", async () => {
		expect((await app.request("/api/openhouses")).status).toBe(200);
		expect(getSession).toHaveBeenCalledTimes(1);
	});
});

describe("protected routes", () => {
	it("refuses visitors who are not logged in", async () => {
		for (const [path, init] of [
			["/api/favorites/me", undefined],
			["/api/admin/schools", undefined],
			["/api/admin/users", undefined],
			["/api/openhouses/x/register", post({})],
			["/api/ai/quiz/start", post({})],
		] as const) {
			expect((await app.request(path, init)).status, path).toBe(401);
		}
	});

	it("refuses students on admin routes", async () => {
		getSession.mockResolvedValue({
			user: { id: "u1", role: "student" },
			session: {},
		});
		for (const path of [
			"/api/admin/schools",
			"/api/admin/statistics/activity",
		]) {
			expect((await app.request(path)).status, path).toBe(403);
		}
	});
});
