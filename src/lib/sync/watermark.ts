const OVERLAP_MS = 15_000;

/** Oldest `updatedAt` in the feed, minus the 15s lag, or now minus 15s when empty. */
export function watermarkFrom(updatedAts: Date[], now = new Date()): string {
  if (updatedAts.length === 0) {
    return new Date(now.getTime() - OVERLAP_MS).toISOString();
  }
  const oldest = updatedAts.reduce(
    (lowest, date) => Math.min(lowest, date.getTime()),
    Number.POSITIVE_INFINITY,
  );
  return new Date(oldest - OVERLAP_MS).toISOString();
}
