import { pavetata } from "@/data/arenas";
import { fighters } from "@/data/fighters";
import { PROPS } from "@/game/render/props";
import { createStepper, STEP_MS } from "@/game/core/loop";
import { createRng } from "@/game/core/rng";
import { idleControls, type Controls, type GameEvent, type Side } from "@/game/core/types";
import { attackPhase, damageOf, isSpamming, overlaps, worldBox } from "@/game/sim/combat";
import { createMatch, ROUND_MS, stepMatch, type Match } from "@/game/sim/match";
import type { Arena, FighterSpec } from "@/types/character";

const spec = (id: string) => fighters[id] as FighterSpec;
const dry: Arena = { ...pavetata, features: [] };

function start(a = "grazhdanina", b = "pilota", arena = dry): Match {
  const match = createMatch(arena, [spec(a), spec(b)], createRng(1));
  run(match, 1700);
  expect(match.phase).toBe("fight");
  return match;
}

/** Върти мача и събира събитията. Бутоните важат през цялото време. */
function run(match: Match, ms: number, p1: Partial<Controls> = {}, p2: Partial<Controls> = {}) {
  const events: GameEvent[] = [];
  for (let t = 0; t < ms; t += STEP_MS) {
    events.push(
      ...stepMatch(match, [
        { ...idleControls(), ...p1 },
        { ...idleControls(), ...p2 },
      ]),
    );
  }
  return events;
}

const near = (match: Match, gap = 110) => {
  match.bodies[0].x = -gap / 2;
  match.bodies[1].x = gap / 2;
};
const ofType = <T extends GameEvent["type"]>(events: GameEvent[], type: T) =>
  events.filter((event): event is Extract<GameEvent, { type: T }> => event.type === type);

describe("фиксирана стъпка", () => {
  it("прави 60 стъпки в секунда на 60, 120 и 144 Hz", () => {
    for (const hz of [60, 120, 144]) {
      let steps = 0;
      const advance = createStepper(() => steps++);
      for (let i = 0; i < hz; i++) advance(1000 / hz);
      expect(Math.abs(steps - 60)).toBeLessThanOrEqual(1);
    }
  });
  it("след дълго замръзване не превърта мача", () => {
    let steps = 0;
    createStepper(() => steps++)(10_000);
    expect(steps).toBe(5);
  });
});

describe("колизии", () => {
  it("припокриване, но не и допиране", () => {
    const box = { x: 0, y: 0, w: 10, h: 10 };
    expect(overlaps(box, { x: 9, y: 9, w: 5, h: 5 })).toBe(true);
    expect(overlaps(box, { x: 10, y: 0, w: 5, h: 5 })).toBe(false);
  });
  it("hitbox-ът се обръща с героя", () => {
    const box = { x: 20, y: 0, w: 50, h: 10 };
    expect(worldBox({ x: 100, y: 0, facing: 1 }, box).x).toBe(120);
    expect(worldBox({ x: 100, y: 0, facing: -1 }, box).x).toBe(30);
  });
  it("ударът важи само в активната си част", () => {
    const { punch } = spec("pilota");
    expect(attackPhase(punch, 0)).toBe("startup");
    expect(attackPhase(punch, punch.startupMs)).toBe("active");
    expect(attackPhase(punch, punch.startupMs + punch.activeMs)).toBe("recovery");
    expect(attackPhase(punch, 9999)).toBe("done");
  });
  it("далечен удар пропуска, близък уцелва точно веднъж", () => {
    const far = start();
    near(far, 260);
    expect(ofType(run(far, 400, { punch: true }), "hit")).toHaveLength(0);
    const close = start();
    near(close);
    expect(ofType(run(close, 400, { punch: true }), "hit")).toHaveLength(1);
  });
  it("бойците не минават един през друг и остават в арената", () => {
    const match = start();
    run(match, 6000, { right: true }, { left: true });
    const [a, b] = match.bodies;
    expect(b.x - a.x).toBeGreaterThanOrEqual(90);
    run(match, 6000, { left: true }, { left: true });
    expect(match.bodies[0].x).toBeGreaterThanOrEqual(dry.bounds.left);
    expect(match.bodies[1].x - match.bodies[0].x).toBeGreaterThanOrEqual(90);
  });
  it("скок минава над другия и героите се обръщат един към друг", () => {
    const match = start();
    near(match, 100);
    match.bodies[0].y = 1;
    match.bodies[0].vy = 760;
    match.bodies[0].vx = 330;
    match.bodies[0].state = "jump";
    run(match, 1200);
    const [a, b] = match.bodies;
    expect(a.x).toBeGreaterThan(b.x);
    expect([a.facing, b.facing]).toEqual([-1, 1]);
  });
});

