import { pavetata } from "@/data/arenas";
import { fighters } from "@/data/fighters";
import { createRng } from "@/game/core/rng";
import { idleControls, type Controls, type GameEvent } from "@/game/core/types";
import { AI_LEVELS, createAi, type Difficulty } from "@/game/sim/ai";
import { createMatch, stepMatch, type Match } from "@/game/sim/match";
import type { FighterSpec } from "@/types/character";

const spec = (id: string) => fighters[id] as FighterSpec;
type Brain = (match: Match) => Controls;

function play(a: string, b: string, seed: number, p1: Brain, level: Difficulty) {
  const rng = createRng(seed);
  const match = createMatch(pavetata, [spec(a), spec(b)], rng);
  const p2 = createAi(AI_LEVELS[level], 1, rng);
  const events: GameEvent[] = [];
  for (let i = 0; i < 60 * 260 && match.phase !== "over"; i++) {
    events.push(...stepMatch(match, [p1(match), p2(match)]));
  }
  return { match, events };
}
const bot = (level: Difficulty, seed: number): Brain =>
  createAi(AI_LEVELS[level], 0, createRng(seed + 999));
const wins = (a: Difficulty, b: Difficulty, games = 40) =>
  Array.from({ length: games }, (_, seed) =>
    play("pilota", "pilota", seed, bot(a, seed), b),
  ).filter(({ match }) => match.result?.winner === 0).length / games;

describe("AI противник", () => {
  it("всеки мач свършва", () => {
    for (let seed = 0; seed < 12; seed++) {
      const { match } = play(
        "grazhdanina",
        "zhelezniya",
        seed,
        bot("deputatski", seed),
        "deputatski",
      );
      expect(match.phase).toBe("over");
    }
  });
  it("един и същ seed дава един и същ мач", () => {
    const once = () =>
      play("grazhdanina", "kokorcho", 7, bot("deputatski", 7), "koalicionen").match.result;
    expect(once()).toEqual(once());
  });
  it("по-горното ниво бие по-долното", () => {
    expect(wins("deputatski", "obshtinski")).toBeGreaterThan(0.65);
    expect(wins("koalicionen", "deputatski")).toBeGreaterThan(0.6);
  });
  it("приближава, когато е далеч, и наистина напада", () => {
    const still: Brain = () => idleControls();
    for (const level of Object.keys(AI_LEVELS) as Difficulty[]) {
      const { match } = play("grazhdanina", "pilota", 3, still, level);
      expect(match.result?.winner).toBe(1);
    }
  });
  it("спамът на един удар не е печеливша тактика", () => {
    const spammer = (): Brain => {
      let tick = 0;
      return (match) => {
        const [me, foe] = match.bodies;
        const close = Math.abs(foe.x - me.x) < 165;
        const way = foe.x > me.x ? "right" : "left";
        return { ...idleControls(), [way]: !close, kick: close && ++tick % 6 === 0 };
      };
    };
    const rate = (level: Difficulty) =>
      Array.from({ length: 30 }, (_, seed) =>
        play("pilota", "pilota", seed, spammer(), level),
      ).filter(({ match }) => match.result?.winner === 0).length / 30;
    expect(rate("deputatski")).toBeLessThan(0.45);
    expect(rate("koalicionen")).toBeLessThan(0.2);
  });
  it("никой боец не е задължителен: всеки срещу всеки печели между 30% и 70%", () => {
    const ids = Object.keys(fighters);
    const won = new Map(ids.map((id) => [id, 0]));
    for (const a of ids)
      for (const b of ids.filter((id) => id !== a))
        for (let seed = 0; seed < 8; seed++) {
          const { match } = play(a, b, seed, bot("deputatski", seed), "deputatski");
          const winner = match.result?.winner === 0 ? a : b;
          won.set(winner, won.get(winner)! + 1);
        }
    const games = (ids.length - 1) * 2 * 8;
    for (const [id, count] of won) {
      expect(count / games, id).toBeGreaterThan(0.3);
      expect(count / games, id).toBeLessThan(0.7);
    }
  }, 120_000);
  it("блокира и ползва специалния удар", () => {
    const { events } = play("grazhdanina", "pilota", 5, bot("koalicionen", 5), "koalicionen");
    const types = new Set(events.map(({ type }) => type));
    expect(types.has("block")).toBe(true);
    expect(types.has("special")).toBe(true);
  });
});
