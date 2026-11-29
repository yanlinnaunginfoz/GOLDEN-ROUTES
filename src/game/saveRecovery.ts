/** Tries save sources in priority order, skipping malformed JSON or rejected candidates. */
export function recoverSaveCandidate<T>(sources: Array<string | null | undefined>, accept: (value: unknown) => value is T): T | null {
  for (const raw of sources) { if (typeof raw !== "string" || !raw.length) continue; try { const parsed: unknown = JSON.parse(raw); if (accept(parsed)) return parsed; } catch { /* try next source */ } }
  return null;
}
