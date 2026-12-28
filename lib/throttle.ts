// Member 1: blocks password guessing. 5 wrong tries lock that email for 15 minutes.
// Kept in memory, so it resets when the server restarts.
const MAX = 5;
const LOCK_MS = 15 * 60_000;
const store = globalThis as unknown as { loginFails?: Map<string, { count: number; until: number }> };
const fails = (store.loginFails ??= new Map());

export function minutesLocked(email: string) {
  const entry = fails.get(email);
  if (!entry) return 0;
  if (entry.until < Date.now()) {
    fails.delete(email);
    return 0;
  }
  return entry.count >= MAX ? Math.ceil((entry.until - Date.now()) / 60_000) : 0;
}

/** Records a wrong password and returns how many tries are left. */
export function recordFail(email: string) {
  const count = (fails.get(email)?.count ?? 0) + 1;
  fails.set(email, { count, until: Date.now() + LOCK_MS });
  return Math.max(MAX - count, 0);
}

export const clearFails = (email: string) => fails.delete(email);
