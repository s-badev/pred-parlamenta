import type { Arena, FighterSpec } from "@/types/character";

import { createSynth } from "./audio/synth";
import { createStepper, startLoop } from "./core/loop";
import { createRng } from "./core/rng";
import type { MatchResult, Phase } from "./core/types";
import { createInput, listenKeyboard, type Input } from "./input/input";
import { createRenderer } from "./render/renderer";
import { loadSheet } from "./render/sprites";
import { loadArena } from "./render/world";
import { AI_LEVELS, createAi, type Difficulty } from "./sim/ai";
import { createMatch, stepMatch } from "./sim/match";

export type { Difficulty } from "./sim/ai";
export type { Control, MatchResult, Phase } from "./core/types";

export interface HudState {
  hp: readonly [number, number];
  meter: readonly [number, number];
  wins: readonly [number, number];
  seconds: number;
  round: number;
  phase: Phase;
  /** От коя страна на екрана лежи загубилият. */
  fallen: "left" | "right" | null;
}

export interface GameOptions {
  canvas: HTMLCanvasElement;
  arena: Arena;
  fighters: readonly [FighterSpec, FighterSpec];
  specialNames: readonly [string, string];
  difficulty: Difficulty;
  seed: number;
  calm: boolean;
  muted: boolean;
  onHud: (hud: HudState) => void;
  onPauseKey: () => void;
  onResult: (result: MatchResult) => void;
}

export interface Game {
  input: Input;
  setPaused: (paused: boolean) => void;
  setMuted: (muted: boolean) => void;
  destroy: () => void;
}

/** Единствената врата между React и играта. */
export async function createGame(options: GameOptions): Promise<Game> {
  const { canvas, fighters, calm } = options;
  const sprites = fighters.map(({ sprite }) => sprite);
  if (!sprites[0] || !sprites[1]) throw new Error("Героят няма кадри за арената");
  const [arena, left, right] = await Promise.all([
    loadArena(options.arena),
    loadSheet(sprites[0]),
    loadSheet(sprites[1]),
    document.fonts.load('900 58px "Sofia Sans Extra Condensed"', "ВЕТО"),
  ]);

  const rng = createRng(options.seed);
  const match = createMatch(options.arena, fighters, rng);
  const ai = createAi(AI_LEVELS[options.difficulty], 1, rng);
  const input = createInput();
  const synth = createSynth();
  synth.setMuted(options.muted);
  synth.unlock();
  const renderer = createRenderer({
    canvas,
    arena,
    sheets: [left, right],
    specialNames: options.specialNames,
    calm,
  });

  let paused = false;
  let lastHud = "";
  let sent = false;

  function report() {
    const [a, b] = match.bodies;
    const percent = (value: number) => (value > 0 ? Math.max(1, Math.round(value)) : 0);
    const hud: HudState = {
      hp: [percent(a.hp), percent(b.hp)],
      meter: [Math.floor(a.meter), Math.floor(b.meter)],
      wins: [a.wins, b.wins],
      seconds: Math.ceil(match.timeLeftMs / 1000),
      round: match.round,
      phase: match.phase,
      fallen: match.loser === null ? null : a.x < b.x === (match.loser === 0) ? "left" : "right",
    };
    const key = JSON.stringify(hud);
    if (key !== lastHud) {
      lastHud = key;
      options.onHud(hud);
    }
    if (match.result && match.phase === "over" && !sent) {
      sent = true;
      options.onResult(match.result);
    }
  }

  const advance = createStepper(() => {
    for (const event of stepMatch(match, [input.read(), ai(match)])) {
      renderer.onEvent(event, match);
      synth.play(event);
    }
  });

  const resize = () => {
    const density = Math.min(2, window.devicePixelRatio || 1);
    const { clientWidth, clientHeight } = canvas;
    canvas.width = Math.max(1, Math.round(clientWidth * density));
    canvas.height = Math.max(1, Math.round(clientHeight * density));
    renderer.draw(match, 1, 0);
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  report();

  const stopLoop = startLoop((delta) => {
    if (paused) return;
    const alpha = advance(delta);
    renderer.draw(match, alpha, delta);
    report();
  });
  const stopKeys = listenKeyboard(
    input,
    () => !paused && match.phase !== "over",
    options.onPauseKey,
  );

  return {
    input,
    setPaused(next) {
      paused = next;
      input.clear();
      if (!next) synth.unlock();
    },
    setMuted(next) {
      synth.setMuted(next);
      synth.unlock();
    },
    destroy() {
      stopLoop();
      stopKeys();
      observer.disconnect();
      synth.close();
    },
  };
}