describe("щета и блок", () => {
  it("ритникът е по-силен от удара", () => {
    const [a, b] = start().bodies;
    expect(damageOf(a, b, "kick", false)).toBeGreaterThan(damageOf(a, b, "punch", false));
  });
  it("блокът спира 80% и няма зашеметяване", () => {
    const open = start();
    near(open);
    run(open, 300, { kick: true });
    const blocked = start();
    near(blocked);
    const events = run(blocked, 300, { kick: true }, { block: true });
    expect(ofType(events, "block")).toHaveLength(1);
    expect(100 - blocked.bodies[1].hp).toBeCloseTo((100 - open.bodies[1].hp) * 0.2, 5);
    expect(blocked.bodies[1].state).toBe("block");
  });
  it("третият еднакъв удар поред е по-слаб", () => {
    expect(isSpamming(["kick", "kick"])).toBe(false);
    expect(isSpamming(["punch", "kick", "kick", "kick"])).toBe(true);
    expect(isSpamming(["kick", "punch", "kick"])).toBe(false);
    const [a, b] = start().bodies;
    const fresh = damageOf(a, b, "kick", false);
    a.recent = ["kick", "kick", "kick"];
    expect(damageOf(a, b, "kick", false)).toBeCloseTo(fresh * 0.6);
  });
  it("точният удар замразява света за 40-60 ms", () => {
    for (const id of Object.keys(fighters)) {
      for (const attack of [spec(id).punch, spec(id).kick, spec(id).special]) {
        expect(attack.hitStopMs).toBeGreaterThanOrEqual(40);
        expect(attack.hitStopMs).toBeLessThanOrEqual(60);
      }
    }
    const match = start();
    near(match);
    while (match.freezeMs <= 0) run(match, 1, { punch: true });
    const x = match.bodies[1].x;
    const time = match.timeLeftMs;
    run(match, 30);
    expect(match.bodies[1].x).toBe(x);
    expect(match.timeLeftMs).toBe(time);
  });
  it("едновременни удари важат и за двамата", () => {
    const match = start("pilota", "pilota");
    near(match);
    const hits = ofType(run(match, 300, { punch: true }, { punch: true }), "hit");
    expect(new Set(hits.map(({ by }) => by))).toEqual(new Set<Side>([0, 1]));
  });
});

describe("комбо", () => {
  it("удар се прелива в ритник само след попадение", () => {
    const match = start();
    near(match);
    const events = [...run(match, 150, { punch: true }), ...run(match, 500, { kick: true })];
    expect(ofType(events, "hit").map(({ combo }) => combo)).toEqual([1, 2]);
    expect(match.bodies[0].bestCombo).toBe(2);
  });
  it("няма безкрайно комбо: четвъртият удар разделя бойците", () => {
    const match = start();
    near(match);
    match.bodies[0].combo = 3;
    match.bodies[0].comboMs = 900;
    run(match, 700, { kick: true });
    expect(match.bodies[0].combo).toBe(0);
    expect(match.bodies[1].x - match.bodies[0].x).toBeGreaterThan(170);
  });
});

