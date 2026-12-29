import type { Arena, FighterSpec, FighterState } from "@/types/character";

import {
  idleControls,
  type AttackKind,
  type Body,
  type Controls,
  type Side,
  type Variant,
} from "../core/types";
import { attackOf, attackPhase, isSpamming, MAX_METER } from "./combat";

export const WALK = 255;
const BACK_WALK = 0.82;
const JUMP_SPEED = 760;
export const GRAVITY = 1950;
const BUFFER_MS = 130;
const TIRED_MS = 260;

export type FighterSignal = "jump" | "land" | "special" | AttackKind;

export function createBody(side: Side, spec: FighterSpec): Body {
  return {
    side,
    spec,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    facing: 1,
    state: "idle",
    t: 0,
    stunMs: 0,
    hp: 100,
    meter: 0,
    variant: "std",
    alternate: { punch: false, kick: false },
    landed: false,
    combo: 0,
    comboMs: 0,
    bestCombo: 0,
    recent: [],
    attacks: 0,
    tiredMs: 0,
    buffered: null,
    held: idleControls(),
    wins: 0,
  };
}

/** Нов рунд: рейтингът се връща, скандалът се пренася. */
export function resetForRound(body: Body): void {
  Object.assign(body, {
    x: body.side === 0 ? -140 : 140,
    y: 0,
    vx: 0,
    vy: 0,
    facing: body.side === 0 ? 1 : -1,
    hp: 100,
    stunMs: 0,
    combo: 0,
    comboMs: 0,
    recent: [],
    tiredMs: 0,
    buffered: null,
    landed: false,
    variant: "std",
    alternate: { punch: false, kick: false },
  });
  setState(body, "idle");
}

export function setState(body: Body, state: FighterState): void {
  body.state = state;
  body.t = 0;
  body.landed = false;
}

export const attackKind = (state: FighterState): AttackKind | null =>
  state === "punch" || state === "kick" || state === "special" ? state : null;

const isFree = (body: Body): boolean =>
  ["idle", "walk", "block", "jump", "crouch"].includes(body.state);

/** След точен удар: удар → ритник → специален. Никога назад, за да няма безкрайно комбо. */
function canCancel(body: Body, next: AttackKind): boolean {
  if (!body.landed) return false;
  if (body.state === "punch") return next !== "punch";
  return body.state === "kick" && next === "special";
}

function variantOf(body: Body, kind: AttackKind, down: boolean): Variant {
  if (kind === "special") return "std";
  if (body.y > 0) return kind === "kick" ? "air" : "std";
  if (down) return "low";
  const alt = body.alternate[kind];
  body.alternate = { ...body.alternate, [kind]: !alt };
  return alt ? "alt" : "std";
}

export function canAttack(body: Body, kind: AttackKind): boolean {
  if (kind === "special" && (body.meter < MAX_METER || body.y > 0)) return false;
  return isFree(body) || canCancel(body, kind);
}

function friction(arena: Arena, x: number): number {
  for (const feature of arena.features) {
    if (feature.kind === "slippery" && Math.abs(x - feature.x) < feature.w / 2) {
      return feature.friction;
    }
  }
  return 1;
}

/** Една стъпка на един боец. Ударите между двамата се смятат отделно, в match.ts. */
export function stepFighter(
  body: Body,
  controls: Controls,
  foe: Body,
  arena: Arena,
  dtMs: number,
): FighterSignal[] {
  const signals: FighterSignal[] = [];
  const dt = dtMs / 1000;
  const pressed = (key: keyof Controls) => controls[key] && !body.held[key];

  for (const kind of ["punch", "kick", "special"] as const) {
    if (pressed(kind)) body.buffered = { kind, ms: BUFFER_MS };
  }
  const wantsJump = pressed("jump");
  body.held = { ...controls };

  body.t += dtMs;
  if (body.comboMs > 0 && (body.comboMs -= dtMs) <= 0) body.combo = 0;

  // Край на текущото движение
  const kind = attackKind(body.state);
  if (kind && attackPhase(attackOf(body, kind), body.t - body.tiredMs) === "done") {
    setState(body, body.y > 0 ? "jump" : "idle");
  } else if (body.state === "hit" && (body.stunMs -= dtMs) <= 0) {
    setState(body, body.y > 0 ? "jump" : "idle");
  }

  if (isFree(body) && body.y === 0) body.facing = foe.x >= body.x ? 1 : -1;

  // Ново движение
  const next = body.buffered?.kind;
  if (next && canAttack(body, next)) {
    body.variant = variantOf(body, next, controls.down);
    setState(body, next);
    body.buffered = null;
    body.recent = [...body.recent.slice(-5), next];
    body.attacks += 1;
    body.tiredMs = isSpamming(body.recent) ? TIRED_MS : 0;
    if (next === "special") {
      body.meter = 0;
      body.vx = 0;
    }
    signals.push(next);
  } else if (isFree(body) && body.y === 0) {
    const slide = friction(arena, body.x);
    if (wantsJump && !controls.down) {
      setState(body, "jump");
      body.vy = JUMP_SPEED;
      const way = Number(controls.right) - Number(controls.left);
      body.vx = way * WALK * 1.05 * body.spec.stats.speed;
      signals.push("jump");
    } else {
      const planted = controls.block || controls.down;
      const way = planted ? 0 : Number(controls.right) - Number(controls.left);
      const speed = WALK * body.spec.stats.speed * (way === body.facing ? 1 : BACK_WALK);
      // На мокрите плочки скоростта догонва бавно, затова се хлъзгаш.
      const grip = slide === 1 ? 1 : Math.min(1, slide * 60 * dt);
      body.vx += (way * speed - body.vx) * grip;
      const state: FighterState = controls.down
        ? "crouch"
        : controls.block
          ? "block"
          : way
            ? "walk"
            : "idle";
      if (state !== body.state) setState(body, state);
    }
  }
  if (body.buffered && (body.buffered.ms -= dtMs) <= 0) body.buffered = null;

  // Физика
  const special = body.state === "special" ? body.spec.special : null;
  const active = special && attackPhase(special, body.t) === "active";
  if (active && special.kind === "rush") body.vx = body.facing * 760;
  if (active && special.kind === "uppercut" && body.y === 0 && body.vy === 0) {
    body.vy = 640;
    body.vx = body.facing * 230;
  }
  if (body.y > 0 || body.vy > 0) {
    body.y += body.vy * dt;
    body.vy -= GRAVITY * dt;
    if (body.y <= 0) {
      body.y = 0;
      body.vy = 0;
      if (body.state === "jump") setState(body, "idle");
      signals.push("land");
    }
  } else if (!isFree(body)) {
    body.vx *= Math.pow(friction(arena, body.x) === 1 ? 0.002 : 0.12, dt);
  }
  body.x += body.vx * dt;
  body.x = Math.min(arena.bounds.right, Math.max(arena.bounds.left, body.x));
  return signals;
}
