/**
 * Един тип за двата режима. CharacterBase следва `Character` от na-peykata.
 * Бойната част е в `fighter`; чатът и дебатът не я четат.
 */

export type Team = "parliament" | "citizen";

export const FIGHTER_STATES = [
  "idle",
  "walk",
  "jump",
  "crouch",
  "punch",
  "kick",
  "block",
  "special",
  "hit",
  "ko",
  "victory",
] as const;
export type FighterState = (typeof FIGHTER_STATES)[number];

/** Рисуваните пози: 8 кадъра в мрежа 4 x 2. Редът е редът в sprite sheet-а. */
export const POSES = [
  "idle",
  "step",
  "punch",
  "kick",
  "block",
  "special",
  "hit",
  "victory",
] as const;
export type Pose = (typeof POSES)[number];

/**
 * Вторият лист (мрежа 3 x 3, кадър 640 x 576, за да се побира легналият). Има го само при
 * бойците с готови рисунки; останалите показват наклонени кадри от първия.
 */
export const EXTRA_POSES = [
  "crouch",
  "uppercut",
  "sweep",
  "airkick",
  "highkick",
  "hook",
  "step2",
  "down",
] as const;
export type ExtraPose = (typeof EXTRA_POSES)[number];

/**
 * 10 състояния от 8 рисунки. `jump` е "step" + squash/stretch, а `ko` е "hit", завъртян и
 * приземен от енджина, под печата „ОСТАВКА!“.
 */
export const POSES_BY_STATE: Record<FighterState, readonly [Pose, ...Pose[]]> = {
  idle: ["idle"],
  walk: ["idle", "step"],
  jump: ["step"],
  crouch: ["block"],
  punch: ["punch"],
  kick: ["kick"],
  block: ["block"],
  special: ["special"],
  hit: ["hit"],
  ko: ["hit"],
  victory: ["victory"],
};

/** Правоъгълник спрямо стъпалата, в единици на света. Героят гледа надясно, y расте нагоре. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface SpriteSheet {
  /** /sprites/<id>.webp, прозрачен фон, героят гледа надясно (наляво се обръща в кода). */
  src: string;
  frameWidth: 384;
  frameHeight: 576;
  columns: 4;
  /** Точката между стъпалата в кадъра. Еднаква за всички пози, иначе героят „плува“. */
  anchor: { x: number; y: number };
  /** /sprites/<id>-2.webp с позите от EXTRA_POSES. */
  extra?: string;
}

export interface AttackSpec {
  /** Щета в процентни пунктове рейтинг. */
  damage: number;
  /** Скандал за нападателя при точен удар. */
  meterGain: number;
  startupMs: number;
  activeMs: number;
  recoveryMs: number;
  /** Къде удря. Сравнява се с hurtbox-а на противника. */
  hitbox: Box;
  knockback: number;
  /** 40-60 ms по заданието. */
  hitStopMs: number;
}

/** Специалните удари са 5 механики с различен реквизит и числа. */
export type SpecialKind = "projectile" | "rush" | "uppercut" | "shockwave" | "counter";

export interface SpecialMove extends AttackSpec {
  kind: SpecialKind;
  effect: string;
}

export interface FighterStats {
  /** Множители между 0.9 и 1.1, за да няма „задължителен“ герой. */
  speed: number;
  power: number;
  defense: number;
}

/** Къде може да бъде уцелен героят. `standing` важи винаги, останалите го заменят в това състояние. */
export type Hurtboxes = { standing: Box } & Partial<Record<FighterState, Box>>;

export interface FighterSpec {
  /** null, докато няма готова илюстрация. */
  sprite: SpriteSheet | null;
  heightScale: number;
  hurtbox: Hurtboxes;
  stats: FighterStats;
  punch: AttackSpec;
  kick: AttackSpec;
  special: SpecialMove;
  /** Надписи за победната картичка. */
  victoryLines: readonly string[];
}

export const ARENA_IDS = ["pavetata", "plenarna", "studio"] as const;
export type ArenaId = (typeof ARENA_IDS)[number];

export interface ParallaxLayer {
  src: string;
  /** 0 = неподвижен (небе), 1 = движи се с линията на стъпалата. */
  speed: number;
  /** Къде стои картинката, в единици на света (височина 600, x = 0 е средата на арената). */
  rect: { x: number; y: number; w: number; h: number };
}

export type ArenaFeature =
  /** „Мокрите плочки“: под, на който се хлъзгаш. x и w са в единици на света. */
  | { kind: "slippery"; x: number; w: number; friction: number }
  | { kind: "ticker"; lines: readonly string[] };

/** Дребно движение върху слой: знамето се вее, камерите светкат. */
export type ArenaDecor =
  | { kind: "flag"; layer: number; x: number; y: number; scale: number }
  | { kind: "flashes"; layer: number; spots: readonly number[]; y: number };

export interface Arena {
  id: ArenaId;
  name: string;
  /** Надписът под таймера, например „До почивката“. */
  timerLabel: string;
  /** Отзад напред: небе/зала, сгради/колони, публика. */
  layers: readonly ParallaxLayer[];
  /** Подът се реже на ивици и се движи в перспектива, затова не е обикновен слой. */
  floor: ParallaxLayer["rect"] & { src: string };
  /** Линията на стъпалата, в единици на света. */
  floorY: number;
  bounds: { left: number; right: number };
  features: readonly ArenaFeature[];
  decor: readonly ArenaDecor[];
}

export interface CharacterBase {
  /** Съвпада с heroId в content.json и hero_id в таблицата votes. */
  id: string;
  name: string;
  /** За табелки и HUD, когато името е над 14 знака. */
  shortName?: string;
  role: string;
  /** Тънка лента, графики и canvas. Без оранжево, бежово и златно. */
  frameColor: string;
  /** /characters/<id>.webp, 900 x 900. */
  portrait: string;
  alt: string;
  phrase: string;
  active: boolean;
  /** Хоризонтален център на лицето в портрета, в проценти; 50, когато липсва. */
  focusX?: number;
  specialName: string;
  /** null = още не е готов за арената. */
  fighter: FighterSpec | null;
}

export interface Politician extends CharacterBase {
  team: "parliament";
  /** false = не участва в боя: няма го в избора и няма бутон за предизвикване. */
  arena: boolean;
  /** Участието му в началната сцена: изрязана фигура 600 x 900 и реплики за балончето. */
  scene: { figure: string; lines: readonly [string, ...string[]] };
  /** За „Дежурният на трибуната“. Целта е 3 на герой. */
  dutyThoughts: readonly [string, ...string[]];
}

/** Гражданинът: играе само на арената, не участва в чат, дебат и класация. */
export interface Citizen extends CharacterBase {
  team: "citizen";
}

export type Character = Politician | Citizen;

export const isPolitician = (c: Character): c is Politician => c.team === "parliament";
