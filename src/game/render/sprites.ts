import {
  EXTRA_POSES,
  POSES,
  POSES_BY_STATE,
  type ExtraPose,
  type Pose,
  type SpriteSheet,
} from "@/types/character";

import type { Body } from "../core/types";
import { attackKind } from "../sim/fighter";
import { attackOf, attackPhase } from "../sim/combat";
import { isCountering } from "../sim/match";

/** Кадър от 576 px става 380 единици: героят е висок около 285. */
const UNITS_PER_PIXEL = 0.66;
const WALK_FRAME_MS = 140;
/** Вторият лист: по-широк кадър заради легналия. */
export const EXTRA_FRAME = { width: 640, height: 576, columns: 3, anchor: { x: 320, y: 540 } };
/** След толкова милисекунди падащият вече лежи. */
const DOWN_AFTER_MS = 260;

interface Drawing {
  image: HTMLImageElement;
  /** Бял силует за проблясването при удар. */
  white: HTMLCanvasElement;
}

export interface LoadedSheet extends Drawing {
  sheet: SpriteSheet;
  extra: Drawing | null;
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Липсва картинка: ${src}`));
    image.src = src;
  });
}

export async function loadSheet(sheet: SpriteSheet): Promise<LoadedSheet> {
  const [base, extra] = await Promise.all([
    loadDrawing(sheet.src),
    // Без втория лист играта пак тръгва: остават кадрите от първия.
    sheet.extra ? loadDrawing(sheet.extra).catch(() => null) : null,
  ]);
  return { sheet, ...base, extra };
}

async function loadDrawing(src: string): Promise<Drawing> {
  const image = await loadImage(src);
  const white = document.createElement("canvas");
  white.width = image.width;
  white.height = image.height;
  const ctx = white.getContext("2d");
  if (ctx) {
    ctx.drawImage(image, 0, 0);
    ctx.globalCompositeOperation = "source-in";
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, white.width, white.height);
  }
  return { image, white };
}

/** Позата от втория лист, ако за това движение има такава. */
export function extraPoseOf(body: Body): ExtraPose | null {
  if (body.state === "crouch") return "crouch";
  if (body.state === "punch") {
    return body.variant === "low" ? "uppercut" : body.variant === "alt" ? "hook" : null;
  }
  if (body.state === "kick") {
    if (body.variant === "low") return "sweep";
    if (body.variant === "air") return "airkick";
    return body.variant === "alt" ? "highkick" : null;
  }
  if (body.state === "walk" && body.y === 0) {
    return Math.floor(body.t / WALK_FRAME_MS) % 2 === 1 ? "step2" : null;
  }
  if (body.state === "ko" && body.t >= DOWN_AFTER_MS && body.y === 0) return "down";
  return null;
}

export function poseOf(body: Body): Pose {
  if (body.y > 0 && (body.state === "idle" || body.state === "walk")) return "step";
  const poses = POSES_BY_STATE[body.state];
  return poses[Math.floor(body.t / WALK_FRAME_MS) % poses.length] ?? poses[0];
}

interface Tween {
  dx: number;
  dy: number;
  rotate: number;
  sx: number;
  sy: number;
}

/** Живот между осемте кадъра: дишане, замах, наклон и падане. */
export function tweenOf(body: Body, time: number, drawn = false): Tween {
  const tween: Tween = { dx: 0, dy: 0, rotate: 0, sx: 1, sy: 1 };
  const kind = attackKind(body.state);
  if (kind) {
    const phase = attackPhase(attackOf(body, kind), body.t);
    const reach = kind === "punch" ? 18 : 12;
    // Без нарисувана поза ударът от клек и скокът се познават по наклона.
    if (!drawn && body.variant === "low") {
      Object.assign(
        tween,
        kind === "punch" ? { rotate: -0.13, sy: 1.05, dy: -8 } : { sy: 0.68, sx: 1.1 },
      );
      tween.dx = phase === "active" ? reach : 0;
      return tween;
    }
    if (drawn && body.variant !== "std") {
      tween.dx = phase === "active" ? reach * 0.6 : 0;
      return tween;
    }
    if (phase === "startup") Object.assign(tween, { dx: -9, rotate: -0.05, sy: 0.97, sx: 1.02 });
    if (phase === "active") Object.assign(tween, { dx: reach, rotate: 0.05, sx: 1.04 });
    if (phase === "recovery") tween.dx = reach * 0.3;
    if (isCountering(body)) {
      const pulse = 1 + Math.sin(time * 22) * 0.02;
      Object.assign(tween, { dx: 0, rotate: 0, sx: pulse, sy: pulse });
    }
    return tween;
  }
  switch (body.state) {
    case "idle":
      tween.sy = 1 + Math.sin(time * 3.4 + body.side) * 0.013;
      break;
    case "crouch":
      if (!drawn) Object.assign(tween, { sy: 0.72, sx: 1.08 });
      break;
    case "walk":
      tween.dy = -Math.abs(Math.sin((body.t / WALK_FRAME_MS) * Math.PI)) * 6;
      tween.rotate = 0.03;
      break;
    case "jump": {
      const stretch = Math.min(1, Math.abs(body.vy) / 760) * 0.07;
      Object.assign(tween, { sy: 1 + stretch, sx: 1 - stretch * 0.6 });
      break;
    }
    case "hit":
      Object.assign(tween, { dx: Math.sin(time * 70) * 3, rotate: -0.09 });
      break;
    case "ko": {
      // Нарисуваната легнала поза не се върти; мести се назад, накъдето е паднал.
      if (drawn) {
        tween.dx = -90;
        break;
      }
      const fall = Math.min(1, body.t / 420);
      Object.assign(tween, { rotate: -1.5 * fall * fall, dy: -26 * fall });
      break;
    }
    case "victory":
      tween.dy = -Math.abs(Math.sin(body.t / 170)) * 9;
      break;
    default:
      break;
  }
  return tween;
}

/** ctx вече е в единици на света, с начало в точката между стъпалата. */
export function drawFighter(
  ctx: CanvasRenderingContext2D,
  loaded: LoadedSheet,
  body: Body,
  time: number,
  squash: number,
  flash: number,
) {
  const { sheet, extra } = loaded;
  const pose = extra ? extraPoseOf(body) : null;
  const { image, white } = pose && extra ? extra : loaded;
  const layout = pose
    ? EXTRA_FRAME
    : {
        width: sheet.frameWidth,
        height: sheet.frameHeight,
        columns: sheet.columns,
        anchor: sheet.anchor,
      };
  const frame = pose ? EXTRA_POSES.indexOf(pose) : POSES.indexOf(poseOf(body));
  const { width: w, height: h, columns, anchor } = layout;
  const tween = tweenOf(body, time, pose !== null);
  const scale = UNITS_PER_PIXEL * body.spec.heightScale;

  ctx.save();
  ctx.scale(body.facing, 1);
  ctx.translate(tween.dx, tween.dy);
  ctx.rotate(tween.rotate);
  ctx.scale(scale * tween.sx * (1 + squash * 0.7), scale * tween.sy * (1 - squash));
  const draw = (source: CanvasImageSource) =>
    ctx.drawImage(
      source,
      (frame % columns) * w,
      Math.floor(frame / columns) * h,
      w,
      h,
      -anchor.x,
      -anchor.y,
      w,
      h,
    );
  draw(image);
  if (flash > 0) {
    ctx.globalAlpha = flash * 0.85;
    draw(white);
  }
  ctx.restore();
}

export function drawShadow(ctx: CanvasRenderingContext2D, height: number, lying: number) {
  const size = Math.max(0.5, 1 - height / 330) * (1 + lying * 0.7);
  for (const [scale, alpha] of [
    [1.15, 0.16],
    [0.94, 0.22],
    [0.7, 0.24],
  ] as const) {
    ctx.beginPath();
    ctx.ellipse(0, 2, 70 * size * scale, 12 * size * scale, 0, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(8, 12, 22, ${alpha * size})`;
    ctx.fill();
  }
}
