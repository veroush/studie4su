import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Cache = typeof import("./session-cache");
let cache: Cache;

const answer = (data: unknown, error: unknown = null) =>
	vi.fn(async () => ({ data, error }));

beforeEach(async () => {
	vi.useFakeTimers();
	vi.resetModules(); // a fresh, empty cache for every test
	cache = await import("./session-cache");
});
afterEach(() => vi.useRealTimers());

describe("session cache", () => {
	it("asks the server once and then remembers the answer, also when logged out", async () => {
		const load = answer(null);
		expect(await cache.readSession(load)).toBeNull();
		expect(await cache.readSession(load)).toBeNull();
		expect(load).toHaveBeenCalledTimes(1);
	});

	it("shares one request between simultaneous calls", async () => {
		const load = answer("ann");
		expect(
			await Promise.all([cache.readSession(load), cache.readSession(load)]),
		).toEqual(["ann", "ann"]);
		expect(load).toHaveBeenCalledTimes(1);
	});

	it("asks again after five minutes", async () => {
		const load = answer("ann");
		await cache.readSession(load);
		vi.advanceTimersByTime(5 * 60_000);
		await cache.readSession(load);
		expect(load).toHaveBeenCalledTimes(2);
	});

	it("asks again after login or logout, and tells listeners", async () => {
		const listener = vi.fn();
		const stop = cache.onSessionCleared(listener);
		await cache.readSession(answer(null));
		cache.clearSession();
		expect(await cache.readSession(answer("ann"))).toBe("ann");
		stop();
		cache.clearSession();
		expect(listener).toHaveBeenCalledTimes(1);
	});

	it("never uses an answer that was requested before the login", async () => {
		let finishOld = (_: { data: unknown; error: unknown }) => {};
		const load = vi
			.fn()
			.mockImplementationOnce(
				() => new Promise((resolve) => (finishOld = resolve)),
			)
			.mockResolvedValue({ data: "ann", error: null });
		const early = cache.readSession(load);
		cache.clearSession();
		finishOld({ data: null, error: null });
		expect(await early).toBe("ann");
		expect(await cache.readSession(load)).toBe("ann");
		expect(load).toHaveBeenCalledTimes(2);
	});

	it("does not remember a failed request", async () => {
		expect(await cache.readSession(answer(null, { status: 500 }))).toBeNull();
		await expect(
			cache.readSession(() => Promise.reject(new Error("offline"))),
		).rejects.toThrow("offline");
		expect(await cache.readSession(answer("ann"))).toBe("ann");
	});

	it("starts with the session from the page, but not after a login", async () => {
		cache.seedSession("ann");
		const load = answer("bob");
		expect(await cache.readSession(load)).toBe("ann");
		cache.clearSession();
		cache.seedSession("ann");
		expect(await cache.readSession(load)).toBe("bob");
	});
});
