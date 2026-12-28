import type { Projectile } from "../core/types";
import { box, INK, PROPS } from "./props";
import { star } from "./world";

const FONT = '"Sofia Sans Extra Condensed", "Arial Narrow", sans-serif';

type Particle = {
  kind: "spark" | "star" | "dust" | "paper" | "ring" | "streak";
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  color: string;
  spin: number;
  turn: number;
  /** Колко под линията на стъпалата ляга листът. */
  rest: number;
};

type Callout = { text: string; x: number; y: number; color: string; age: number; life: number };

const rand = (from: number, to: number) => from + Math.random() * (to - from);

/** Всичко, което не влияе на мача: искри, прах, листа, надписи. Затова ползва Math.random. */
export function createEffects(calm: boolean) {
  let particles: Particle[] = [];
  let callouts: Callout[] = [];

  const add = (particle: Partial<Particle> & Pick<Particle, "kind" | "x" | "y" | "max">) =>
    particles.push({
      vx: 0,
      vy: 0,
      life: particle.max,
      color: "#fff",
      spin: 0,
      turn: 0,
      rest: rand(-28, 46),
      ...particle,
    });

  return {
    impact(x: number, y: number, blocked: boolean, heavy: boolean) {
      const color = blocked ? "#8db9de" : "#fff";
      add({ kind: "star", x, y, max: 0.15, color, turn: rand(0, 1), spin: heavy ? 74 : 52 });
      const count = (blocked ? 8 : heavy ? 22 : 14) * (calm ? 0.4 : 1);
      for (let i = 0; i < count; i++) {
        const angle = rand(0, Math.PI * 2);
        const speed = rand(170, heavy ? 760 : 560);
        add({
          kind: "spark",
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          max: rand(0.22, 0.42),
          color: blocked ? "#8db9de" : i % 3 ? "#fff" : "#f3efb8",
        });
      }
    },
    dust(x: number, y: number, count: number) {
      for (let i = 0; i < count; i++) {
        add({
          kind: "dust",
          x: x + rand(-28, 28),
          y: y - 3,
          vx: rand(-85, 85),
          vy: rand(-70, -15),
          max: rand(0.35, 0.6),
          color: "#dad48e",
        });
      }
    },
    ring(x: number, y: number, color: string) {
      for (let i = 0; i < 3; i++) add({ kind: "ring", x, y, max: 0.35 + i * 0.14, color });
    },
    streak(x: number, y: number, facing: number) {
      add({ kind: "streak", x, y, max: 0.3, color: "#dcebf5", turn: facing });
    },
    /** Проектозаконите хвърчат: финишърът. */
    papers(x: number, y: number, count: number) {
      for (let i = 0; i < (calm ? count / 3 : count); i++) {
        add({
          kind: "paper",
          x: x + rand(-40, 40),
          y: y - rand(60, 160),
          vx: rand(-330, 330),
          vy: rand(-760, -260),
          max: rand(3.4, 5),
          turn: rand(0, 6),
          spin: rand(-6, 6),
          color: i % 6 === 0 ? "#c93838" : i % 8 === 0 ? "#2b5b84" : "#f2f0ea",
        });
      }
    },
    callout(text: string, x: number, y: number, color: string, life = 0.95) {
      callouts = callouts.filter((other) => Math.abs(other.x - x) > 500);
      callouts.push({ text, x, y, color, age: 0, life });
    },
    clear() {
      particles = [];
      callouts = [];
    },
    step(dt: number, floorY: number) {
      for (const p of particles) {
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.kind === "spark") p.vy += 900 * dt;
        if (p.kind === "paper") {
          p.vy = Math.min(230, p.vy + 640 * dt);
          p.vx *= Math.pow(0.55, dt);
          p.turn += p.spin * dt;
          if (p.y > floorY + p.rest)
            Object.assign(p, { y: floorY + p.rest, vx: 0, vy: 0, spin: 0 });
        }
      }
      particles = particles.filter(({ life }) => life > 0);
      for (const callout of callouts) callout.age += dt;
      callouts = callouts.filter(({ age, life }) => age < life);
    },
    draw(ctx: CanvasRenderingContext2D, camera: number) {
      for (const p of particles) {
        const left = p.life / p.max;
        ctx.save();
        ctx.translate(p.x - camera, p.y);
        ctx.fillStyle = ctx.strokeStyle = p.color;
        if (p.kind === "spark") {
          ctx.lineWidth = 4.5 * left;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(-p.vx * 0.045, -p.vy * 0.045);
          ctx.stroke();
        } else if (p.kind === "star") {
          ctx.rotate(p.turn);
          star(ctx, 0, 0, p.spin * (1.25 - left * 0.35), p.spin * 0.3);
          ctx.fill();
          ctx.strokeStyle = INK;
          ctx.lineWidth = 3;
          ctx.stroke();
        } else if (p.kind === "dust") {
          ctx.globalAlpha = left * 0.7;
          ctx.beginPath();
          ctx.arc(0, 0, 5 + (1 - left) * 14, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === "ring") {
          ctx.globalAlpha = left;
          ctx.lineWidth = 7 * left + 1;
          ctx.beginPath();
          ctx.arc(0, 0, 30 + (1 - left) * 120, 0, Math.PI * 2);
          ctx.stroke();
        } else if (p.kind === "streak") {
          ctx.globalAlpha = left * 0.75;
          ctx.beginPath();
          ctx.ellipse(-14 * p.turn, 30, 9 * left + 3, 54, -0.25 * p.turn, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.rotate(p.turn);
          ctx.scale(1, p.spin ? 0.35 + 0.65 * Math.abs(Math.cos(p.turn * 1.7)) : 0.5);
          ctx.globalAlpha = Math.min(1, p.life * 2);
          ctx.fillRect(-15, -20, 30, 40);
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2;
          ctx.strokeRect(-15, -20, 30, 40);
          if (p.color === "#f2f0ea") {
            ctx.fillStyle = "#535a66";
            for (let i = 0; i < 4; i++) ctx.fillRect(-10, -13 + i * 7, i === 3 ? 10 : 20, 2.4);
          }
        }
        ctx.restore();
      }
    },
    /** Надписите са отделно, за да стоят над всичко и да не излизат от кадъра. */
    drawCallouts(ctx: CanvasRenderingContext2D, camera: number, halfWidth: number) {
      for (const { text, x, y, color, age, life } of callouts) {
        const pop = calm ? 1 : 1.5 - 0.5 * Math.min(1, age * 9);
        ctx.save();
        ctx.font = `900 58px ${FONT}`;
        ctx.textAlign = "center";
        const half = ctx.measureText(text).width / 2 + 16;
        const fit = Math.min(1, (halfWidth - 12) / half);
        const limit = Math.max(0, halfWidth - half * fit - 8);
        ctx.translate(Math.min(limit, Math.max(-limit, x - camera)), y - age * 10);
        ctx.rotate(-0.06);
        ctx.scale(pop * fit, pop * fit);
        ctx.globalAlpha = Math.min(1, (life - age) * 6);
        ctx.fillStyle = INK;
        ctx.fillRect(-half - 3, -49, half * 2 + 6, 64);
        ctx.fillStyle = color;
        ctx.fillRect(-half, -46, half * 2, 58);
        ctx.fillStyle = "#fff";
        ctx.fillText(text, 0, 2);
        ctx.restore();
      }
    },
  };
}
export type Effects = ReturnType<typeof createEffects>;

export function drawProjectile(ctx: CanvasRenderingContext2D, shot: Projectile, time: number) {
  ctx.save();
  ctx.scale(Math.sign(shot.vx), 1);
  PROPS[shot.effect]?.(ctx, time);
  ctx.restore();
}

/** Изтребителят, който минава през ъперкъта. */
export function drawJet(ctx: CanvasRenderingContext2D, facing: number, progress: number) {
  ctx.save();
  ctx.translate(facing * (30 + progress * 130), -120 - progress * 270);
  ctx.scale(facing * 1.5, 1.5);
  ctx.rotate(-1.05);
  ctx.globalAlpha = Math.min(1, (1 - progress) * 4);
  ctx.fillStyle = "rgba(220, 235, 245, 0.65)";
  ctx.fillRect(-120, -3, 90, 6);
  ctx.beginPath();
  ctx.moveTo(34, 0);
  ctx.bezierCurveTo(22, -7, 4, -7, -22, -5);
  ctx.lineTo(-30, -16);
  ctx.lineTo(-34, -16);
  ctx.lineTo(-30, 3);
  ctx.lineTo(-8, 5);
  ctx.lineTo(-18, 20);
  ctx.lineTo(-10, 20);
  ctx.lineTo(8, 5);
  ctx.closePath();
  ctx.fillStyle = "#aeb6c4";
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.restore();
}

/** Изключеният микрофон над падналия. */
export function drawMutedMic(ctx: CanvasRenderingContext2D, age: number, calm: boolean) {
  const grow = calm ? 1 : Math.min(1, age * 5);
  ctx.save();
  ctx.scale(grow, grow);
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.fillStyle = "#f2f0ea";
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();
  box(ctx, -8, -22, 16, 26, "#535a66", 8);
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.arc(0, -4, 14, 0.1, Math.PI - 0.1);
  ctx.moveTo(0, 10);
  ctx.lineTo(0, 20);
  ctx.moveTo(-8, 20);
  ctx.lineTo(8, 20);
  ctx.stroke();
  ctx.strokeStyle = "#c93838";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-21, -21);
  ctx.lineTo(21, 21);
  ctx.stroke();
  ctx.restore();
}
