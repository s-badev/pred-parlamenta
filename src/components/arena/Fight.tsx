import { ArrowRight, Pause, Play, RotateCcw, Share2, Users } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { Switch } from "@/components/Switch";
import { getArena } from "@/data/arenas";
import { CITIZEN_FINISHER, FINISHER } from "@/data/texts";
import type { Game, HudState, MatchResult } from "@/game";
import { seconds } from "@/lib/share-victory";
import { readFlag, writeFlag } from "@/lib/storage";

import type { Setup } from "./FighterSelect";
import { Hud } from "./Hud";
import { Pads } from "./Pads";

const RETRO_KEY = "parlament_retro";
const MUTED_KEY = "parlament_muted";
/** Печатът идва, след като падналият е стъпил на земята. */
const STAMP_MS = 750;

const opening: HudState = {
  hp: [100, 100],
  meter: [0, 0],
  wins: [0, 0],
  seconds: 60,
  round: 1,
  phase: "intro",
  fallen: null,
};

export function Fight({
  setup,
  ladder,
  onResult,
  onRematch,
  onLeave,
  onShare,
}: {
  setup: Setup;
  /** Само в „Кула на мандата“: кое стъпало е и накъде води краят на мача. */
  ladder?: { step: number; total: number; onContinue: () => void } | undefined;
  onResult: (result: MatchResult) => void;
  onRematch: () => void;
  onLeave: () => void;
  onShare: (result: MatchResult) => void;
}) {
  const { player, rival, difficulty } = setup;
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [game, setGame] = useState<Game | null>(null);
  const [failed, setFailed] = useState(false);
  const [hud, setHud] = useState(opening);
  const [result, setResult] = useState<MatchResult | null>(null);
  const [stamped, setStamped] = useState(false);
  const [paused, setPaused] = useState(false);
  const [retro, setRetro] = useState(() => readFlag(RETRO_KEY));
  const [muted, setMuted] = useState(() => readFlag(MUTED_KEY));
  const initiallyMuted = useRef(muted);
  const arena = getArena(setup.arenaId);
  const report = useRef(onResult);
  useEffect(() => {
    report.current = onResult;
  });

  useEffect(() => {
    let live = true;
    let running: Game | null = null;
    const element = canvas.current;
    if (!element || !player.fighter || !rival.fighter) return;
    const fighters = [player.fighter, rival.fighter] as const;
    // Енджинът се тегли чак тук: чатът и дебатът не го плащат.
    import("@/game")
      .then(({ createGame }) =>
        createGame({
          canvas: element,
          arena,
          fighters,
          specialNames: [player.specialName, rival.specialName],
          difficulty,
          seed: Date.now(),
          calm: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
          muted: initiallyMuted.current,
          onHud: setHud,
          onPauseKey: () => setPaused((now) => !now),
          onResult: (outcome) => {
            setResult(outcome);
            report.current(outcome);
          },
        }),
      )
      .then((created) => {
        if (!live) return created.destroy();
        running = created;
        setGame(created);
      })
      .catch((error: unknown) => {
        console.error(error);
        if (live) setFailed(true);
      });
    stage.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
    return () => {
      live = false;
      running?.destroy();
    };
  }, [player, rival, difficulty, arena]);

  useEffect(() => game?.setPaused(paused), [game, paused]);
  useEffect(() => game?.setMuted(muted), [game, muted]);

  useEffect(() => {
    const onHide = () => {
      if (document.hidden) setPaused(true);
    };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, []);

  const finishing = hud.phase === "finisher" || hud.phase === "over";
  useEffect(() => {
    if (!finishing) return;
    const timer = setTimeout(() => setStamped(true), STAMP_MS);
    return () => clearTimeout(timer);
  }, [finishing]);

  const resume = useCallback(() => {
    setPaused(false);
    stage.current?.focus({ preventScroll: true });
  }, []);

  const lost = finishing && hud.wins[1] > hud.wins[0];
  const stamp = lost && player.team === "citizen" ? CITIZEN_FINISHER : FINISHER;

  return (
    <section
      className="fight on-dark"
      data-over={result !== null}
      data-busy={paused || finishing}
      aria-label="Мач"
    >
      <Hud hud={hud} heroes={[player, rival]} timerLabel={arena.timerLabel} />
      <div
        ref={stage}
        className="stage"
        data-retro={retro}
        tabIndex={-1}
        aria-label={`Арена ${arena.name}: ${player.name} срещу ${rival.name}`}
        role="group"
      >
        <canvas ref={canvas} aria-hidden="true" />
        {!game && !failed ? (
          <p role="status" className="cover text-2xl font-bold">
            Залата се пълни…
          </p>
        ) : null}
        {failed ? (
          <div role="alert" className="cover">
            <p className="text-xl font-bold">Арената не се зареди. Провери връзката.</p>
            {/* Неуспешният import() остава кеширан, а след деплой старите файлове ги няма:
                помага само презареждане. */}
            <button
              type="button"
              className="btn btn-fight"
              onClick={() => window.location.reload()}
            >
              Опитай пак
            </button>
          </div>
        ) : null}
        {stamped ? (
          <p className="stamp" data-side={hud.fallen} data-long={stamp.length > 9} role="status">
            {stamp}
          </p>
        ) : null}
        {paused && !result ? (
          <div className="cover">
            <h2 className="text-[clamp(56px,9vw,120px)]">Почивка</h2>
            <div className="flex flex-wrap justify-center gap-3.5">
              <button type="button" className="btn btn-primary" onClick={resume}>
                <Play aria-hidden="true" />
                Продължи
              </button>
              <button type="button" className="btn btn-second" onClick={onLeave}>
                <Users aria-hidden="true" />
                {ladder ? "Откажи се от кулата" : "Смени героите"}
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {result ? (
        <div className="deck">
          <div className="wrap deck-result">
            <div role="status">
              <h2 className="text-[clamp(34px,4.4vw,60px)]">
                {result.winner === 0 ? `${player.name} печели` : `${rival.name} печели. Този път.`}
              </h2>
              <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-2 sm:gap-x-8">
                {[
                  ["Чисто време", `${seconds(result.durationMs)} сек.`],
                  ["Оставащ рейтинг", `${result.ratingLeft}%`],
                  ["Най-дълго комбо", `${result.bestCombo}`],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-mute-dark">{label}</dt>
                    <dd className="font-display text-4xl leading-none font-black">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="deck-buttons">
              {ladder ? (
                <button type="button" className="btn btn-primary" onClick={ladder.onContinue}>
                  <ArrowRight aria-hidden="true" />
                  {result.winner !== 0
                    ? "Опитай стъпалото пак"
                    : ladder.step + 1 < ladder.total
                      ? `Към стъпало ${ladder.step + 2}`
                      : "Виж резултата"}
                </button>
              ) : (
                <>
                  {result.winner === 0 ? (
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => onShare(result)}
                    >
                      <Share2 aria-hidden="true" />
                      Сподели победата
                    </button>
                  ) : null}
                  <button type="button" className="btn btn-fight" onClick={onRematch}>
                    <RotateCcw aria-hidden="true" />
                    Нов мач
                  </button>
                </>
              )}
              <button type="button" className="btn btn-second" onClick={onLeave}>
                <Users aria-hidden="true" />
                {ladder ? "Откажи се" : "Смени героите"}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="deck">
          <div className="wrap deck-play">
            <Pads game={game} ready={hud.meter[0] >= 100} />
            <div className="opts">
              <Switch
                label="Ретро филтър"
                checked={retro}
                onChange={(on) => {
                  setRetro(on);
                  writeFlag(RETRO_KEY, on);
                }}
              />
              <Switch
                label="Звук"
                checked={!muted}
                onChange={(on) => {
                  setMuted(!on);
                  writeFlag(MUTED_KEY, !on);
                }}
              />
              <button
                type="button"
                className="btn btn-second"
                onClick={() => (paused ? resume() : setPaused(true))}
              >
                {paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
                {paused ? "Продължи" : "Пауза"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
