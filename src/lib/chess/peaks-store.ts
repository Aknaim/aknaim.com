import { CHESS_ACCOUNT_PEAKS } from "./peaks.data";
import { CHESS_PEAKS_KV_KEY, normalizePeaks } from "./peaks-merge";
import type { ChessAccountPeaks } from "./types";

/** KV peaks when the Worker has them, otherwise the snapshot committed in the repo. */
export async function readChessAccountPeaks(): Promise<ChessAccountPeaks> {
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const { env } = await getCloudflareContext({ async: true });
    const kv = env.INTEREST_SETTINGS;
    if (!kv) return CHESS_ACCOUNT_PEAKS;
    return normalizePeaks(await kv.get(CHESS_PEAKS_KV_KEY, "json")) ?? CHESS_ACCOUNT_PEAKS;
  } catch {
    return CHESS_ACCOUNT_PEAKS;
  }
}
