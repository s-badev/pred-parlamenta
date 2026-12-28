import { createRng } from "@/game/core/rng";
import {
  asBoss,
  BOSS_IDS,
  buildLadder,
  clock,
  isComplete,
  LADDER_STEPS,
  recordMatch,
  runScore,
  runStats,
  startRun,
  totalMs,
} from "@/lib/ladder";
import { getPolitician, politicians } from "@/data/politicians";

const pool = politicians.filter(({ fighter }) => fighter).map(({ id }) => id);
const win = { winner: 0, durationMs: 30_000, ratingLeft: 80, bestCombo: 3 } as const;
const loss = { winner: 1, durationMs: 20_000, ratingLeft: 40, bestCombo: 2 } as const;

describe("Кула на мандата", () => {
  it("шест различни противници, босът е накрая и играчът не е сред тях", () => {
    for (let seed = 1; seed <= 200; seed++) {
      const player = pool[seed % pool.length]!;
      const steps = buildLadder(player, pool, createRng(seed));
      const rivals = steps.map(({ rivalId }) => rivalId);
      expect(steps).toHaveLength(LADDER_STEPS);
      expect(new Set(rivals).size).toBe(LADDER_STEPS);
      expect(rivals).not.toContain(player);
      expect(steps.map(({ boss }) => boss)).toEqual([false, false, false, false, false, true]);
      expect(BOSS_IDS).toContain(rivals.at(-1));
    }
  });

  it("трудността само расте, а финалът е в пленарната зала", () => {
    const steps = buildLadder("grazhdanina", pool, createRng(7));
    const order = ["obshtinski", "deputatski", "koalicionen"];
    const levels = steps.map(({ difficulty }) => order.indexOf(difficulty));
    expect(levels).toEqual([...levels].sort((a, b) => a - b));
    expect(steps.at(-1)?.arenaId).toBe("plenarna");
  });

  it("загубата оставя стъпалото, трупа време и отнема точки", () => {
    const fresh = startRun("x", "grazhdanina", buildLadder("grazhdanina", pool, createRng(1)));
    const beaten = recordMatch(recordMatch(fresh, win), loss);
    expect(beaten.cleared).toHaveLength(1);
    expect(beaten.retries).toBe(1);
    expect(totalMs(beaten)).toBe(50_000);
    expect(runScore(beaten)).toBe(runScore(recordMatch(fresh, win)) - 1500);
  });

  it("след шест победи кулата е изкачена и повече не приема мачове", () => {
    let run = startRun("x", "grazhdanina", buildLadder("grazhdanina", pool, createRng(1)));
    for (let i = 0; i < LADDER_STEPS; i++) run = recordMatch(run, win);
    expect(isComplete(run)).toBe(true);
    expect(recordMatch(run, loss)).toBe(run);
    expect(runStats(run)).toMatchObject({ durationMs: 180_000, ratingLeft: 80, bestCombo: 3 });
    expect(clock(totalMs(run))).toBe("3:00");
  });

  it("босът е по-силен, а обикновеният герой не се променя", () => {
    const batse = getPolitician("batse")!;
    const boss = asBoss(batse);
    expect(boss.fighter!.stats.defense).toBeGreaterThan(batse.fighter!.stats.defense);
    expect(batse.fighter!.stats.power).toBe(1.04);
  });
});
