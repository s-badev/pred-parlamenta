import type { AttackSpec, Box } from "@/types/character";

import type { AttackKind, Body } from "../core/types";

export const MAX_METER = 100;
export const BLOCKED_DAMAGE = 0.2;
const SPAM_WINDOW = 3;

export type AttackPhase = "startup" | "active" | "recovery" | "done";

export function attackPhase(attack: AttackSpec, t: number): AttackPhase {
  if (t < attack.startupMs) return "startup";
  if (t < attack.startupMs + attack.activeMs) return "active";
  if (t < attack.startupMs + attack.activeMs + attack.recoveryMs) return "recovery";
  return "done";
}

/** Кутията на героя в координати на света: x е левият ръб, y е долният. */
export function worldBox(body: Pick<Body, "x" | "y" | "facing">, box: Box): Box {
  return {
    x: body.facing === 1 ? body.x + box.x : body.x - box.x - box.w,
    y: body.y + box.y,
    w: box.w,
    h: box.h,
  };
}

export const overlaps = (a: Box, b: Box): boolean =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

export function hurtbox(body: Body): Box {
  const { hurtbox } = body.spec;
  return worldBox(body, hurtbox[body.state] ?? hurtbox.standing);
}

export const attackOf = (body: Body, kind: AttackKind): AttackSpec => body.spec[kind];

/** Един и същ удар поне три пъти поред губи сила. */
export const isSpamming = (recent: readonly AttackKind[]): boolean =>
  recent.length >= SPAM_WINDOW &&
  recent.slice(-SPAM_WINDOW).every((kind) => kind === recent.at(-1) && kind !== "special");

export function damageOf(attacker: Body, target: Body, kind: AttackKind, blocked: boolean): number {
  const { damage } = attackOf(attacker, kind);
  const combo = Math.max(0.5, 1 - 0.12 * attacker.combo);
  const spam = isSpamming(attacker.recent) ? 0.6 : 1;
  const guard = blocked ? BLOCKED_DAMAGE : 1;
  return (damage * attacker.spec.stats.power * combo * spam * guard) / target.spec.stats.defense;
}

export function addMeter(body: Body, amount: number): boolean {
  const before = body.meter;
  body.meter = Math.min(MAX_METER, Math.max(0, before + amount));
  return before < MAX_METER && body.meter >= MAX_METER;
}
