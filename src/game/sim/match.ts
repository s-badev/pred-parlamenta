import type { Arena, FighterSpec } from "@/types/character";

import { STEP_MS } from "../core/loop";
import type { Rng } from "../core/rng";
import {
  idleControls,
  type AttackKind,
  type Body,
  type Controls,
  type GameEvent,
  type MatchResult,
  type Phase,
  type Projectile,
  type Side,
} from "../core/types";
import { addMeter, attackOf, attackPhase, damageOf, hurtbox, overlaps, worldBox } from "./combat";
import { attackKind, createBody, resetForRound, setState, stepFighter } from "./fighter";

export const ROUND_MS = 60_000;
export const WINS_NEEDED = 2;
const INTRO_MS = 1500;
const ROUND_END_MS = 2200;
const FINISHER_MS = 2600;
const BODY_GAP = 112;
/** Над тази разлика във височината единият прелита над другия. */
const BODY_CLEAR = 100;
const MAX_APART = 580;
const COMBO_BREAK = 4;

export interface Match {
  arena: Arena;
  bodies: readonly [Body, Body];
  projectiles: Projectile[];
  phase: Phase;
  phaseMs: number;
  round: number;
  timeLeftMs: number;
  /** Hit-stop: докато е над 0, светът е замръзнал. */
  freezeMs: number;
  /** Чистото време на боя през всички рундове. */
  fightMs: number;
  /** Кой е паднал в този рунд. */
  loser: Side | null;
  result: MatchResult | null;
  nextId: number;
  rng: Rng;
}

export function createMatch(
  arena: Arena,
  specs: readonly [FighterSpec, FighterSpec],
  rng: Rng,
): Match {
  const bodies = [createBody(0, specs[0]), createBody(1, specs[1])] as const;
  bodies.forEach(resetForRound);
  return {
    arena,
    bodies,
    projectiles: [],
    phase: "intro",
    phaseMs: 0,
    round: 1,
    timeLeftMs: ROUND_MS,
    freezeMs: 0,
    fightMs: 0,
    loser: null,
    result: null,
    nextId: 1,
    rng,
  };
}

const other = (side: Side): Side => (side === 0 ? 1 : 0);

function enter(match: Match, phase: Phase) {
  match.phase = phase;
  match.phaseMs = 0;
}

/** Една стъпка от 1/60 s. Връща какво се е случило, за рендера и звука. */
export function stepMatch(match: Match, inputs: readonly [Controls, Controls]): GameEvent[] {
  const events: GameEvent[] = [];
  if (match.phase === "over") return events;

  if (match.freezeMs > 0) {
    match.freezeMs -= STEP_MS;
    // Натиснатото по време на замръзването не се губи.
    for (const side of [0, 1] as const) bufferDuringFreeze(match.bodies[side], inputs[side]);
    return events;
  }

  if (match.phase === "intro" && match.phaseMs === 0) {
    events.push({ type: "round", round: match.round });
  }
  match.phaseMs += STEP_MS;

  const fighting = match.phase === "fight";
  const still = idleControls();
  const [a, b] = match.bodies;
  for (const body of match.bodies) {
    const foe = body === a ? b : a;
    if (body.state === "ko") settle(body, match.arena);
    else if (body.state !== "victory") {
      const signals = stepFighter(
        body,
        fighting ? inputs[body.side] : still,
        foe,
        match.arena,
        STEP_MS,
      );
      for (const signal of signals) {
        if (signal === "jump" || signal === "land") events.push({ type: signal, side: body.side });
        else if (signal === "special") events.push({ type: "special", side: body.side });
        else events.push({ type: "whiff", side: body.side, kind: signal });
      }
    }
  }
  separate(match);

  if (fighting) {
    match.fightMs += STEP_MS;
    match.timeLeftMs = Math.max(0, match.timeLeftMs - STEP_MS);
    // Първо се вижда кой уцелва, после се нанася: едновременните удари важат и за двамата.
    const strikes = match.bodies.flatMap((body) => {
      const kind = attackKind(body.state);
      return kind && meleeConnects(body, match.bodies[other(body.side)])
        ? [{ side: body.side, kind }]
        : [];
    });
    for (const { side, kind } of strikes) strike(match, side, kind, events);
    spawnProjectiles(match);
    stepProjectiles(match, events);
    checkRoundEnd(match, events);
  } else {
    match.projectiles = [];
    advancePhase(match, events);
  }
  return events;
}

function bufferDuringFreeze(body: Body, controls: Controls) {
  for (const kind of ["punch", "kick", "special"] as const) {
    if (controls[kind] && !body.held[kind]) body.buffered = { kind, ms: 130 };
  }
  body.held = { ...controls };
}

