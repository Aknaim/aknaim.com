import { CHESS_ACCOUNTS } from "./accounts";
import { CHESS_ACCOUNT_PEAKS } from "./peaks.data";
import {
  CHESS_PEAKS_KV_KEY,
  cloneAccountPeaks,
  normalizePeaks,
  raisePeak,
  type IncomingPeak,
} from "./peaks-merge";
import type { ChessAccountPeaks, ChessTimeControl } from "./types";

const USER_AGENT = "aknaim.com/1.0 (username: aknaim)";

const CHESSCOM_KEYS: Record<ChessTimeControl, string> = {
  bullet: "chess_bullet",
  blitz: "chess_blitz",
  rapid: "chess_rapid",
};

const TIME_CONTROLS: ChessTimeControl[] = ["bullet", "blitz", "rapid"];

async function fetchJson(url: string): Promise<unknown> {
  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
      "User-Agent": USER_AGENT,
    },
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) {
    throw new Error(`${response.status} ${url}`);
  }
  return response.json() as Promise<unknown>;
}

function readRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object") return null;
  return value as Record<string, unknown>;
}

function readChessComBest(stats: unknown, key: string): IncomingPeak | null {
  const block = readRecord(readRecord(stats)?.[key]);
  const best = readRecord(block?.best);
  const rating = best?.rating;
  if (typeof rating !== "number" || !Number.isFinite(rating)) return null;
  const game = best?.game;
  const gameUrl =
    typeof game === "string" && game.startsWith("https://www.chess.com/") ? game : undefined;
  return { rating, gameUrl };
}

function readLichessHighest(payload: unknown): IncomingPeak | null {
  const highest = readRecord(readRecord(readRecord(payload)?.stat)?.highest);
  const rating = highest?.int;
  if (typeof rating !== "number" || !Number.isFinite(rating)) return null;
  const gameId = highest?.gameId;
  const gameUrl =
    typeof gameId === "string" && /^[A-Za-z0-9]{8,12}$/.test(gameId)
      ? `https://lichess.org/${gameId}`
      : undefined;
  return { rating, gameUrl };
}

/**
 * Fetches public peak ratings and raises cells whose new rating is higher.
 * Percentiles stay on the cell they were already attached to.
 * Returns null when every upstream call failed, so the caller can keep the previous record.
 */
export async function refreshChessPeaks(base: ChessAccountPeaks): Promise<ChessAccountPeaks | null> {
  const next = cloneAccountPeaks(base);
  let anySuccess = false;

  for (const account of CHESS_ACCOUNTS) {
    if (account.platform === "chesscom") {
      try {
        const stats = await fetchJson(
          `https://api.chess.com/pub/player/${encodeURIComponent(account.username)}/stats`
        );
        for (const timeControl of TIME_CONTROLS) {
          const best = readChessComBest(stats, CHESSCOM_KEYS[timeControl]);
          if (!best) continue;
          anySuccess = true;
          next[account.id][timeControl] = raisePeak(next[account.id][timeControl], best, {
            accountId: account.id,
            sourceLabel: account.label,
          });
        }
      } catch (error) {
        console.error("chess.com peaks", account.username, error);
      }
      continue;
    }

    for (const timeControl of TIME_CONTROLS) {
      try {
        const payload = await fetchJson(
          `https://lichess.org/api/user/${encodeURIComponent(account.username)}/perf/${timeControl}`
        );
        const highest = readLichessHighest(payload);
        if (!highest) continue;
        anySuccess = true;
        next[account.id][timeControl] = raisePeak(next[account.id][timeControl], highest, {
          accountId: account.id,
          sourceLabel: account.label,
        });
      } catch (error) {
        console.error("lichess peaks", account.username, timeControl, error);
      }
    }
  }

  return anySuccess ? next : null;
}

/** Nightly Worker entry. Writes KV only after at least one upstream call succeeds. */
export async function storeRefreshedChessPeaks(kv: KVNamespace | undefined): Promise<void> {
  if (!kv) {
    throw new Error("chess peaks cron: INTEREST_SETTINGS binding is missing");
  }

  const stored = normalizePeaks(await kv.get(CHESS_PEAKS_KV_KEY, "json"));
  const base = stored ?? CHESS_ACCOUNT_PEAKS;
  const next = await refreshChessPeaks(base);
  if (!next) {
    throw new Error("chess peaks cron: every upstream fetch failed");
  }

  await kv.put(
    CHESS_PEAKS_KV_KEY,
    JSON.stringify({
      updatedAt: new Date().toISOString(),
      peaks: next,
    })
  );
}
