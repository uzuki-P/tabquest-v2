/**
 * Parses a transfer claim's `bill_player_ids_json` snapshot. Malformed or
 * non-string entries are dropped so a bad row can never crash summaries.
 */
export function parseClaimBillPlayerIds(json: string): string[] {
  try {
    const parsed: unknown = JSON.parse(json)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((id): id is string => typeof id === "string")
  } catch {
    return []
  }
}

/**
 * A pending claim is settled when every bill split it covered is already
 * paid (for example, marked paid from bill detail instead of Collect All).
 * Splits missing from `statusByBillPlayerId` (bill edited, archived, or not
 * loaded) count as unknown, so the claim stays visible for the admin.
 */
export function isClaimSettled(
  billPlayerIds: readonly string[],
  statusByBillPlayerId: ReadonlyMap<string, string | null>
): boolean {
  if (billPlayerIds.length === 0) return false
  return billPlayerIds.every((id) => statusByBillPlayerId.get(id) === "paid")
}