function settle(body: Body, arena: Arena) {
  const dt = STEP_MS / 1000;
  body.t += STEP_MS;
  body.y = Math.max(0, body.y + body.vy * dt);
  body.vy = body.y > 0 ? body.vy - 1950 * dt : 0;
  body.vx *= Math.pow(0.02, dt);
  body.x += body.vx * dt;
  body.x = Math.min(arena.bounds.right, Math.max(arena.bounds.left, body.x));
}

/** Телата не минават едно през друго и не излизат извън общ кадър. */
function separate({ bodies: [a, b], arena }: Match) {
  const gap = b.x - a.x;
  const side = gap >= 0 ? 1 : -1;
  const low = Math.min(a.y, b.y);
  const high = Math.max(a.y, b.y);
  const down = a.state === "ko" || b.state === "ko";
  if (!down && Math.abs(gap) < BODY_GAP && high - low < BODY_CLEAR) {
    const push = (BODY_GAP - Math.abs(gap)) / 2;
    a.x -= side * push;
    b.x += side * push;
    const { left, right } = arena.bounds;
    const shift = Math.max(0, left - Math.min(a.x, b.x)) - Math.max(0, Math.max(a.x, b.x) - right);
    a.x += shift;
    b.x += shift;
  }
  if (Math.abs(b.x - a.x) > MAX_APART) {
    const pull = (Math.abs(b.x - a.x) - MAX_APART) / 2;
    a.x += side * pull;
    b.x -= side * pull;
  }
}

function meleeConnects(body: Body, foe: Body): boolean {
  const kind = attackKind(body.state);
  if (!kind || body.landed || foe.state === "ko") return false;
  if (kind === "special") {
    const { kind: how } = body.spec.special;
    // Снарядите се пускат отделно, а контрата чака чужд удар.
    if (how === "projectile" || how === "shockwave" || how === "counter") return false;
  }
  const attack = attackOf(body, kind);
  if (attackPhase(attack, body.t) !== "active") return false;
  return overlaps(worldBox(body, attack.hitbox), hurtbox(foe));
}

export const isCountering = (body: Body): boolean =>
  body.state === "special" &&
  body.spec.special.kind === "counter" &&
  attackPhase(body.spec.special, body.t) === "active";

const isBlocking = (body: Body): boolean => body.state === "block" && body.y === 0;

function strike(match: Match, by: Side, kind: AttackKind, events: GameEvent[]) {
  const attacker = match.bodies[by];
  const target = match.bodies[other(by)];
  attacker.landed = true;
  const x = (attacker.x + target.x) / 2 + attacker.facing * 18;
  const sweep = kind === "kick" && attacker.variant === "low";
  const y = Math.max(attacker.y, target.y) + (sweep ? 24 : kind === "kick" ? 120 : 175);

  if (isCountering(target)) {
    setState(target, "idle");
    events.push({ type: "counter", by: target.side, x, y });
    land(match, target, attacker, "special", false, x, y, events);
    return;
  }
  land(match, attacker, target, kind, isBlocking(target), x, y, events);
}

function land(
  match: Match,
  attacker: Body,
  target: Body,
  kind: AttackKind,
  blocked: boolean,
  x: number,
  y: number,
  events: GameEvent[],
) {
  const attack = attackOf(attacker, kind);
  const damage = damageOf(attacker, target, kind, blocked);
  target.hp = Math.max(0, target.hp - damage);
  match.freezeMs = attack.hitStopMs;
  const away = target.x >= attacker.x ? 1 : -1;

  if (addMeter(attacker, blocked ? attack.meterGain / 2 : attack.meterGain)) {
    events.push({ type: "meterFull", side: attacker.side });
  }
  if (addMeter(target, blocked ? 10 : 4)) events.push({ type: "meterFull", side: target.side });

  if (blocked) {
    target.vx = away * attack.knockback * 0.7;
    attacker.vx = -away * attack.knockback * 0.5;
    events.push({ type: "block", by: attacker.side, kind, x, y });
  } else {
    attacker.combo += 1;
    attacker.comboMs = 900;
    attacker.bestCombo = Math.max(attacker.bestCombo, attacker.combo);
    target.combo = 0;
    const breaks = attacker.combo >= COMBO_BREAK;
    target.vx = away * attack.knockback * (breaks ? 1.9 : 1);
    const uppercut = kind === "punch" && attacker.variant === "low";
    if (kind === "special" || breaks) target.vy = 330;
    else if (uppercut) target.vy = 260;
    target.buffered = null;
    setState(target, "hit");
    target.stunMs = kind === "special" ? 520 : kind === "kick" || uppercut ? 330 : 240;
    events.push({ type: "hit", by: attacker.side, kind, damage, combo: attacker.combo, x, y });
    if (breaks) attacker.combo = 0;
  }
  if (target.hp <= 0) {
    setState(target, "ko");
    target.vx = away * 300;
    target.vy = 380;
    target.y = Math.max(target.y, 1);
  }
}

