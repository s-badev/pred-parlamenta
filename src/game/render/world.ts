import type { Arena } from "@/types/character";

import { loadImage } from "./sprites";

export interface LoadedArena {
  arena: Arena;
  layers: HTMLImageElement[];
  floor: HTMLImageElement;
}

export async function loadArena(arena: Arena): Promise<LoadedArena> {
  const [floor, ...layers] = await Promise.all(
    [arena.floor.src, ...arena.layers.map(({ src }) => src)].map(loadImage),
  );
  return { arena, layers, floor: floor as HTMLImageElement };
}

/** Колко се мести подът на дадена височина спрямо линията на стъпалата. */
function depth(arena: Arena, y: number): number {
  const at = (row: number) => 1 + ((row - arena.floor.y) / 250) * 0.95;
  return at(y) / at(arena.floorY);
}

export function drawWorld(
  ctx: CanvasRenderingContext2D,
  { arena, layers, floor }: LoadedArena,
  camera: number,
  time: number,
  calm: boolean,
) {
  // Когато камерата се отдръпне, над небето остава ивица.
  ctx.fillStyle = "#0a1022";
  ctx.fillRect(-2000, -900, 4000, 900);
  arena.layers.forEach(({ rect, speed }, index) => {
    const image = layers[index];
    if (image) ctx.drawImage(image, rect.x - camera * speed, rect.y, rect.w, rect.h);
    for (const decor of arena.decor) {
      if (decor.layer !== index) continue;
      if (decor.kind === "flag") {
        drawFlag(ctx, decor.x - camera * speed, decor.y, decor.scale, calm ? 0 : time);
      } else if (!calm) drawFlash(ctx, decor.spots, decor.y, camera * speed, time);
    }
  });

  // Близките плочки се местят повече от далечните. Изместването расте равномерно надолу,
  // затова целият под се накланя наведнъж и фугите остават прави.
  const { x, y, w, h } = arena.floor;
  const far = camera * depth(arena, y);
  const lean = (camera * depth(arena, y + h) - far) / h;
  ctx.save();
  ctx.transform(1, 0, -lean, 1, lean * y - far, 0);
  ctx.drawImage(floor, x, y, w, h);
  ctx.restore();
  for (const feature of arena.features) {
    if (feature.kind === "slippery") drawWetTiles(ctx, arena, feature, camera, time, calm);
  }
}

function drawFlag(ctx: CanvasRenderingContext2D, x: number, y: number, k: number, time: number) {
  const wave = (q: number) => Math.sin(time * 3 - q * 0.09) * 3.4 * (q / 64);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ["#fff", "#1e8a5f", "#d13b3b"].forEach((color, row) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(2, row * 13);
    for (let q = 0; q <= 64; q += 8) ctx.lineTo(2 + q, row * 13 + wave(q));
    for (let q = 64; q >= 0; q -= 8) ctx.lineTo(2 + q, row * 13 + 13 + wave(q));
    ctx.fill();
  });
  ctx.restore();
}

function drawFlash(
  ctx: CanvasRenderingContext2D,
  spots: readonly number[],
  y: number,
  shift: number,
  time: number,
) {
  const beat = time * 1.6;
  if (beat % 1 > 0.12) return;
  const x = (spots[Math.floor(beat) % spots.length] ?? 0) - shift;
  star(ctx, x, y, 24, 6);
  ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
  ctx.fill();
}

export function star(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  outer: number,
  inner: number,
) {
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const radius = i % 2 ? inner : outer;
    ctx.lineTo(x + radius * Math.cos(i * 0.3927), y + radius * Math.sin(i * 0.3927));
  }
  ctx.closePath();
}

/** Мокри плочки: по-тъмен и лъскав участък от самия под. */
function drawWetTiles(
  ctx: CanvasRenderingContext2D,
  arena: Arena,
  { x, w }: { x: number; w: number },
  camera: number,
  time: number,
  calm: boolean,
) {
  const back = arena.floorY - 30;
  const front = arena.floorY + 38;
  const at = (worldX: number, y: number) => (worldX - camera) * depth(arena, y);
  const middle = (back + front) / 2;
  ctx.save();
  // Неправилно петно: радиусът се люлее, за да не прилича на сянка или правоъгълник.
  ctx.beginPath();
  for (let i = 0; i <= 48; i++) {
    const angle = (i / 48) * Math.PI * 2;
    const wobble = 1 + Math.sin(angle * 3 + 1) * 0.07 + Math.sin(angle * 5) * 0.05;
    const y = middle + Math.sin(angle) * ((front - back) / 2) * wobble;
    ctx.lineTo(at(x + Math.cos(angle) * (w / 2) * wobble, y), y);
  }
  ctx.closePath();
  ctx.fillStyle = "rgba(46, 52, 24, 0.3)";
  ctx.fill();
  ctx.clip();
  // Лъскави ивици: отражение от осветената фасада
  for (let i = 0; i < 4; i++) {
    const sway = calm ? 0 : Math.sin(time * 1.3 + i) * 3;
    const left = x - w / 2 + 34 + i * 46 + sway;
    const wide = 9 + (i % 2) * 9;
    ctx.fillStyle = `rgba(255, 253, 220, ${i % 2 ? 0.2 : 0.34})`;
    ctx.beginPath();
    ctx.moveTo(at(left + 22, back), back);
    ctx.lineTo(at(left + 22 + wide, back), back);
    ctx.lineTo(at(left - 14 + wide, front), front);
    ctx.lineTo(at(left - 14, front), front);
    ctx.fill();
  }
  ctx.restore();
}
