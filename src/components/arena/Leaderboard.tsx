import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { getPolitician, shortName } from "@/data/politicians";
import { citizen } from "@/data/people";
import type { Difficulty } from "@/game";
import { clock } from "@/lib/ladder";
import { getResults, type ResultMode } from "@/lib/results";

const tabs: readonly { id: string; label: string; mode: ResultMode; difficulty: Difficulty }[] = [
  { id: "ladder", label: "Кулата", mode: "ladder", difficulty: "koalicionen" },
  { id: "obshtinski", label: "Общински", mode: "quick", difficulty: "obshtinski" },
  { id: "deputatski", label: "Депутатски", mode: "quick", difficulty: "deputatski" },
  { id: "koalicionen", label: "Коалиционен бос", mode: "quick", difficulty: "koalicionen" },
];

const nameOf = (id: string) => {
  const hero = id === citizen.id ? citizen : getPolitician(id);
  return hero ? shortName(hero) : id;
};

export function Leaderboard({ initial }: { initial: "ladder" | Difficulty }) {
  const [picked, pick] = useState<string>(initial);
  const tab = tabs.find(({ id }) => id === picked) ?? tabs[0]!;
  const { data, isError, isPending } = useQuery({
    queryKey: ["results", tab.mode, tab.difficulty],
    queryFn: () => getResults({ mode: tab.mode, difficulty: tab.difficulty }),
    staleTime: 0,
  });

  return (
    <section className="mt-9" aria-labelledby="board-title">
      <h2 id="board-title" className="text-[clamp(30px,3.4vw,44px)]">
        Най-бързите победи
      </h2>
      <div role="group" aria-label="Коя класация" className="mt-3 flex flex-wrap gap-x-2.5 gap-y-3">
        {tabs.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            className="chip"
            aria-pressed={tab.id === id}
            onClick={() => pick(id)}
          >
            {label}
          </button>
        ))}
      </div>
      {isPending ? (
        <p role="status" className="mt-4 text-mute-dark">
          Преброяваме…
        </p>
      ) : isError ? (
        <p role="alert" className="mt-4 text-mute-dark">
          Класацията не се зареди. Боят работи и без нея.
        </p>
      ) : data.rows.length === 0 ? (
        <p className="mt-4 border-2 border-dashed border-line px-4 py-5 text-mute-dark">
          Още няма победи тук. Първото място те чака.
        </p>
      ) : (
        <>
          <ol className="mt-4 border-t-2 border-line">
            {data.rows.map((row, index) => (
              <li
                key={row.matchId}
                className="grid grid-cols-[2.5rem_1fr_auto] items-center gap-x-3 border-b-2 border-line py-2.5 sm:grid-cols-[2.5rem_1fr_7rem_6rem]"
              >
                <span className="font-display text-3xl font-black">{index + 1}</span>
                <span className="min-w-0">
                  <b>{nameOf(row.heroId)}</b>
                  <span className="text-mute-dark">
                    {" "}
                    {tab.mode === "ladder" ? "с бос" : "срещу"} {nameOf(row.opponentId)}
                    {data.shared && row.mine ? ", твой резултат" : ""}
                  </span>
                </span>
                <span className="text-right font-display text-3xl font-black tabular-nums">
                  {clock(row.durationMs)}
                </span>
                <span className="text-right text-mute-dark tabular-nums max-sm:hidden">
                  {row.score} т.
                </span>
              </li>
            ))}
          </ol>
          {!data.shared ? (
            <p className="mt-3 text-mute-dark">Това са резултатите само от това устройство.</p>
          ) : null}
        </>
      )}
    </section>
  );
}
