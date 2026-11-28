/**
 * Customer data from the earlier version of this site (its storage key is kept as it was), kept in the visitor's own browser under
 * the same origin. It is read only, never rewritten or deleted, so nothing a customer saved is lost.
 */
export const LEGACY_KEY = "imd-edge:predictions:v1";

export type LegacyPrediction = { match: string; pick: string; tx: string; jobId?: string };

export function readLegacy(store: Pick<Storage, "getItem"> = localStorage): LegacyPrediction[] {
  try {
    const v = JSON.parse(store.getItem(LEGACY_KEY) ?? "[]");
    if (!Array.isArray(v)) return [];
    return v
      .filter((x) => x && typeof x === "object" && typeof x.tx === "string" && /^0x[0-9a-fA-F]{64}$/.test(x.tx))
      .map((x) => ({ match: String(x.match ?? "Match"), pick: String(x.pick ?? ""), tx: x.tx, jobId: x.jobId ? String(x.jobId) : undefined }));
  } catch {
    return [];
  }
}
