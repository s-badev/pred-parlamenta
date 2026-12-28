import type { Difficulty, MatchResult } from "@/game";
import type { ArenaId, Politician } from "@/types/character";

/*
 * „Кула на мандата“: шест поредни мача. Чиста логика, без React и без часовник,
 * за да се тества цяла.
 */

/** Финалният бос се тегли измежду тежките категории, за да не е всеки път един и същ. */
export const BOSS_IDS: readonly string[] = ["batse", "fenomena", "pilota"];
const RETRY_PENALTY = 1500;

const PLAN: readonly { difficulty: Difficulty; arenaId: ArenaId }[] = [
  { difficulty: "obshtinski", arenaId: "pavetata" },
  { difficulty: "obshtinski", arenaId: "pavetata" },
  { difficulty: "deputatski", arenaId: "studio" },
  { difficulty: "deputatski", arenaId: "studio" },
  { difficulty: "koalicionen", arenaId: "plenarna" },
  { difficulty: "koalicionen", arenaId: "plenarna" },
];

export const LADDER_STEPS = PLAN.length;

export interface Step {
  rivalId: string;
  difficulty: Difficulty;
  arenaId: ArenaId;
  boss: boolean;
}

/** Петима различни противници и бос накрая. Играчът никога не се пада срещу себе си. */
export function buildLadder(
  playerId: string,
  pool: readonly string[],
  random: () => number,
): Step[] {
  const rivals = pool.filter((id) => id !== playerId);
  const take = (from: string[]) => from.splice(Math.floor(random() * from.length), 1)[0]!;
  const bosses = rivals.filter((id) => BOSS_IDS.includes(id));
  const boss = take(bosses.length > 0 ? bosses : [...rivals]);
  const rest = rivals.filter((id) => id !== boss);
  return PLAN.map((step, index) => {
    const last = index === PLAN.length - 1;
    return { ...step, rivalId: last ? boss : take(rest), boss: last };
  });
}

/** Босът удря по-силно и понася повече от обикновен противник. */
export function asBoss(rival: Politician): Politician {
  const { fighter } = rival;
  if (!fighter) return rival;
  const { speed, power, defense } = fighter.stats;
  return {
    ...rival,
    fighter: { ...fighter, stats: { speed, power: power * 1.08, defense: defense * 1.12 } },
  };
}

export interface Run {
  id: string;
  playerId: string;
  steps: readonly Step[];
  /** Спечелените мачове, по един на изкачено стъпало. */
  cleared: readonly MatchResult[];
  /** Времето на загубените опити също тежи в общото. */
  lostMs: number;
  retries: number;
}

export const startRun = (id: string, playerId: string, steps: readonly Step[]): Run => ({
  id,
  playerId,
  steps,
  cleared: [],
  lostMs: 0,
  retries: 0,
});

export function recordMatch(run: Run, result: MatchResult): Run {
  if (isComplete(run)) return run;
  return result.winner === 0
    ? { ...run, cleared: [...run.cleared, result] }
    : { ...run, lostMs: run.lostMs + result.durationMs, retries: run.retries + 1 };
}

export const isComplete = (run: Run): boolean => run.cleared.length >= run.steps.length;

export const totalMs = (run: Run): number =>
  run.cleared.reduce((sum, { durationMs }) => sum + durationMs, run.lostMs);

/** Точки за един спечелен мач: по-високо стъпало, по-здрав и по-бърз дават повече. */
export function matchPoints(step: number, { ratingLeft, bestCombo, durationMs }: MatchResult) {
  const speed = Math.max(0, 1200 - Math.round(durationMs / 100));
  return (step + 1) * 1000 + ratingLeft * 20 + bestCombo * 100 + speed;
}

export function runScore(run: Run): number {
  const points = run.cleared.reduce((sum, result, step) => sum + matchPoints(step, result), 0);
  return Math.max(0, points - run.retries * RETRY_PENALTY);
}

/** Числата за цялата кула, в границите на таблицата match_results. */
export function runStats(run: Run) {
  const wins = run.cleared.length || 1;
  const rating = run.cleared.reduce((sum, { ratingLeft }) => sum + ratingLeft, 0) / wins;
  return {
    durationMs: totalMs(run),
    ratingLeft: Math.min(100, Math.max(1, Math.round(rating))),
    bestCombo: Math.min(99, Math.max(0, ...run.cleared.map(({ bestCombo }) => bestCombo))),
    score: runScore(run),
  };
}

export function clock(ms: number): string {
  const total = Math.max(1, Math.round(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}
