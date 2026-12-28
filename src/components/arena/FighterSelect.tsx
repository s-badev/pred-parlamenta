import { Dices, Shuffle, Swords } from "lucide-react";
import type { ReactNode } from "react";

import { HeroPick } from "@/components/HeroPick";
import { arenas, getArena } from "@/data/arenas";
import { citizen } from "@/data/people";
import { getPolitician, politicians, shortName } from "@/data/politicians";
import type { Difficulty } from "@/game";
import type { Step } from "@/lib/ladder";
import type { ArenaId, Character, Politician } from "@/types/character";

import { LadderSteps, LEVEL_LABELS } from "./LadderSteps";
import { Leaderboard } from "./Leaderboard";

export type Mode = "citizen" | "politician";

export type GameKind = "quick" | "ladder";

export interface Setup {
  game: GameKind;
  arenaId: ArenaId;
  mode: Mode;
  player: Character;
  rival: Politician;
  difficulty: Difficulty;
}

export const readyPoliticians = politicians.filter(({ active, fighter }) => active && fighter);

const modes = [
  { id: "citizen", label: "Гражданин срещу политик" },
  { id: "politician", label: "Политик срещу политик" },
] as const;

const kinds = [
  { id: "quick", label: "Бърз мач" },
  { id: "ladder", label: "Кула на мандата" },
] as const;

const levels = Object.entries(LEVEL_LABELS) as [Difficulty, string][];

const CHIPS =
  "flex flex-wrap gap-x-2.5 gap-y-3 max-sm:w-full max-sm:[&>.chip]:flex-auto max-sm:[&>.chip]:justify-center max-sm:[&>.chip]:px-2 max-sm:[&>.chip]:text-center max-sm:[&>.chip]:text-[15px]";

/** Пази двамата различни: ако избереш противника си, той се сменя с първия друг. */
export function withPlayer(setup: Setup, player: Character): Setup {
  const rival =
    setup.rival.id === player.id
      ? (readyPoliticians.find(({ id }) => id !== player.id) ?? setup.rival)
      : setup.rival;
  return { ...setup, player, rival };
}

export function withMode(setup: Setup, mode: Mode): Setup {
  if (mode === "citizen") return { ...setup, mode, player: citizen };
  const player = readyPoliticians.find(({ id }) => id !== setup.rival.id);
  return player ? { ...setup, mode, player } : setup;
}

