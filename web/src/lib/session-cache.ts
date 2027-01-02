// Remembers who is logged in, so switching pages doesn't wait for the server.
// Browser only, and only for what the page shows: the server still checks the
// session on every protected request.

const TTL_MS = 5 * 60_000;

interface SessionResponse<T> {
	data: T | null;
	error: unknown;
}

let entry: { value: unknown; expiresAt: number } | null = null;
let pending: Promise<unknown> | null = null;
// Goes up on every login, logout or profile change, so an answer to an older request is never kept.
let revision = 0;
const listeners = new Set<() => void>();

function store(value: unknown) {
	entry = { value, expiresAt: Date.now() + TTL_MS };
}

/** The remembered session, or a fresh one from `load`. Simultaneous calls share one request. */
export function readSession<T>(
	load: () => Promise<SessionResponse<T>>,
): Promise<T | null> {
	if (entry && Date.now() < entry.expiresAt)
		return Promise.resolve(entry.value as T | null);
	if (pending) return pending as Promise<T | null>;

	const startedAt = revision;
	const request = load()
		.then(({ data, error }) => {
			if (startedAt !== revision) return readSession(load);
			if (!error) store(data ?? null);
			return data ?? null;
		})
		.finally(() => {
			if (pending === request) pending = null;
		});
	pending = request;
	return request;
}

/** Starts with the session the server already sent along with the page. */
export function seedSession(value: unknown) {
	if (!entry && !pending && revision === 0) store(value);
}

/** Forget the session: after login, logout and profile changes. */
export function clearSession() {
	entry = null;
	pending = null;
	revision++;
	for (const listener of listeners) listener();
}

export function onSessionCleared(listener: () => void) {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}
