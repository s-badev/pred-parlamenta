import type { Body, GameEvent, Side } from "../core/types";
import { isCountering, type Match } from "../sim/match";
import { createEffects, drawJet, drawMutedMic, drawProjectile } from "./effects";
import { drawFighter, drawShadow, type LoadedSheet } from "./sprites";
import { drawTicker } from "./ticker";
import { drawWorld, type LoadedArena } from "./world";

const WORLD_HEIGHT = 600;
/** На широк екран HUD-ът стои върху небето: още малко място, за да не закрива знамето. */
const HEADROOM = 64;
/** По-широк кадър от това би показал края на фона. */
const MAX_WIDTH = 1750;
/** Колко място заема падналият зад стъпалата си. */
const LYING = 240;
const RED = "#c42b39";
const BLUE = "#2e4374";

const lerp = (from: number, to: number, t: number) => from + (to - from) * Math.min(1, t);

export interface RendererOptions {
  canvas: HTMLCanvasElement;
  arena: LoadedArena;
  sheets: readonly [LoadedSheet, LoadedSheet];
  specialNames: readonly [string, string];
  /** prefers-reduced-motion: без тресене, приближаване и проблясване. */
  calm: boolean;
}

export function createRenderer({ canvas, arena, sheets, specialNames, calm }: RendererOptions) {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Браузърът не поддържа canvas");
  const effects = createEffects(calm);
  const { floorY } = arena.arena;
  const looks = [0, 1].map(() => ({ squash: 0, flash: 0, x: 0, y: 0 }));
  let camera = 0;
  let zoom = 1;
  let punch = 0;
  let shake = 0;
  let time = 0;
  let banner: { text: string; age: number; life: number } | null = null;
  let mutedAge = -1;

  function onEvent(event: GameEvent, match: Match) {
    const body = (side: Side) => match.bodies[side];
    switch (event.type) {
      case "round":
        effects.clear();
        mutedAge = -1;
        banner = { text: `РУНД ${event.round}`, age: 0, life: 1.4 };
        break;
      case "fight":
        banner = { text: "ИМАТЕ ДУМАТА!", age: 0, life: 0.8 };
        break;
      case "jump":
        looks[event.side]!.squash = -0.1;
        effects.dust(body(event.side).x, floorY, 5);
        break;
      case "land":
        looks[event.side]!.squash = 0.13;
        effects.dust(body(event.side).x, floorY, 8);
        break;
      case "special": {
        const { x } = body(event.side);
        punch = 1;
        effects.callout(specialNames[event.side].toLocaleUpperCase("bg"), x, 190, RED, 1.2);
        break;
      }
      case "hit": {
        const heavy = event.kind !== "punch";
        const target = body(event.by === 0 ? 1 : 0);
        effects.impact(event.x, floorY - event.y, false, heavy);
        effects.dust(target.x, floorY, heavy ? 8 : 4);
        looks[target.side]!.flash = 1;
        shake = event.kind === "special" ? 15 : heavy ? 8 : 3;
        if (event.combo === 3 && event.kind !== "special")
          effects.callout("ПОПРАВКА!", target.x, 235, RED);
        if (event.combo >= 4) effects.callout("НЯМА КВОРУМ!", target.x, 235, RED);
        break;
      }
      case "block":
        effects.impact(event.x, floorY - event.y, true, false);
        effects.callout("ВЕТО!", body(event.by === 0 ? 1 : 0).x, 235, BLUE);
        shake = 3;
        break;
      case "counter":
        effects.ring(event.x, floorY - event.y, "#fff");
        effects.callout("ПРОЦЕДУРА!", body(event.by).x, 235, BLUE);
        punch = 1;
        break;
      case "ko":
        shake = 16;
        punch = 1;
        effects.papers(body(event.side).x, floorY, 14);
        break;
      case "finisher": {
        const loser = body(event.winner === 0 ? 1 : 0);
        effects.papers(loser.x, floorY, 46);
        mutedAge = 0;
        break;
      }
      default:
        break;
    }
  }

  function draw(match: Match, alpha: number, deltaMs: number) {
    const dt = Math.min(0.05, deltaMs / 1000);
    time += dt;
    const frozen = match.freezeMs > 0;
    effects.step(frozen ? dt * 0.15 : dt, floorY);
    shake *= Math.pow(0.0009, dt);
    if (match.phase !== "finisher") punch = Math.max(0, punch - dt * 2.2);

    // Плавно положение между две стъпки на симулацията
    match.bodies.forEach((body, side) => {
      const look = looks[side]!;
      const jumped = Math.abs(body.x - look.x) > 120;
      look.x = jumped ? body.x : lerp(look.x, body.x, 0.55 + alpha * 0.45);
      look.y = lerp(look.y, body.y, 0.6 + alpha * 0.4);
      look.squash = lerp(look.squash, 0, dt * 11);
      look.flash = Math.max(0, look.flash - dt * 6);
    });

    const headroom = canvas.width > canvas.height * 1.3 ? HEADROOM : 0;
    const scale = Math.max(canvas.height / (WORLD_HEIGHT + headroom), canvas.width / MAX_WIDTH);
    const width = canvas.width / scale;
    const [a, b] = match.bodies;
    // Падналият лежи назад от мястото си: камерата брои и тялото му.
    const edge = (body: Body) =>
      looks[body.side]!.x - (match.loser === body.side ? body.facing * LYING : 0);
    const left = Math.min(edge(a), edge(b));
    const right = Math.max(edge(a), edge(b));
    // На тесен екран камерата се отдръпва, за да се виждат и двамата.
    const fit = Math.min(1, width / (right - left + (match.loser === null ? 230 : 190)));
    const target = fit * (1 + (calm || match.loser !== null ? 0 : punch * 0.1));
    zoom = lerp(zoom, target, dt * 9);
    // Докъдето стига подът: предният му ред се мести с около 1.21 от камерата.
    const floorEdge = -arena.arena.floor.x;
    const limit = Math.max(0, Math.min(620, (floorEdge - width / zoom / 2) / 1.21));
    const middle = (left + right) / 2;
    camera = lerp(camera, Math.max(-limit, Math.min(limit, middle)), dt * 7);

    ctx!.setTransform(scale, 0, 0, scale, canvas.width / 2, canvas.height - WORLD_HEIGHT * scale);
    ctx!.save();
    if (!calm) ctx!.translate(Math.sin(time * 91) * shake, Math.cos(time * 77) * shake * 0.6);
    const pivot = floorY + 10;
    ctx!.translate(0, pivot);
    ctx!.scale(zoom, zoom);
    ctx!.translate(0, -pivot);
    const half = width / zoom / 2;

    drawWorld(ctx!, arena, camera, time, calm);

    // Нападателят е отпред; падналият винаги е отзад.
    const attacking = (state: string) => ["punch", "kick", "special", "victory"].includes(state);
    const order = attacking(b.state) || a.state === "ko" ? [a, b] : [b, a];
    for (const body of order) {
      const look = looks[body.side]!;
      ctx!.save();
      ctx!.translate(look.x - camera, floorY);
      drawShadow(ctx!, look.y, body.state === "ko" ? Math.min(1, body.t / 420) : 0);
      ctx!.translate(0, -look.y);
      if (body.state === "special" && body.spec.special.effect === "jet") {
        const { startupMs, activeMs } = body.spec.special;
        const progress = (body.t - startupMs) / (activeMs + 160);
        if (progress > 0 && progress < 1) drawJet(ctx!, body.facing, progress);
      }
      if (isCountering(body)) {
        ctx!.strokeStyle = "#fff";
        for (let i = 0; i < 3; i++) {
          const ring = (time * 1.8 + i / 3) % 1;
          ctx!.globalAlpha = 1 - ring;
          ctx!.lineWidth = 5;
          ctx!.beginPath();
          ctx!.arc(body.facing * 20, -150, 60 + ring * 90, 0, Math.PI * 2);
          ctx!.stroke();
        }
        ctx!.globalAlpha = 1;
      }
      drawFighter(
        ctx!,
        sheets[body.side],
        body,
        time,
        calm ? 0 : look.squash,
        calm ? 0 : look.flash,
      );
      ctx!.restore();
    }
    for (const shot of match.projectiles) {
      ctx!.save();
      ctx!.translate(shot.x - camera, floorY - shot.y - shot.h / 2);
      drawProjectile(ctx!, shot, time);
      ctx!.restore();
    }
    effects.draw(ctx!, camera);
    if (mutedAge >= 0 && match.loser !== null) {
      mutedAge += dt;
      const loser = match.bodies[match.loser];
      ctx!.save();
      ctx!.translate(looks[loser.side]!.x - camera - loser.facing * 130, floorY - 118);
      drawMutedMic(ctx!, mutedAge, calm);
      ctx!.restore();
    }
    effects.drawCallouts(ctx!, camera, half);
    ctx!.restore();

    for (const feature of arena.arena.features) {
      if (feature.kind === "ticker") {
        // Буквите не падат под 13 CSS пиксела.
        const density = canvas.width / (canvas.clientWidth || canvas.width);
        const readable = Math.max(1, (13 * density) / (19 * scale));
        drawTicker(ctx!, feature.lines, {
          width,
          bottom: WORLD_HEIGHT,
          time,
          calm,
          zoom: readable,
        });
      }
    }

    if (banner) {
      banner.age += dt;
      if (banner.age > banner.life) banner = null;
      else drawBanner(banner, width);
    }
  }

  function drawBanner({ text, age, life }: NonNullable<typeof banner>, width: number) {
    const c = ctx!;
    const pop = calm ? 1 : 1.35 - 0.35 * Math.min(1, age * 7);
    c.save();
    c.font = '900 118px "Sofia Sans Extra Condensed", "Arial Narrow", sans-serif';
    c.textAlign = "center";
    const half = c.measureText(text).width / 2 + 34;
    const fit = Math.min(1, (width / 2 - 14) / half);
    c.translate(0, 330);
    c.scale(pop * fit, pop * fit);
    c.globalAlpha = Math.min(1, (life - age) * 7);
    c.fillStyle = "#0d1732";
    c.fillRect(-half - 6, -100, half * 2 + 12, 134);
    c.fillStyle = "#e9eef6";
    c.fillRect(-half, -94, half * 2, 122);
    c.fillStyle = "#0d1732";
    c.fillText(text, 0, 5);
    c.restore();
  }

  return { onEvent, draw };
}
export type Renderer = ReturnType<typeof createRenderer>;
