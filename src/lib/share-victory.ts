import { APP_NAME, ARENA_NAME, FINISHER } from "@/data/texts";

import {
  DISPLAY,
  fitText,
  INK,
  loadFonts,
  loadImage,
  PAPER,
  RED,
  SANS,
  SHARE_HEIGHT as H,
  SHARE_WIDTH as W,
} from "./share-canvas";

interface Portrayed {
  name: string;
  portrait: string;
  frameColor: string;
}

export interface VictoryData {
  winner: Portrayed;
  loser: Portrayed;
  durationMs: number;
  ratingLeft: number;
  bestCombo: number;
  /** Друго заглавие и други три числа, за картичката на кулата. */
  headline?: string;
  stats?: readonly (readonly [value: string, label: string])[];
}

export const seconds = (durationMs: number) => Math.max(1, Math.round(durationMs / 1000));

export const victoryLine = ({ winner, loser, durationMs, headline }: VictoryData) =>
  headline ?? `${winner.name} прати ${loser.name} в оставка за ${seconds(durationMs)} сек.`;

const X = 70;

/** Победна картичка: двамата портрета, печатът върху загубилия и числата от мача. */
export async function drawVictory(canvas: HTMLCanvasElement, data: VictoryData) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const headline = victoryLine(data).toLocaleUpperCase("bg");
  await loadFonts(
    [`900 90px ${DISPLAY}`, `700 36px ${SANS}`, `400 30px ${SANS}`],
    `${APP_NAME}${ARENA_NAME}${FINISHER}${headline}`,
  );
  const [winner, loser] = await Promise.all([
    loadImage(data.winner.portrait),
    loadImage(data.loser.portrait),
  ]);

  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, W, H);

  // Глава
  ctx.fillStyle = PAPER;
  ctx.font = `900 74px ${DISPLAY}`;
  ctx.fillText(ARENA_NAME, X, 104);
  ctx.textAlign = "right";
  ctx.font = `700 30px ${SANS}`;
  ctx.fillText(APP_NAME, W - X, 98);
  ctx.textAlign = "left";
  ctx.fillRect(X, 134, W - 2 * X, 6);

  const frame = (
    image: HTMLImageElement | null,
    { frameColor }: Portrayed,
    x: number,
    y: number,
    size: number,
    lost: boolean,
  ) => {
    ctx.fillStyle = frameColor;
    ctx.fillRect(x, y, size, size);
    if (image) {
      const side = Math.min(image.width, image.height);
      if (lost) ctx.filter = "grayscale(1) brightness(0.75)";
      ctx.drawImage(image, (image.width - side) / 2, 0, side, side, x, y, size, size);
      ctx.filter = "none";
    }
    ctx.strokeStyle = PAPER;
    ctx.lineWidth = 5;
    ctx.strokeRect(x, y, size, size);
  };
  frame(loser, data.loser, 610, 290, 400, true);
  frame(winner, data.winner, X, 180, 510, false);

  // Печат върху загубилия
  ctx.save();
  ctx.translate(812, 600);
  ctx.rotate(-0.13);
  ctx.font = `900 104px ${DISPLAY}`;
  ctx.textAlign = "center";
  const half = ctx.measureText(FINISHER).width / 2 + 26;
  ctx.fillStyle = PAPER;
  ctx.fillRect(-half - 6, -74, 2 * half + 12, 142);
  ctx.strokeStyle = RED;
  ctx.lineWidth = 10;
  ctx.strokeRect(-half + 4, -64, 2 * half - 8, 122);
  ctx.fillStyle = RED;
  ctx.fillText(FINISHER, 0, 33);
  ctx.restore();

  // Заглавието е новината
  ctx.fillStyle = "#FFFFFF";
  const title = fitText(ctx, headline, (s) => `900 ${s}px ${DISPLAY}`, {
    width: W - 2 * X,
    height: 330,
    max: 138,
    min: 72,
    leading: 0.93,
  });
  let y = 752 + title.size * 0.8;
  for (const line of title.lines) {
    ctx.fillText(line, X, y);
    y += title.lineHeight;
  }

  // Числата
  const stats = data.stats ?? [
    [`${seconds(data.durationMs)} сек.`, "чисто време"],
    [`${data.ratingLeft}%`, "оставащ рейтинг"],
    [`${data.bestCombo}`, "най-дълго комбо"],
  ];
  const top = 1118;
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, top, W, H - top);
  const column = (W - 2 * X) / stats.length;
  stats.forEach(([value, label], index) => {
    const x = X + index * column;
    ctx.fillStyle = INK;
    ctx.font = `900 92px ${DISPLAY}`;
    ctx.fillText(value, x, top + 104);
    ctx.font = `400 29px ${SANS}`;
    ctx.fillText(label, x, top + 146);
    if (index > 0) ctx.fillRect(x - 26, top + 40, 3, 108);
  });
  ctx.fillStyle = "#4C5672";
  ctx.font = `400 25px ${SANS}`;
  ctx.fillText("Сатира. Без кръв, най-лошото е оставка.", X, H - 28);
}