describe("скала на скандала и специални удари", () => {
  const charged = (a: string, b: string, gap: number) => {
    const match = start(a, b);
    near(match, gap);
    match.bodies[0].meter = 100;
    return match;
  };

  it("пълни се и на двамата, при блок повече за този, който пази", () => {
    const match = start();
    near(match);
    run(match, 300, { punch: true }, { block: true });
    const [a, b] = match.bodies;
    expect(a.meter).toBeGreaterThan(0);
    expect(b.meter).toBeGreaterThan(a.meter);
  });
  it("под 100% специалният удар не тръгва", () => {
    const match = start();
    match.bodies[0].meter = 99;
    expect(ofType(run(match, 300, { special: true }), "special")).toHaveLength(0);
  });
  it("на 100% тръгва и изпразва скалата", () => {
    const match = charged("grazhdanina", "pilota", 400);
    expect(ofType(run(match, 200, { special: true }), "special")).toHaveLength(1);
    expect(match.bodies[0].meter).toBe(0);
  });
  it("Гражданинът: снарядът стига отдалеч", () => {
    const match = charged("grazhdanina", "pilota", 420);
    const hits = ofType(run(match, 1500, { special: true }), "hit");
    expect(hits).toHaveLength(1);
    expect(match.bodies[1].hp).toBeLessThan(80);
  });
  it("Пилота: ъперкътът излита и уцелва веднъж", () => {
    const match = charged("pilota", "grazhdanina", 110);
    let top = 0;
    const events: GameEvent[] = [];
    for (let i = 0; i < 60; i++) {
      events.push(...run(match, 1, { special: true }));
      top = Math.max(top, match.bodies[0].y);
    }
    expect(top).toBeGreaterThan(60);
    expect(ofType(events, "hit")).toHaveLength(1);
  });
  it("Кокорчо: дефицитът се прескача", () => {
    const hit = charged("kokorcho", "pilota", 420);
    expect(ofType(run(hit, 1500, { special: true }), "hit")).toHaveLength(1);
    const jumped = charged("kokorcho", "pilota", 420);
    const events = run(jumped, 620, { special: true });
    events.push(...run(jumped, 1200, {}, { jump: true }));
    expect(ofType(events, "hit")).toHaveLength(0);
  });
  it("Железния: процедурата връща удара на нападателя", () => {
    const match = charged("zhelezniya", "pilota", 110);
    const events = [...run(match, 150, { special: true }), ...run(match, 500, {}, { kick: true })];
    expect(ofType(events, "counter")).toHaveLength(1);
    expect(match.bodies[0].hp).toBe(100);
    expect(match.bodies[1].hp).toBeLessThan(85);
  });
  it("Железния връща и снаряд", () => {
    const match = charged("grazhdanina", "zhelezniya", 300);
    match.bodies[1].meter = 100;
    const events = [
      ...run(match, 260, { special: true }),
      ...run(match, 1500, {}, { special: true }),
    ];
    expect(ofType(events, "counter")).toHaveLength(1);
    expect(match.bodies[0].hp).toBeLessThan(100);
    expect(match.bodies[1].hp).toBe(100);
  });
});

describe("всички бойци", () => {
  it("всеки снаряд и вълна има собствен реквизит", () => {
    for (const id of Object.keys(fighters)) {
      const { kind, effect } = spec(id).special;
      if (kind === "projectile" || kind === "shockwave") expect(PROPS[effect], id).toBeDefined();
    }
  });
  it("всеки специален удар може да уцели", () => {
    for (const id of Object.keys(fighters)) {
      const counter = spec(id).special.kind === "counter";
      const match = start(id, "pilota");
      near(match, spec(id).special.kind === "uppercut" || counter ? 110 : 320);
      match.bodies[0].meter = 100;
      const events = run(match, counter ? 150 : 1500, { special: true });
      if (counter) events.push(...run(match, 500, {}, { kick: true }));
      expect(match.bodies[1].hp, id).toBeLessThan(100);
      expect(match.bodies[0].hp, id).toBe(100);
    }
  });
});

describe("мокри плочки", () => {
  it("спираш по-бавно върху тях", () => {
    const stopAt = (x: number) => {
      const match = start("grazhdanina", "pilota", pavetata);
      match.bodies[0].x = x;
      match.bodies[1].x = 500;
      run(match, 250, { right: true });
      const from = match.bodies[0].x;
      run(match, 350);
      return match.bodies[0].x - from;
    };
    expect(stopAt(70)).toBeGreaterThan(stopAt(-200) + 15);
  });
});

