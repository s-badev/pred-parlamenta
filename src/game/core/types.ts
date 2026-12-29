import type { FighterSpec, FighterState } from "@/types/character";

export interface Controls {
  left: boolean;
  right: boolean;
  jump: boolean;
  down: boolean;
  block: boolean;
  punch: boolean;
  kick: boolean;
  special: boolean;
}
export type Control = keyof Controls;

export const idleControls = (): Controls => ({
  left: false,
  right: false,
  jump: false,
  down: false,
  block: false,
  punch: false,
  kick: false,
  special: false,
});

export type Side = 0 | 1;
export type AttackKind = "punch" | "kick" | "special";
/** `low` е от клек, `air` е ритник в скок, `alt` само сменя рисунката. */
export type Variant = "std" | "alt" | "low" | "air";

export interface Body {
  side: Side;
  spec: FighterSpec;
  x: number;
  /** Височина над пода. */
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  state: FighterState;
  /** Милисекунди в текущото състояние. */
  t: number;
  stunMs: number;
  hp: number;
  meter: number;
  /** Видът на текущия или последния удар. */
  variant: Variant;
  /** Кой удар идва с другата рисунка. */
  alternate: { punch: boolean; kick: boolean };
  /** Текущата атака вече е уцелила. */
  landed: boolean;
  /** Удари поред без отговор. */
  combo: number;
  comboMs: number;
  bestCombo: number;
  /** Последните атаки, най-новата накрая: за наказване на спам. */
  recent: AttackKind[];
  /** Пореден номер на атаката: различава два еднакви удара един след друг. */
  attacks: number;
  /** Допълнително възстановяване, когато се повтаря един и същ удар. */
  tiredMs: number;
  /** Натиснат малко по-рано бутон, който чака края на текущото движение. */
  buffered: { kind: AttackKind; ms: number } | null;
  held: Controls;
  wins: number;
}

export interface Projectile {
  id: number;
  owner: Side;
  kind: "projectile" | "shockwave";
  effect: string;
  x: number;
  /** Долният ръб над пода. */
  y: number;
  vx: number;
  w: number;
  h: number;
  ms: number;
}

export type Phase = "intro" | "fight" | "roundEnd" | "finisher" | "over";

export type GameEvent =
  | { type: "round"; round: number }
  | { type: "fight" }
  | { type: "whiff"; side: Side; kind: AttackKind }
  | { type: "jump" | "land"; side: Side }
  | { type: "hit"; by: Side; kind: AttackKind; damage: number; combo: number; x: number; y: number }
  | { type: "block"; by: Side; kind: AttackKind; x: number; y: number }
  | { type: "counter"; by: Side; x: number; y: number }
  | { type: "special"; side: Side }
  | { type: "meterFull"; side: Side }
  | { type: "ko"; side: Side }
  | { type: "roundEnd"; winner: Side | null }
  | { type: "finisher"; winner: Side }
  | { type: "over"; winner: Side };

export interface MatchResult {
  winner: Side;
  /** Само чистото време на боя, без интрота. */
  durationMs: number;
  ratingLeft: number;
  bestCombo: number;
}