export function FighterSelect({
  setup,
  steps,
  missing,
  onChange,
  onShuffle,
  onStart,
}: {
  setup: Setup;
  /** Стъпалата на кулата за избрания играч. */
  steps: readonly Step[];
  onShuffle: () => void;
  /** Политик, поискан от друга страница, който още няма бойни кадри. */
  missing: Politician | undefined;
  onChange: (setup: Setup) => void;
  onStart: () => void;
}) {
  const { game, mode, player, difficulty } = setup;
  const ladder = game === "ladder";
  const first = steps[0]!;
  const rival = ladder ? getPolitician(first.rivalId)! : setup.rival;
  const arena = getArena(ladder ? first.arenaId : setup.arenaId);
  return (
    <>
      <div className="wrap w-full py-[clamp(16px,2.4vw,30px)]">
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
          <div role="group" aria-label="Игра" className={CHIPS}>
            {kinds.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                className="chip"
                aria-pressed={game === id}
                onClick={() => onChange({ ...setup, game: id })}
              >
                {label}
              </button>
            ))}
          </div>
          <div role="group" aria-label="Режим" className={CHIPS}>
            {modes.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                className="chip"
                aria-pressed={mode === id}
                onClick={() => onChange(withMode(setup, id))}
              >
                {label}
              </button>
            ))}
          </div>
          {ladder ? null : (
            <div role="group" aria-label="Трудност" className={CHIPS}>
              {levels.map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className="chip"
                  aria-pressed={difficulty === id}
                  onClick={() => onChange({ ...setup, difficulty: id })}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
        {missing ? (
          <p role="status" className="mt-5 border-2 border-dashed border-mute-dark px-4 py-3">
            {missing.name} още загрява и не е готов за арената. Избери друг противник.
          </p>
        ) : null}

        <div className="relative mt-4 h-[clamp(330px,47vh,460px)] overflow-clip rounded-sm border-2 border-line">
          <div
            className="absolute inset-x-0 top-0 bottom-[18%] bg-cover bg-bottom"
            style={{ backgroundImage: `url(${arena.layers[0]!.src})` }}
          />
          <div
            className="absolute inset-x-0 bottom-0 h-[18%] bg-cover bg-top"
            style={{ backgroundImage: `url(${arena.floor.src})` }}
          />
          <Corner title="Ти" hero={player} />
          <span className="absolute top-[38%] left-1/2 z-10 -translate-x-1/2 -rotate-6 border-2 border-white bg-red px-3 pt-1 pb-2 font-display text-[clamp(26px,5vw,64px)] leading-none font-black text-white">
            срещу
          </span>
          <Corner title="Противник" hero={rival} right />
        </div>

        {ladder ? null : (
          <div className="@container mt-4">
            <div
              role="group"
              aria-label="Арена"
              className="grid grid-cols-3 gap-2 @max-[20em]:grid-cols-1 sm:gap-2.5"
            >
              {arenas.map(({ id, name, layers }) => (
                <button
                  key={id}
                  type="button"
                  className="pick @max-[20em]:grid-cols-[96px_minmax(0,1fr)]"
                  aria-pressed={setup.arenaId === id}
                  onClick={() => onChange({ ...setup, arenaId: id })}
                >
                  <span
                    className="block h-16 w-full border-b-4 border-line bg-cover bg-center sm:h-24"
                    style={{ backgroundImage: `url(${layers[0]!.src})` }}
                  />
                  <span className="flex min-h-12 items-center px-3 py-2 text-[17px] leading-tight font-bold max-sm:px-2 max-sm:text-[14px]">
                    {name}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {mode === "politician" ? (
          <Roster
            title="Избери себе си"
            random="Случаен герой"
            selected={player.id}
            onPick={(hero) => onChange(withPlayer(setup, hero))}
          />
        ) : null}
        {ladder ? (
          <section className="mt-6">
            <div className="mb-3 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
              <div>
                <h2 className="text-[clamp(30px,3.4vw,44px)]">Кула на мандата</h2>
                <p className="max-w-[62ch] text-mute-dark">
                  Шест мача подред. Загубиш ли, повтаряш стъпалото, но времето тече и точките падат.
                </p>
              </div>
              <button type="button" className="btn btn-second" onClick={onShuffle}>
                <Shuffle aria-hidden="true" />
                Разбъркай противниците
              </button>
            </div>
            <LadderSteps steps={steps} />
          </section>
        ) : (
          <Roster
            title="Избери противник"
            random="Случаен противник"
            selected={rival.id}
            blocked={mode === "politician" ? player.id : undefined}
            onPick={(hero) => onChange({ ...setup, rival: hero })}
          >
            {mode === "citizen" ? (
              <p className="max-w-[58ch] text-mute-dark">
                {citizen.role}. Един глас, един рейтинг и един робот, който върши работата вместо
                теб. Избери кого ще пратиш в оставка.
              </p>
            ) : null}
          </Roster>
        )}

        <Leaderboard key={game} initial={ladder ? "ladder" : difficulty} />
      </div>

      <div className="sticky bottom-0 z-10 border-t-2 border-paper bg-panel py-3">
        <div className="wrap flex flex-wrap items-center justify-between gap-x-8 gap-y-2">
          <p className="max-md:hidden">
            <span className="block font-display text-[30px] leading-none font-black">
              {shortName(player)} срещу {shortName(rival)}
            </span>
            <span className="text-mute-dark">
              {ladder
                ? "Шест мача с растяща трудност."
                : `Арена: ${arena.name}. Печели, който вземе два рунда.`}
            </span>
          </p>
          <button type="button" className="btn btn-fight text-xl max-md:w-full" onClick={onStart}>
            <Swords aria-hidden="true" />
            {ladder ? "Изкачи кулата" : "Започни мача"}
          </button>
        </div>
      </div>
    </>
  );
}

/** Единият ъгъл на сцената: фигура в цял ръст и табела с името. */
function Corner({
  title,
  hero,
  right = false,
}: {
  title: string;
  hero: Character;
  right?: boolean;
}) {
  return (
    <figure className={`absolute inset-y-0 w-1/2 ${right ? "right-0" : "left-0"}`}>
      <img
        key={hero.id}
        src={`/figures/${hero.id}.webp`}
        alt={hero.alt}
        width={600}
        height={900}
        className={`absolute bottom-[8%] h-[90%] max-sm:bottom-[17%] max-sm:h-[78%] w-auto max-w-none -translate-x-1/2 ${right ? "left-[42%] -scale-x-100" : "left-[58%]"}`}
      />
      <figcaption
        className={`absolute bottom-2.5 max-w-[calc(100%-14px)] border-2 border-paper bg-graphite px-3 pt-1 pb-1.5 ${right ? "right-2.5 text-right" : "left-2.5"} max-sm:px-1.5`}
        style={{ boxShadow: `0 4px 0 ${hero.frameColor}` }}
      >
        <span className="block text-[15px] leading-tight text-mute-dark">{title}</span>
        <span className="block font-display text-[clamp(21px,3vw,40px)] leading-none font-black max-sm:text-[18px]">
          {shortName(hero)}
        </span>
        <span className="block text-[15px] leading-tight max-sm:hidden">{hero.specialName}</span>
      </figcaption>
    </figure>
  );
}

/** 17 бойци и „случаен“: 18 карти, които запълват мрежата без празни места (3, 6 или 9 колони). */
function Roster({
  title,
  random,
  selected,
  blocked,
  onPick,
  children,
}: {
  title: string;
  random: string;
  selected: string;
  blocked?: string | undefined;
  onPick: (hero: Politician) => void;
  children?: ReactNode;
}) {
  const pickRandom = () => {
    const pool = readyPoliticians.filter(({ id }) => id !== selected && id !== blocked);
    const hero = pool[Math.floor(Math.random() * pool.length)];
    if (hero) onPick(hero);
  };
  return (
    <section className="mt-6">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-x-8 gap-y-1">
        <h2 className="text-[clamp(30px,3.4vw,44px)]">{title}</h2>
        {children}
      </div>
      <div className="@container">
        <div className="grid grid-cols-3 gap-2 @max-[19em]:grid-cols-2 sm:grid-cols-6 sm:gap-2.5 xl:grid-cols-9 max-sm:[&_.pick>span]:px-1.5">
          {readyPoliticians.map((hero) => (
            <HeroPick
              key={hero.id}
              hero={hero}
              pressed={hero.id === selected}
              disabled={hero.id === blocked}
              onPick={onPick}
            />
          ))}
          <button type="button" className="pick" aria-label={random} onClick={pickRandom}>
            <span className="grid aspect-square w-full place-content-center border-b-4 border-line">
              <Dices aria-hidden="true" style={{ width: 44, height: 44 }} />
            </span>
            <span className="flex min-h-14 items-center px-3 py-2 text-[17px] leading-tight font-bold">
              Случаен
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}
