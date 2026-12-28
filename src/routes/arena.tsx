import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, RotateCcw, Swords } from "lucide-react";
import { useCallback, useMemo, useState } from "react";

import { AppShell, PageTitle } from "@/components/AppShell";
import { Fight } from "@/components/arena/Fight";
import { FighterSelect, readyPoliticians, type Setup } from "@/components/arena/FighterSelect";
import { LadderSteps } from "@/components/arena/LadderSteps";
import { ShareCard } from "@/components/ShareCard";
import { EmptyState } from "@/components/states";
import { citizen } from "@/data/people";
import { getPolitician, shortName } from "@/data/politicians";
import { ARENA_NAME } from "@/data/texts";
import type { MatchResult } from "@/game";
import { createRng } from "@/game/core/rng";
import { newId } from "@/lib/device";
import {
  asBoss,
  buildLadder,
  clock,
  isComplete,
  matchPoints,
  recordMatch,
  runStats,
  startRun,
  type Run,
  type Step,
} from "@/lib/ladder";
import { saveResult, type ResultEntry } from "@/lib/results";
import { arenaSearch } from "@/lib/search";
import { pageHead } from "@/lib/seo";
import { drawVictory, victoryLine, type VictoryData } from "@/lib/share-victory";

export const Route = createFileRoute("/arena")({
  validateSearch: arenaSearch,
  head: () =>
    pageHead(
      ARENA_NAME,
      "Гражданин срещу политик или политик срещу политик. Най-лошото е оставка.",
    ),
  component: Arena,
});

type Screen =
  | { name: "select" }
  | { name: "fight"; match: number }
  | { name: "climb" }
  | { name: "summary" }
  | { name: "share"; result: MatchResult };

function Arena() {
  const { opponent } = Route.useSearch();
  // Нов противник в адреса започва избора отначало.
  return <ArenaScreens key={opponent ?? ""} opponent={opponent} />;
}

