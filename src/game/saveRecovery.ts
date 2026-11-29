/** Tries save sources in priority order, skipping malformed, oversized JSON or rejected candidates. */
const MAX_SAVE_SOURCE_CHARS = 1_000_000;

export function recoverSaveCandidate<T>(sources: Array<string | null | undefined>, accept: (value: unknown) => value is T): T | null {
  for (const raw of sources) {
    if (typeof raw !== "string" || !raw.length || raw.length > MAX_SAVE_SOURCE_CHARS) continue;
    try {
      const parsed: unknown = JSON.parse(raw);
      if (accept(parsed)) return parsed;
    } catch { /* try next source */ }
  }
  return null;
}
