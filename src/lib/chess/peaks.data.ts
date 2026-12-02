import type { ChessAccountPeaks } from "./types";

/**
 * Sticky peak ratings baked into the Worker. A nightly cron may store a higher
 * rating in KV; the page prefers that and falls back to this file.
 */
export const CHESS_ACCOUNT_PEAKS: ChessAccountPeaks = {
  "chesscom-aknaim": {
    bullet: {
      rating: 2213,
      accountId: "chesscom-aknaim",
      sourceLabel: "Chess.com · Aknaim",
      percentile: 99.8,
      gameUrl: "https://www.chess.com/game/live/101656520",
    },
    blitz: {
      rating: 2219,
      accountId: "chesscom-aknaim",
      sourceLabel: "Chess.com · Aknaim",
      percentile: 99.8,
      gameUrl: "https://www.chess.com/game/live/147294832772",
    },
    rapid: {
      rating: 2179,
      accountId: "chesscom-aknaim",
      sourceLabel: "Chess.com · Aknaim",
      percentile: 99.9,
      gameUrl: "https://www.chess.com/game/live/186695102430",
    },
  },
  "chesscom-ablind": {
    bullet: {
      rating: 2294,
      accountId: "chesscom-ablind",
      sourceLabel: "Chess.com · ABlindChessPlayer",
      percentile: 99.8,
      gameUrl: "https://www.chess.com/game/live/5616715744",
    },
    blitz: {
      rating: 2203,
      accountId: "chesscom-ablind",
      sourceLabel: "Chess.com · ABlindChessPlayer",
      percentile: 99.8,
      gameUrl: "https://www.chess.com/game/live/51500358803",
    },
    rapid: {
      rating: 2202,
      accountId: "chesscom-ablind",
      sourceLabel: "Chess.com · ABlindChessPlayer",
      percentile: 99.9,
      gameUrl: "https://www.chess.com/game/live/166811091856",
    },
  },
  "lichess-aknaim": {
    bullet: {
      rating: 2204,
      accountId: "lichess-aknaim",
      sourceLabel: "Lichess · Aknaim",
      percentile: 92.1,
      gameUrl: "https://lichess.org/eio9Hf4B",
    },
    blitz: {
      rating: 2280,
      accountId: "lichess-aknaim",
      sourceLabel: "Lichess · Aknaim",
      percentile: 94.6,
      gameUrl: "https://lichess.org/5skeYFt1",
    },
    rapid: {
      rating: 2200,
      accountId: "lichess-aknaim",
      sourceLabel: "Lichess · Aknaim",
      percentile: null,
      gameUrl: "https://lichess.org/yEhJdMq9",
    },
  },
};
