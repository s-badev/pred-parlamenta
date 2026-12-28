import { APP_NAME, SHARE_STAMP } from "@/data/texts";

import {
  DISPLAY,
  fitText,
  INK,
  loadFonts,
  loadImage,
  MUTE,
  PAPER,
  QUOTE,
  RED,
  SANS,
  SHARE_HEIGHT as H,
  SHARE_WIDTH as W,
} from "./share-canvas";

export interface ShareQuoteData {
  question: string;
  quote: string;
  name: string;
  role: string;
  frameColor: string;
  portrait: string;
}

const X = 70;
const PHOTO = 540;

/** Вестникарска картичка: глава, въпрос, реплика, портрет и червен печат. */
export async function drawShareQuote(canvas: HTMLCanvasElement, data: ShareQuoteData) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  await loadFonts(
    [`900 90px ${DISPLAY}`, `italic 600 80px ${QUOTE}`, `700 36px ${SANS}`, `400 30px ${SANS}`],
    `${APP_NAME}${SHARE_STAMP}${data.question}${data.quote}${data.name}${data.role}`,
  );
  const portrait = await loadImage(data.portrait);
  const photoTop = H - PHOTO;

  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);

  // Глава
  ctx.fillStyle = INK;
  fitText(ctx, APP_NAME, (s) => `900 ${s}px ${DISPLAY}`, {
    width: W - 2 * X,
    height: 170,
    max: 164,
    min: 80,
    leading: 1,
  });
  ctx.fillText(APP_NAME, X - 4, 168);
  ctx.fillRect(X, 212, W - 2 * X, 8);
  ctx.fillRect(X, 226, W - 2 * X, 3);

  // Въпрос
  ctx.fillStyle = MUTE;
  const question = fitText(ctx, data.question, (s) => `700 ${s}px ${SANS}`, {
    width: W - 2 * X,
    height: 100,
    max: 38,
    min: 28,
    leading: 1.25,
  });
  let y = 284;
  for (const line of question.lines) {
    ctx.fillText(line, X, y);
    y += question.lineHeight;
  }

  // Реплика
  const top = y - question.lineHeight + 24;
  const space = photoTop - 50 - top;
  ctx.fillStyle = INK;
  const quote = fitText(ctx, `„${data.quote}“`, (s) => `italic 600 ${s}px ${QUOTE}`, {
    width: W - 2 * X,
    height: space,
    max: 104,
    min: 44,
    leading: 1.2,
  });
  y = top + (space - quote.lines.length * quote.lineHeight) / 2 + quote.size * 0.95;
  for (const line of quote.lines) {
    ctx.fillText(line, X, y);
    y += quote.lineHeight;
  }

  // Долната лента: портрет вляво, име вдясно
  ctx.fillStyle = INK;
  ctx.fillRect(0, photoTop, W, PHOTO);
  ctx.fillStyle = data.frameColor;
  ctx.fillRect(0, photoTop, PHOTO, PHOTO);
  if (portrait) {
    const side = Math.min(portrait.width, portrait.height);
    ctx.drawImage(portrait, (portrait.width - side) / 2, 0, side, side, 0, photoTop, PHOTO, PHOTO);
  }
  ctx.fillStyle = data.frameColor;
  ctx.fillRect(0, photoTop - 12, W, 12);

  const nameX = PHOTO + 44;
  const nameW = W - nameX - 44;
  ctx.fillStyle = "#FFFFFF";
  const name = fitText(ctx, data.name, (s) => `900 ${s}px ${DISPLAY}`, {
    width: nameW,
    height: 230,
    max: 116,
    min: 56,
    leading: 0.94,
  });
  y = photoTop + 40 + name.size * 0.82;
  for (const line of name.lines) {
    ctx.fillText(line, nameX, y);
    y += name.lineHeight;
  }
  ctx.fillStyle = "#B4BEDB";
  const role = fitText(ctx, data.role, (s) => `400 ${s}px ${SANS}`, {
    width: nameW,
    height: 90,
    max: 34,
    min: 26,
    leading: 1.25,
  });
  y = y - name.lineHeight + 56;
  for (const line of role.lines) {
    ctx.fillText(line, nameX, y);
    y += role.lineHeight;
  }

  // Печат
  ctx.save();
  ctx.translate(nameX + nameW / 2 - 6, H - 118);
  ctx.rotate(-0.075);
  ctx.font = `900 66px ${DISPLAY}`;
  ctx.textAlign = "center";
  const half = ctx.measureText(SHARE_STAMP).width / 2 + 24;
  ctx.fillStyle = PAPER;
  ctx.fillRect(-half - 5, -51, 2 * half + 10, 102);
  ctx.strokeStyle = RED;
  ctx.lineWidth = 7;
  ctx.strokeRect(-half + 3, -43, 2 * half - 6, 86);
  ctx.fillStyle = RED;
  ctx.fillText(SHARE_STAMP, 0, 23);
  ctx.restore();

  ctx.font = `400 25px ${SANS}`;
  ctx.fillStyle = "#B4BEDB";
  ctx.fillText("Сатира. Репликата е съчинена.", nameX, H - 26);
}
