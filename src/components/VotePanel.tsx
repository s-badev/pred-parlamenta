import { getPolitician } from "@/data/politicians";
import type { VoteBoard } from "@/lib/votes";
import type { Politician } from "@/types/character";

import { VoteBars } from "./VoteBars";

/** Резултатите под дебата: тримата и всички други, събрали гласове по въпроса. */
export function VotePanel({
  totals,
  heroes,
  onRetry,
}: {
  totals: VoteBoard | undefined;
  heroes: Politician[];
  onRetry?: (() => void) | undefined;
}) {
  // Триото е различно при всяко отваряне, затова показваме и другите с гласове.
  const rows = (totals?.rows ?? []).flatMap(({ heroId, total }) => {
    const hero = getPolitician(heroId);
    return hero ? [{ hero, total }] : [];
  });
  const shown = [
    ...rows,
    ...heroes
      .filter((hero) => !rows.some((row) => row.hero.id === hero.id))
      .map((hero) => ({ hero, total: 0 })),
  ];

  return (
    <section aria-labelledby="vote-title" className="on-dark bg-graphite py-10">
      <div className="wrap max-w-[860px]">
        <h2 id="vote-title" className="mb-6 text-[clamp(36px,4vw,52px)]">
          Резултати
        </h2>
        {onRetry ? (
          <p className="border-2 border-dashed border-mute-dark px-4 py-3">
            Гласът ти е записан, но резултатите не се заредиха.{" "}
            <button type="button" className="textlink" onClick={onRetry}>
              Опитай пак
            </button>
          </p>
        ) : totals ? (
          <>
            <VoteBars rows={shown} />
            {!totals.shared ? (
              <p className="mt-4 text-base text-mute-dark">
                Засега се броят само гласовете от това устройство.
              </p>
            ) : null}
          </>
        ) : null}
      </div>
    </section>
  );
}