function ArenaScreens({ opponent }: { opponent: string | undefined }) {
  const asked = getPolitician(opponent);
  const first = readyPoliticians.find(({ id }) => id === opponent) ?? readyPoliticians[0];
  const [setup, setSetup] = useState<Setup | null>(() =>
    first
      ? {
          game: "quick",
          arenaId: "pavetata",
          mode: "citizen",
          player: citizen,
          rival: first,
          difficulty: "obshtinski",
        }
      : null,
  );
  const [screen, show] = useState<Screen>({ name: "select" });
  const [run, setRun] = useState<Run | null>(null);
  const [seed, setSeed] = useState(() => Date.now());
  const queryClient = useQueryClient();
  const setScreen = (next: Screen) => {
    show(next);
    window.scrollTo({ top: 0 });
  };

  const playerId = setup?.player.id ?? citizen.id;
  const steps = useMemo(
    () =>
      buildLadder(
        playerId,
        readyPoliticians.map(({ id }) => id),
        createRng(seed),
      ),
    [playerId, seed],
  );

  const step = run?.steps[Math.min(run.cleared.length, run.steps.length - 1)];
  // Мачът на кулата се пази, докато тече: резултатът вече мести стъпалото, а боят още е на екрана.
  const [bout, setBout] = useState<{ step: Step; index: number } | null>(null);
  const ladderSetup = useMemo(() => {
    if (!setup || !bout) return null;
    const rival = getPolitician(bout.step.rivalId)!;
    return {
      ...setup,
      rival: bout.step.boss ? asBoss(rival) : rival,
      difficulty: bout.step.difficulty,
      arenaId: bout.step.arenaId,
    };
  }, [setup, bout]);

  if (!setup) {
    return (
      <AppShell>
        <div className="on-paper grow py-14">
          <div className="wrap">
            <EmptyState title="Още няма готови бойци" />
          </div>
        </div>
      </AppShell>
    );
  }

  const save = async (entry: ResultEntry) => {
    await saveResult(entry);
    await queryClient.invalidateQueries({ queryKey: ["results"] });
  };

  const backToSelect = () => {
    setRun(null);
    setBout(null);
    setScreen({ name: "select" });
  };

  const fightStep = (current: Run) => {
    const index = current.cleared.length;
    setBout({ step: current.steps[index]!, index });
    setScreen({ name: "fight", match: index + current.retries + 1 });
  };

  const start = () => {
    if (setup.game === "quick") return setScreen({ name: "fight", match: 1 });
    const fresh = startRun(newId(), setup.player.id, steps);
    setRun(fresh);
    fightStep(fresh);
  };

  const finishMatch = (result: MatchResult) => {
    if (setup.game === "ladder") {
      if (!run || !bout) return;
      const next = recordMatch(run, result);
      setRun(next);
      if (isComplete(next)) {
        const boss = next.steps.at(-1)!;
        void save({
          matchId: next.id,
          mode: "ladder",
          heroId: next.playerId,
          opponentId: boss.rivalId,
          arenaId: boss.arenaId,
          difficulty: boss.difficulty,
          ...runStats(next),
        });
      }
      return;
    }
    if (result.winner !== 0) return;
    void save({
      matchId: newId(),
      mode: "quick",
      heroId: setup.player.id,
      opponentId: setup.rival.id,
      arenaId: setup.arenaId,
      difficulty: setup.difficulty,
      durationMs: Math.round(result.durationMs),
      ratingLeft: Math.max(1, Math.round(result.ratingLeft)),
      bestCombo: Math.min(99, result.bestCombo),
      score: matchPoints(0, result),
    });
  };

  if (screen.name === "fight") {
    const current = setup.game === "ladder" ? ladderSetup : setup;
    if (current) {
      return (
        <AppShell>
          <Fight
            key={screen.match}
            setup={current}
            ladder={
              setup.game === "ladder" && run && bout
                ? {
                    step: bout.index,
                    total: run.steps.length,
                    onContinue: () => setScreen({ name: isComplete(run) ? "summary" : "climb" }),
                  }
                : undefined
            }
            onResult={finishMatch}
            onRematch={() => setScreen({ name: "fight", match: screen.match + 1 })}
            onLeave={backToSelect}
            onShare={(result) => setScreen({ name: "share", result })}
          />
        </AppShell>
      );
    }
  }

  if (screen.name === "climb" && run && step) {
    const rival = getPolitician(step.rivalId)!;
    return (
      <AppShell>
        <PageTitle
          title={`Стъпало ${run.cleared.length + 1} от ${run.steps.length}`}
          note={step.boss ? "Горе чака босът." : "Мандатът не се изкарва сам."}
        />
        <div className="on-dark grow py-[clamp(20px,3vw,40px)]">
          <div className="wrap">
            <LadderSteps steps={run.steps} done={run.cleared.length} />
            <p className="mt-5 text-mute-dark">
              Време досега: {clock(runStats(run).durationMs)}. Точки: {runStats(run).score}.
            </p>
            <div className="mt-4 flex flex-wrap gap-3.5">
              <button
                type="button"
                className="btn btn-fight text-xl"
                onClick={() => fightStep(run)}
              >
                <Swords aria-hidden="true" />
                Бий се с {shortName(rival)}
              </button>
              <button type="button" className="btn btn-second" onClick={backToSelect}>
                <ArrowLeft aria-hidden="true" />
                Откажи се
              </button>
            </div>
          </div>
        </div>
      </AppShell>
    );
  }

  if (screen.name === "summary" && run) {
    return (
      <AppShell>
        <Summary setup={setup} run={run} onBack={backToSelect} />
      </AppShell>
    );
  }

  if (screen.name === "share") {
    return (
      <AppShell>
        <Victory setup={setup} result={screen.result} onBack={backToSelect} />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <PageTitle title={ARENA_NAME} note="Най-лошото е оставка." />
      <div className="on-dark grow">
        <FighterSelect
          setup={setup}
          steps={steps}
          missing={asked?.arena && !asked.fighter ? asked : undefined}
          onChange={setSetup}
          onShuffle={() => setSeed((now) => now + 1)}
          onStart={start}
        />
      </div>
    </AppShell>
  );
}

function Victory({
  setup: { player, rival },
  result: { durationMs, ratingLeft, bestCombo },
  onBack,
}: {
  setup: Setup;
  result: MatchResult;
  onBack: () => void;
}) {
  const [data] = useState<VictoryData>(() => ({
    winner: player,
    loser: rival,
    durationMs,
    ratingLeft,
    bestCombo,
  }));
  return (
    <>
      <PageTitle title="Сподели победата" />
      <Card data={data} filename={`sblasak-${player.id}-${rival.id}.png`} onBack={onBack} />
    </>
  );
}

function Summary({ setup, run, onBack }: { setup: Setup; run: Run; onBack: () => void }) {
  const [data] = useState<VictoryData>(() => {
    const boss = getPolitician(run.steps.at(-1)!.rivalId)!;
    const stats = runStats(run);
    return {
      winner: setup.player,
      loser: boss,
      ...stats,
      headline: `${setup.player.name} изкачи Кулата на мандата за ${clock(stats.durationMs)}`,
      stats: [
        [clock(stats.durationMs), "общо време"],
        [`${stats.score}`, "точки"],
        [`${run.retries}`, "повторени мачове"],
      ],
    };
  });
  return (
    <>
      <PageTitle title="Кулата е твоя" note="Шест оставки за един мандат." />
      <Card data={data} filename={`kula-na-mandata-${setup.player.id}.png`} onBack={onBack}>
        <button type="button" className="btn btn-fight" onClick={onBack}>
          <RotateCcw aria-hidden="true" />
          Нова кула
        </button>
      </Card>
    </>
  );
}

function Card({
  data,
  filename,
  onBack,
  children,
}: {
  data: VictoryData;
  filename: string;
  onBack: () => void;
  children?: React.ReactNode;
}) {
  const draw = useCallback((canvas: HTMLCanvasElement) => drawVictory(canvas, data), [data]);
  return (
    <div className="on-paper grow py-[clamp(24px,3vw,44px)]">
      <div className="wrap">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <button type="button" className="textlink" onClick={onBack}>
            <ArrowLeft aria-hidden="true" />
            Назад към арената
          </button>
          {children}
        </div>
        <ShareCard
          draw={draw}
          label={`Картичка: ${victoryLine(data)}`}
          title={victoryLine(data)}
          filename={filename}
        />
      </div>
    </div>
  );
}