function spawnProjectiles(match: Match) {
  for (const body of match.bodies) {
    const { special } = body.spec;
    if (body.state !== "special" || body.landed) continue;
    if (special.kind !== "projectile" && special.kind !== "shockwave") continue;
    if (attackPhase(special, body.t) !== "active") continue;
    body.landed = true;
    const wave = special.kind === "shockwave";
    match.projectiles.push({
      id: match.nextId++,
      owner: body.side,
      kind: special.kind,
      effect: special.effect,
      x: body.x + body.facing * 90,
      y: wave ? 0 : 120,
      vx: body.facing * (wave ? 440 : 600),
      w: wave ? 84 : 70,
      h: wave ? 66 : 70,
      ms: 0,
    });
  }
}

function stepProjectiles(match: Match, events: GameEvent[]) {
  match.projectiles = match.projectiles.filter((shot) => {
    shot.ms += STEP_MS;
    shot.x += (shot.vx * STEP_MS) / 1000;
    const target = match.bodies[other(shot.owner)];
    const box = { x: shot.x - shot.w / 2, y: shot.y, w: shot.w, h: shot.h };
    if (target.state !== "ko" && overlaps(box, hurtbox(target))) {
      const owner = match.bodies[shot.owner];
      const y = shot.y + shot.h / 2;
      if (isCountering(target)) {
        // Процедурата връща снаряда на подателя.
        setState(target, "idle");
        events.push({ type: "counter", by: target.side, x: shot.x, y });
        shot.owner = target.side;
        shot.vx = -shot.vx;
        shot.x += Math.sign(shot.vx) * 60;
        return true;
      }
      land(match, owner, target, "special", isBlocking(target), shot.x, y, events);
      return false;
    }
    return Math.abs(shot.x) < 900 && shot.ms < 2500;
  });
}

function checkRoundEnd(match: Match, events: GameEvent[]) {
  const [a, b] = match.bodies;
  const down = match.bodies.filter((body) => body.state === "ko");
  if (down.length === 0 && match.timeLeftMs > 0) return;

  let winner: Side;
  if (down.length === 1) winner = other((down[0] as Body).side);
  else if (a.hp !== b.hp) winner = a.hp > b.hp ? 0 : 1;
  else if (a.meter !== b.meter) winner = a.meter > b.meter ? 0 : 1;
  else winner = match.rng() < 0.5 ? 0 : 1;

  const loser = match.bodies[other(winner)];
  match.loser = loser.side;
  match.bodies[winner].wins += 1;
  for (const { side } of down) events.push({ type: "ko", side });
  events.push({ type: "roundEnd", winner });

  if (match.bodies[winner].wins >= WINS_NEEDED) {
    if (loser.state !== "ko") {
      loser.hp = 0;
      setState(loser, "ko");
      loser.vy = 300;
      loser.y = Math.max(loser.y, 1);
      events.push({ type: "ko", side: loser.side });
    }
    match.result = {
      winner,
      durationMs: Math.round(match.fightMs),
      ratingLeft: Math.max(1, Math.round(match.bodies[winner].hp)),
      bestCombo: match.bodies[winner].bestCombo,
    };
    events.push({ type: "finisher", winner });
    enter(match, "finisher");
  } else {
    enter(match, "roundEnd");
  }
}

function advancePhase(match: Match, events: GameEvent[]) {
  const winner = match.loser === null ? null : match.bodies[other(match.loser)];
  // Победителят празнува, щом стъпи на земята.
  if (winner && winner.y === 0 && winner.state !== "victory" && match.phaseMs > 350) {
    setState(winner, "victory");
    winner.vx = 0;
  }
  if (match.phase === "intro" && match.phaseMs >= INTRO_MS) {
    enter(match, "fight");
    events.push({ type: "fight" });
  } else if (match.phase === "roundEnd" && match.phaseMs >= ROUND_END_MS) {
    match.round += 1;
    match.timeLeftMs = ROUND_MS;
    match.loser = null;
    match.bodies.forEach(resetForRound);
    enter(match, "intro");
  } else if (match.phase === "finisher" && match.phaseMs >= FINISHER_MS && match.result) {
    enter(match, "over");
    events.push({ type: "over", winner: match.result.winner });
  }
}