describe("рундове", () => {
  const knockOut = (match: Match) => {
    near(match);
    match.bodies[1].hp = 1;
    return run(match, 400, { kick: true });
  };

  it("рейтинг 0% сваля противника, скандалът се пренася в следващия рунд", () => {
    const match = start();
    const events = knockOut(match);
    expect(ofType(events, "ko")).toEqual([{ type: "ko", side: 1 }]);
    expect(match.bodies[0].wins).toBe(1);
    const meter = match.bodies[0].meter;
    expect(ofType(run(match, 2600), "round")).toEqual([{ type: "round", round: 2 }]);
    expect(match.bodies.map(({ hp }) => hp)).toEqual([100, 100]);
    expect(match.bodies[0].meter).toBe(meter);
  });
  it("две победи пускат финишъра и дават резултат", () => {
    const match = start();
    knockOut(match);
    run(match, 4200);
    expect(ofType(knockOut(match), "finisher")).toHaveLength(1);
    expect(ofType(run(match, 3000), "over")).toHaveLength(1);
    expect(match.phase).toBe("over");
    expect(match.result).toMatchObject({ winner: 0, ratingLeft: 100 });
    expect(match.result?.durationMs).toBeGreaterThan(0);
  });
  it("когато времето изтече, печели по-високият рейтинг", () => {
    const match = start();
    match.bodies[0].hp = 40;
    match.timeLeftMs = 30;
    expect(ofType(run(match, 100), "roundEnd")).toEqual([{ type: "roundEnd", winner: 1 }]);
    run(match, 4200);
    expect(match.timeLeftMs).toBeLessThanOrEqual(ROUND_MS);
    expect(match.round).toBe(2);
  });
  it("по време на интрото бутоните не правят нищо", () => {
    const match = createMatch(dry, [spec("pilota"), spec("kokorcho")], createRng(1));
    near(match);
    run(match, 1200, { kick: true, right: true });
    expect(match.bodies[1].hp).toBe(100);
  });
});

describe("клек и новите удари", () => {
  const hits = (p1: Partial<Controls>, p2: Partial<Controls> = {}) => {
    const match = start();
    near(match);
    run(match, 100, {}, p2);
    return { match, hit: ofType(run(match, 400, p1, p2), "hit").filter((event) => event.by === 0) };
  };

  it("клекът спира на място и обикновеният удар минава над главата", () => {
    const { match, hit } = hits({ punch: true }, { down: true, left: true });
    expect(match.bodies[1].state).toBe("crouch");
    expect(match.bodies[1].x).toBeCloseTo(56, 0);
    expect(hit).toHaveLength(0);
  });

  it("ритникът стига клекналия", () => {
    expect(hits({ kick: true }, { down: true }).hit).toHaveLength(1);
  });

  it("клек и удар е ъперкът: хваща клекналия и вдига противника", () => {
    const { match, hit } = hits({ down: true, punch: true }, { down: true });
    expect(match.bodies[0].variant).toBe("low");
    expect(hit[0]?.damage).toBeGreaterThan(5.5);
  });

  it("метящият ритник се прескача", () => {
    const match = start();
    near(match);
    run(match, 120, {}, { jump: true });
    const events = run(match, 250, { down: true, kick: true });
    expect(match.bodies[0].variant).toBe("low");
    expect(ofType(events, "hit")).toHaveLength(0);
  });

  it("ритник в скок е отделен удар", () => {
    const match = start();
    run(match, 150, { jump: true });
    run(match, 50, { kick: true });
    expect(match.bodies[0].y).toBeGreaterThan(0);
    expect(match.bodies[0].variant).toBe("air");
  });

  it("обикновените удари редуват две рисунки", () => {
    const match = start();
    const seen: string[] = [];
    for (let i = 0; i < 3; i++) {
      run(match, 20, { punch: true });
      seen.push(match.bodies[0].variant);
      run(match, 600);
    }
    expect(seen).toEqual(["std", "alt", "std"]);
  });
});
