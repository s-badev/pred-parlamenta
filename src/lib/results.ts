import type { Difficulty } from "@/game";
import type { ArenaId } from "@/types/character";

import { getDeviceId } from "./device";
import { fetchResults, sendResult } from "./results.functions";
import { readItem, writeItem } from "./storage";

export type ResultMode = "quick" | "ladder";

export interface ResultEntry {
  matchId: string;
  mode: ResultMode;
  heroId: string;
  opponentId: string;
  arenaId: ArenaId;
  difficulty: Difficulty;
  durationMs: number;
  ratingLeft: number;
  bestCombo: number;
  score: number;
}

export interface BoardQuery {
  mode: ResultMode;
  difficulty: Difficulty;
}

export type BoardRow = Pick<
  ResultEntry,
  "matchId" | "heroId" | "opponentId" | "durationMs" | "score"
> & { mine: boolean };

export interface ResultBoard {
  rows: BoardRow[];
  /** false: класацията е само от това устройство. */
  shared: boolean;
}

const KEY = "parlament_results";
const KEEP = 60;

function readLocal(): ResultEntry[] {
  try {
    const parsed: unknown = JSON.parse(readItem(KEY) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is ResultEntry => {
      const entry = item as Partial<ResultEntry> | null;
      return (
        typeof entry?.matchId === "string" &&
        typeof entry.heroId === "string" &&
        typeof entry.opponentId === "string" &&
        typeof entry.durationMs === "number" &&
        typeof entry.score === "number"
      );
    });
  } catch {
    return [];
  }
}

/** Пази на устройството и праща към общата класация, ако има база. */
export async function saveResult(entry: ResultEntry): Promise<void> {
  const others = readLocal().filter(({ matchId }) => matchId !== entry.matchId);
  writeItem(KEY, JSON.stringify([entry, ...others].slice(0, KEEP)));
  try {
    await sendResult({ data: { entry, deviceId: getDeviceId() } });
  } catch (error) {
    // Резултатът вече е на устройството; играта не спира заради базата.
    console.warn("Резултатът не стигна до класацията:", error);
  }
}

export async function getResults(query: BoardQuery): Promise<ResultBoard> {
  const shared = await fetchResults({ data: { ...query, deviceId: getDeviceId() } });
  if (shared) return { rows: shared, shared: true };
  const rows = readLocal()
    .filter(({ mode, difficulty }) => mode === query.mode && difficulty === query.difficulty)
    .sort((a, b) => a.durationMs - b.durationMs)
    .slice(0, 10)
    .map(({ matchId, heroId, opponentId, durationMs, score }) => ({
      matchId,
      heroId,
      opponentId,
      durationMs,
      score,
      mine: true,
    }));
  return { rows, shared: false };
}
