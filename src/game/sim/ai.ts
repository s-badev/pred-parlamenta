import type { FighterState } from "@/types/character";

import { STEP_MS } from "../core/loop";
import type { Rng } from "../core/rng";
import { idleControls, type Controls, type Side } from "../core/types";
import { isSpamming, MAX_METER } from "./combat";
import type { Match } from "./match";

export const DIFFICULTIES = ["obshtinski", "deputatski", "koalicionen"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export interface AiLevel {
  /** С колко закъснение вижда какво правиш. */
  reactionMs: number;
  /** Шанс да блокира удар, който е видял. */
  block: number;
  /** Шанс да удари, когато е в обхват. */
  attack: number;
  jump: number;
  /** Шанс да пусне специалния удар, щом може. */
  special: number;
  /** Колко мисли между две решения. */
  thinkMs: number;
}

export const AI_LEVELS: Record<Difficulty, AiLevel> = {
  obshtinski: {
    reactionMs: 420,
    block: 0.18,
    attack: 0.38,
    jump: 0.05,
    special: 0.2,
    thinkMs: 340,
  },
  deputatski: { reactionMs: 280, block: 0.45, attack: 0.6, jump: 0.09, special: 0.5, thinkMs: 220 },
  koalicionen: {
    reactionMs: 180,
    block: 0.7,
    attack: 0.78,
    jump: 0.1,
    special: 0.85,
    thinkMs: 140,
  },
};

const KICK_RANGE = 168;
const PUNCH_RANGE = 140;

interface Seen {
  state: FighterState;
  x: number;
  y: number;
  attacks: number;
}

/** Прости правила върху закъсняла картина на противника. Не чете бутоните на играча. */
export function createAi(level: AiLevel, side: Side, rng: Rng) {
  const memory: Seen[] = [];
  const delay = Math.max(1, Math.round(level.reactionMs / STEP_MS));
  let plan: Controls = idleControls();
  let planMs = 0;
  let judged = 0;
  let punished = 0;

  const commit = (controls: Partial<Controls>, ms: number) => {
    plan = { ...idleControls(), ...controls };
    planMs = ms;
  };

  return (match: Match): Controls => {
    const me = match.bodies[side];
    const foe = match.bodies[side === 0 ? 1 : 0];
    memory.push({ state: foe.state, x: foe.x, y: foe.y, attacks: foe.attacks });
    if (memory.length > delay) memory.shift();
    const seen = memory[0] as Seen;

    if (match.phase !== "fight") {
      planMs = 0;
      return idleControls();
    }

    const toFoe = seen.x >= me.x ? "right" : "left";
    const away = toFoe === "right" ? "left" : "right";
    const distance = Math.abs(foe.x - me.x);
    const spam = isSpamming(foe.recent);
    const guard = Math.min(0.92, level.block + (spam ? 0.3 : 0));

    // Реакция: веднъж на видяна атака решава дали да блокира.
    const threat = seen.state === "punch" || seen.state === "kick" || seen.state === "special";
    if (threat && judged !== seen.attacks && distance < KICK_RANGE + 50) {
      judged = seen.attacks;
      if (rng() < guard) commit({ block: true }, 220 + rng() * 160);
      else if (spam && rng() < 0.5) commit({ jump: true, [toFoe]: true }, 60);
    }
    // Наказва блокиран удар, докато другият още се възстановява.
    if (me.state === "block" && foe.landed && punished !== foe.attacks && distance < KICK_RANGE) {
      punished = foe.attacks;
      if (rng() < level.attack) {
        commit({}, 180);
        const ready = me.meter >= MAX_METER && specialFit(me, distance) === 1;
        return { ...idleControls(), ...(ready ? { special: true } : { kick: true }) };
      }
    }
    const shot = match.projectiles.find(
      ({ owner, x, vx, ms }) =>
        owner !== side &&
        ms > level.reactionMs &&
        Math.sign(me.x - x) === Math.sign(vx) &&
        Math.abs(me.x - x) < 210,
    );
    if (shot && !plan.block && !plan.jump && me.y === 0 && rng() < guard * 0.25) {
      commit(shot.kind === "shockwave" ? { jump: true } : { block: true }, 320);
    }

    // Предвидим противник: пази, преди да е видял следващия удар.
    if (spam && !plan.block && distance < KICK_RANGE + 30 && rng() < level.block * 0.08) {
      commit({ block: true }, 420);
    }

    planMs -= STEP_MS;
    if (planMs > 0) return plan;

    const pause = level.thinkMs * (0.7 + rng() * 0.6);
    const roll = rng();
    if (me.meter >= MAX_METER && me.y === 0 && roll < level.special * specialFit(me, distance)) {
      commit({ special: true }, pause);
    } else if (distance > KICK_RANGE) {
      if (rng() < level.jump && distance < 330) commit({ jump: true, [toFoe]: true }, 120);
      else if (rng() < 0.12) commit({}, pause);
      else commit({ [toFoe]: true }, pause);
    } else if (seen.state === "block" && rng() < 0.35) {
      // Срещу вечен блок отстъпва и чака отваряне.
      commit({ [away]: true }, pause);
    } else if (rng() < level.attack) {
      // Срещу клек обикновеният удар минава отгоре, затова рита.
      const punch = seen.state !== "crouch" && distance < PUNCH_RANGE && rng() < 0.6;
      const down = rng() < 0.22;
      commit({ ...(punch ? { punch: true } : { kick: true }), down }, 60 + pause * 0.4);
    } else if (rng() < 0.4) {
      commit({ [away]: true }, pause);
    } else {
      commit({}, pause);
    }
    // Бутоните за удар се пускат между решенията, за да може да удари пак.
    const now = plan;
    if (now.punch || now.kick || now.special || now.jump) {
      plan = { ...now, punch: false, kick: false, special: false, jump: false, down: false };
    }
    return now;
  };
}

function specialFit(me: Match["bodies"][number], distance: number): number {
  switch (me.spec.special.kind) {
    case "projectile":
    case "shockwave":
      return distance > 150 ? 1 : 0.4;
    case "rush":
      return distance > 120 && distance < 380 ? 1 : 0.2;
    case "uppercut":
      return distance < 170 ? 1 : 0;
    case "counter":
      return distance < 190 ? 0.45 : 0;
  }
}
