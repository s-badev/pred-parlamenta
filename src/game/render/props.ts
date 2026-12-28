/**
 * Реквизитът на снарядите и вълните. ctx е в центъра на снаряда, снарядът лети надясно
 * (наляво се обръща, затова тук няма букви). Вълните стъпват на y = 33, колкото е полувисочината им.
 */

export const INK = "#0b0e15";

export function box(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  radius = 4,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();
}

function disc(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();
}

function line(ctx: CanvasRenderingContext2D, color: string, width: number, ...points: number[]) {
  ctx.beginPath();
  ctx.moveTo(points[0]!, points[1]!);
  for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i]!, points[i + 1]!);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.stroke();
}

type Draw = (ctx: CanvasRenderingContext2D, time: number) => void;

export const PROPS: Readonly<Record<string, Draw>> = {
  /** Роботът на Гражданина */
  robot(ctx, time) {
    for (let i = 1; i < 5; i++) {
      ctx.globalAlpha = 0.32 - i * 0.06;
      ctx.fillStyle = "#8db9de";
      ctx.beginPath();
      ctx.ellipse(-24 - i * 22, 0, 26 - i * 3, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.translate(0, Math.sin(time * 16) * 4);
    line(ctx, INK, 4, 0, -26, 0, -40);
    box(ctx, -5, -46, 10, 10, "#c93838", 5);
    box(ctx, -30, -26, 60, 46, "#c3cad4", 10);
    box(ctx, -20, -17, 44, 24, "#10131a", 6);
    ctx.fillStyle = "#8db9de";
    ctx.fillRect(-8, -11, 8, 12);
    ctx.fillRect(9, -11, 8, 12);
    box(ctx, -14, 20, 28, 14, "#2b5b84", 4);
  },

  /** Бюджетен дефицит: графика, която пада надолу */
  deficit(ctx, time) {
    [66, 50, 58, 34, 40, 18].forEach((height, i) => {
      const bar = height * (0.85 + Math.sin(time * 26 + i) * 0.15);
      box(ctx, -46 + i * 15, 33 - bar, 13, bar, i % 2 ? "#c93838" : "#8a1f1f", 1);
    });
    line(ctx, "#fff", 5, -44, -44, -14, -20, 4, -30, 44, 10);
    line(ctx, "#fff", 5, 44, -8, 44, 10, 27, 8);
  },

  /** PowerPoint лазер: слайд с лъч пред него */
  slide(ctx, time) {
    line(ctx, "#c93838", 8, -96, 0, 58, 0);
    line(ctx, "#fff", 3, -96, 0, 58, 0);
    box(ctx, -36, -30, 66, 50, "#f2f0ea", 4);
    box(ctx, -28, -20, 34, 6, "#2b5b84", 1);
    [12, 20, 28].forEach((h, i) => box(ctx, -26 + i * 15, 12 - h, 10, h, "#1e6b52", 1));
    disc(ctx, 58, 0, 7 + Math.sin(time * 30) * 2, "#c93838");
  },

  /** Звукова вълна: дъги една след друга */
  sound(ctx, time) {
    for (let i = 0; i < 4; i++) {
      ctx.globalAlpha = 1 - i * 0.2;
      const r = 40 - i * 4 + Math.sin(time * 24 - i) * 3;
      for (const [color, width] of [
        [INK, 11],
        [i % 2 ? "#8db9de" : "#fff", 6],
      ] as const) {
        ctx.beginPath();
        ctx.arc(-i * 24, 0, r, -0.95, 0.95);
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  },

  /** ТВ лъч от дивана: телевизор с антени и сноп светлина */
  tvbeam(ctx, time) {
    ctx.globalAlpha = 0.4 + Math.sin(time * 20) * 0.12;
    ctx.fillStyle = "#c3a6ee";
    ctx.beginPath();
    ctx.moveTo(-24, 0);
    ctx.lineTo(-110, -30);
    ctx.lineTo(-110, 30);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    line(ctx, INK, 4, -12, -46, 2, -26, 20, -44);
    box(ctx, -32, -28, 66, 52, "#6a4c93", 9);
    box(ctx, -24, -20, 40, 36, "#dbe9f5", 5);
    for (let y = -14; y < 14; y += 8) line(ctx, "#8db9de", 2, -20, y, 12, y);
    disc(ctx, 25, -10, 4, "#c3cad4");
    disc(ctx, 25, 6, 4, "#c3cad4");
  },

  /** Химична реакция: колба с мехурчета */
  flask(ctx, time) {
    for (let i = 0; i < 4; i++) {
      const age = (time * 1.6 + i / 4) % 1;
      ctx.globalAlpha = 1 - age;
      disc(ctx, -18 - age * 70, -20 - Math.sin(i * 2 + age * 5) * 14, 5 + i, "#6fe0b4");
    }
    ctx.globalAlpha = 1;
    ctx.rotate(Math.sin(time * 9) * 0.25 + 0.5);
    box(ctx, -8, -38, 16, 24, "#dbe9f5", 3);
    ctx.beginPath();
    ctx.moveTo(-8, -16);
    ctx.lineTo(-30, 26);
    ctx.lineTo(30, 26);
    ctx.lineTo(8, -16);
    ctx.closePath();
    ctx.fillStyle = "#dbe9f5";
    ctx.fill();
    ctx.stroke();
    box(ctx, -23, 6, 46, 18, "#2f9e7d", 4);
  },

  /** Вирусен статус: балонче с вдигнат палец */
  status(ctx, time) {
    ctx.scale(1 + Math.sin(time * 14) * 0.05, 1 + Math.sin(time * 14) * 0.05);
    ctx.beginPath();
    ctx.moveTo(-22, 18);
    ctx.lineTo(-36, 34);
    ctx.lineTo(-6, 22);
    ctx.fillStyle = "#3b5fb0";
    ctx.fill();
    box(ctx, -36, -30, 72, 54, "#3b5fb0", 14);
    box(ctx, -22, -4, 10, 22, "#fff", 2);
    box(ctx, -9, -6, 30, 24, "#fff", 7);
    box(ctx, -5, -23, 12, 24, "#fff", 6);
    disc(ctx, 34, -28, 11, "#c93838");
  },

  /** Пътна карта 2030: сгъната карта с маршрут */
  roadmap(ctx, time) {
    ctx.rotate(Math.sin(time * 11) * 0.14);
    [-36, -12, 12].forEach((x, i) =>
      box(ctx, x, -30 + (i % 2) * 6, 24, 56, i % 2 ? "#d9e6df" : "#f2f0ea", 1),
    );
    ctx.setLineDash([7, 6]);
    line(ctx, "#1e6b52", 4, -30, 14, -12, -6, 6, 8, 24, -14);
    ctx.setLineDash([]);
    disc(ctx, 24, -18, 7, "#c93838");
  },

  /** Асфалтов валяк */
  roller(ctx, time) {
    line(ctx, INK, 9, -48, -34, -4, 6);
    box(ctx, -54, -30, 36, 30, "#4f5b6b", 6);
    disc(ctx, -36, 16, 17, "#2a303c");
    disc(ctx, 14, 2, 31, "#8a94a6");
    for (let i = 0; i < 3; i++) {
      const a = time * 9 + (i * Math.PI * 2) / 3;
      line(ctx, INK, 3, 14, 2, 14 + Math.cos(a) * 27, 2 + Math.sin(a) * 27);
    }
    disc(ctx, 14, 2, 7, "#c3cad4");
  },

  /** Тежката дума: балонче с тежест, което влачи по земята */
  weight(ctx, time) {
    for (let i = 0; i < 3; i++) line(ctx, "#fff", 4, -44 - i * 10, 30, -56 - i * 14, 20 - i * 8);
    ctx.translate(0, -Math.abs(Math.sin(time * 14)) * 7);
    line(ctx, INK, 12, -14, -20, -10, -34, 10, -34, 14, -20);
    line(ctx, "#c3cad4", 5, -14, -20, -10, -34, 10, -34, 14, -20);
    ctx.beginPath();
    ctx.moveTo(-26, -20);
    ctx.lineTo(26, -20);
    ctx.lineTo(42, 33);
    ctx.lineTo(-42, 33);
    ctx.closePath();
    ctx.fillStyle = "#3a4150";
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.stroke();
    box(ctx, -18, -4, 36, 24, "#f2f0ea", 8);
    for (const x of [-9, 0, 9]) disc(ctx, x, 8, 2.5, INK);
  },

  /** Ураган от трибуната */
  storm(ctx, time) {
    for (let i = 0; i < 6; i++) {
      const y = 28 - i * 13;
      const w = 12 + i * 8;
      const sway = Math.sin(time * 18 + i) * 6;
      for (const [color, width] of [
        [INK, 10],
        [i % 2 ? "#c3cad4" : "#fff", 6],
      ] as const) {
        ctx.beginPath();
        ctx.ellipse(sway, y, w, 7, 0, 0.3, Math.PI * 1.85);
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.stroke();
      }
    }
  },
};
