import { CHESS_ACCOUNT_PEAKS } from "./peaks.data";
import type { ChessAccountId, ChessAccountPeaks, ChessTimeControl, TimeControlPeak } from "./types";

export const CHESS_PEAKS_KV_KEY = "chess-peaks";

const ACCOUNT_IDS: ChessAccountId[] = ["chesscom-aknaim", "chesscom-ablind", "lichess-aknaim"];
const TIME_CONTROLS: ChessTimeControl[] = ["bullet", "blitz", "rapid"];

export type IncomingPeak = {
  rating: number;
  gameUrl?: string;
};

function clonePeaks(peaks: ChessAccountPeaks): ChessAccountPeaks {
  return structuredClone(peaks);
}

/** Keep the stored cell unless the incoming rating is strictly higher. */
export function raisePeak(
  current: TimeControlPeak | undefined,
  incoming: IncomingPeak,
  identity: { accountId: ChessAccountId; sourceLabel: string }
): TimeControlPeak {
  if (!current) {
    return {
      rating: incoming.rating,
      accountId: identity.accountId,
      sourceLabel: identity.sourceLabel,
      percentile: null,
      gameUrl: incoming.gameUrl,
    };
  }
  if (incoming.rating > current.rating) {
    return {
      ...current,
      rating: incoming.rating,
      gameUrl: incoming.gameUrl ?? current.gameUrl,
    };
  }
  return current;
}

function parsePeak(value: unknown, accountId: ChessAccountId): TimeControlPeak | undefined {
  if (!value || typeof value !== "object") return undefined;
  const record = value as Record<string, unknown>;
  if (typeof record.rating !== "number" || !Number.isFinite(record.rating)) return undefined;
  const percentile =
    typeof record.percentile === "number" && Number.isFinite(record.percentile)
      ? record.percentile
      : null;
  const gameUrl =
    typeof record.gameUrl === "string" && record.gameUrl.startsWith("https://")
      ? record.gameUrl
      : undefined;
  const sourceLabel = typeof record.sourceLabel === "string" ? record.sourceLabel : accountId;
  return {
    rating: record.rating,
    accountId,
    sourceLabel,
    percentile,
    gameUrl,
  };
}

function preferPeak(
  fallback: TimeControlPeak | undefined,
  stored: TimeControlPeak | undefined
): TimeControlPeak | undefined {
  if (!fallback) return stored;
  if (!stored || stored.rating <= fallback.rating) return fallback;
  return {
    ...fallback,
    rating: stored.rating,
    gameUrl: stored.gameUrl ?? fallback.gameUrl,
    percentile: stored.percentile ?? fallback.percentile,
  };
}

/**
 * KV may hold `{ updatedAt, peaks }` or a raw peaks object.
 * Each cell keeps the higher of the stored rating and the repo snapshot.
 */
export function normalizePeaks(raw: unknown): ChessAccountPeaks | null {
  if (!raw || typeof raw !== "object") return null;
  const record = raw as Record<string, unknown>;
  const source = record.peaks && typeof record.peaks === "object" ? record.peaks : raw;
  if (!source || typeof source !== "object") return null;

  const stored = source as Record<string, unknown>;
  const merged = clonePeaks(CHESS_ACCOUNT_PEAKS);
  let recognized = false;

  for (const accountId of ACCOUNT_IDS) {
    const account = stored[accountId];
    if (!account || typeof account !== "object") continue;
    recognized = true;
    const cells = account as Record<string, unknown>;
    for (const timeControl of TIME_CONTROLS) {
      const parsed = parsePeak(cells[timeControl], accountId);
      const chosen = preferPeak(merged[accountId][timeControl], parsed);
      if (chosen) merged[accountId][timeControl] = chosen;
    }
  }

  return recognized ? merged : null;
}

export function cloneAccountPeaks(peaks: ChessAccountPeaks): ChessAccountPeaks {
  return clonePeaks(peaks);
}
