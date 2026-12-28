import { POSES, POSES_BY_STATE, type Pose, type SpriteSheet } from "@/types/character";

import type { Body } from "../core/types";
import { attackKind } from "../sim/fighter";
import { attackOf, attackPhase } from "../sim/combat";
import { isCountering } from "../sim/match";

/** Кадър от 576 px става 380 единици: героят е висок около 285. */
const UNITS_PER_PIXEL = 0.66;
const WALK_FRAME_MS = 140;

export interface LoadedSheet {
  sheet: SpriteSheet;
  image: HTMLImageElement;
  /** Бял силует за проблясването при удар. */
  white: HTMLCanvasElement;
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
  const image = await loadImage(sheet.src);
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
  return { sheet, image, white };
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
export function tweenOf(body: Body, time: number): Tween {
  const tween: Tween = { dx: 0, dy: 0, rotate: 0, sx: 1, sy: 1 };
  const kind = attackKind(body.state);
  if (kind) {
    const phase = attackPhase(attackOf(body, kind), body.t);
    const reach = kind === "punch" ? 18 : 12;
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
  { sheet, image, white }: LoadedSheet,
  body: Body,
  time: number,
  squash: number,
  flash: number,
) {
  const frame = POSES.indexOf(poseOf(body));
  const { frameWidth: w, frameHeight: h, columns, anchor } = sheet;
  const tween = tweenOf(body, time);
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
