import type { AttackSpec, FighterSpec, SpecialMove } from "@/types/character";

/*
 * Бойните числа на едно място. Единиците са на света: височина 600, герой около 285.
 * Щетата е в процентни пунктове рейтинг.
 */
const PUNCH: AttackSpec = {
  damage: 4.5,
  meterGain: 8,
  startupMs: 80,
  activeMs: 80,
  recoveryMs: 140,
  hitbox: { x: 15, y: 150, w: 92, h: 60 },
  knockback: 190,
  hitStopMs: 45,
};

const KICK: AttackSpec = {
  damage: 7,
  meterGain: 11,
  startupMs: 130,
  activeMs: 90,
  recoveryMs: 230,
  hitbox: { x: 15, y: 80, w: 122, h: 80 },
  knockback: 330,
  hitStopMs: 60,
};

const SPECIAL: AttackSpec = {
  damage: 20,
  meterGain: 0,
  startupMs: 240,
  activeMs: 260,
  recoveryMs: 320,
  hitbox: { x: 10, y: 60, w: 130, h: 200 },
  knockback: 460,
  hitStopMs: 60,
};

type Tuning = Partial<FighterSpec["stats"]> & {
  special: Pick<SpecialMove, "kind" | "effect"> & Partial<SpecialMove>;
  victoryLines?: readonly string[];
};

/** Бойците с втори лист: клек, още удари и легнала поза. */
const WITH_EXTRA: ReadonlySet<string> = new Set([
  "grazhdanina",
  "pilota",
  "kokorcho",
  "zhelezniya",
  "batse",
  "fenomena",
  "atakata",
  "harvardskiya",
  "megafona",
  "dalgiya",
  "akademika",
  "fb-boetsa",
  "startap-kmeta",
  "voyvodata",
  "kapitana",
  "sokola",
  "stsenarista",
  "sluzhebniya",
]);

function fighter(id: string, { special, victoryLines = [], ...stats }: Tuning): FighterSpec {
  return {
    sprite: {
      src: `/sprites/${id}.webp`,
      frameWidth: 384,
      frameHeight: 576,
      columns: 4,
      anchor: { x: 160, y: 540 },
      ...(WITH_EXTRA.has(id) && { extra: `/sprites/${id}-2.webp` }),
    },
    heightScale: 1,
    hurtbox: {
      standing: { x: -36, y: 0, w: 72, h: 262 },
      jump: { x: -36, y: 24, w: 72, h: 220 },
      // По-ниско от обикновения удар: той минава над главата.
      crouch: { x: -40, y: 0, w: 80, h: 150 },
      block: { x: -36, y: 0, w: 66, h: 252 },
    },
    stats: { speed: 1, power: 1, defense: 1, ...stats },
    punch: PUNCH,
    kick: KICK,
    special: { ...SPECIAL, ...special },
    victoryLines,
  };
}

/** Бойците. Тези с `arena: false` в politicians.ts нямат запис тук. */
export const fighters: Readonly<Record<string, FighterSpec>> = {
  grazhdanina: fighter("grazhdanina", {
    special: { kind: "projectile", effect: "robot" },
  }),
  pilota: fighter("pilota", {
    speed: 1.05,
    defense: 0.96,
    special: { kind: "uppercut", effect: "jet", startupMs: 170, activeMs: 380, damage: 21 },
  }),
  kokorcho: fighter("kokorcho", {
    speed: 0.98,
    power: 1.02,
    special: { kind: "shockwave", effect: "deficit", startupMs: 300 },
  }),
  zhelezniya: fighter("zhelezniya", {
    speed: 0.94,
    defense: 1.06,
    special: { kind: "counter", effect: "bell", startupMs: 90, activeMs: 600, damage: 19 },
  }),
  batse: fighter("batse", {
    speed: 0.95,
    power: 1.04,
    special: { kind: "shockwave", effect: "roller", startupMs: 320, damage: 21 },
  }),
  fenomena: fighter("fenomena", {
    speed: 0.92,
    power: 1.03,
    defense: 1.03,
    special: { kind: "shockwave", effect: "weight", startupMs: 340, damage: 22 },
  }),
  atakata: fighter("atakata", {
    speed: 1.02,
    defense: 1,
    special: { kind: "shockwave", effect: "storm", startupMs: 280 },
  }),
  harvardskiya: fighter("harvardskiya", {
    speed: 1.04,
    defense: 0.96,
    special: { kind: "projectile", effect: "slide", startupMs: 220, damage: 19 },
  }),
  megafona: fighter("megafona", {
    power: 1.03,
    defense: 0.97,
    special: { kind: "projectile", effect: "sound" },
  }),
  dalgiya: fighter("dalgiya", {
    speed: 0.95,
    defense: 1.01,
    special: { kind: "projectile", effect: "tvbeam", startupMs: 280 },
  }),
  akademika: fighter("akademika", {
    speed: 0.97,
    power: 0.98,
    special: { kind: "projectile", effect: "flask" },
  }),
  "fb-boetsa": fighter("fb-boetsa", {
    speed: 1.05,
    power: 0.97,
    special: { kind: "projectile", effect: "status", startupMs: 200, damage: 18 },
  }),
  "startap-kmeta": fighter("startap-kmeta", {
    speed: 1.03,
    power: 0.98,
    special: { kind: "projectile", effect: "roadmap" },
  }),
  voyvodata: fighter("voyvodata", {
    speed: 0.95,
    power: 1.04,
    special: { kind: "uppercut", effect: "kick", damage: 21 },
  }),
  kapitana: fighter("kapitana", {
    speed: 1.02,
    special: { kind: "uppercut", effect: "landing", startupMs: 200 },
  }),
  sokola: fighter("sokola", {
    speed: 0.95,
    defense: 1.04,
    special: { kind: "counter", effect: "balance", startupMs: 90, activeMs: 600, damage: 19 },
  }),
  stsenarista: fighter("stsenarista", {
    speed: 1.02,
    power: 1.04,
    special: { kind: "counter", effect: "sketch", startupMs: 80, activeMs: 600, damage: 20 },
  }),
  sluzhebniya: fighter("sluzhebniya", {
    defense: 1.02,
    special: { kind: "counter", effect: "decree", startupMs: 100, activeMs: 640, damage: 19 },
  }),
};
