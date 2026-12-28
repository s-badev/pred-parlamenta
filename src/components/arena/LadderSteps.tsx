import { Check } from "lucide-react";

import { getArena } from "@/data/arenas";
import { getPolitician, shortName } from "@/data/politicians";
import type { Difficulty } from "@/game";
import type { Step } from "@/lib/ladder";

export const LEVEL_LABELS: Record<Difficulty, string> = {
  obshtinski: "Общински",
  deputatski: "Депутатски",
  koalicionen: "Коалиционен бос",
};

/** Шестте стъпала отдолу нагоре по реда на изкачването; `done` са вече спечелените. */
export function LadderSteps({ steps, done = 0 }: { steps: readonly Step[]; done?: number }) {
  return (
    <ol className="grid grid-cols-2 gap-2.5 md:grid-cols-3 xl:grid-cols-6">
      {steps.map((step, index) => {
        const rival = getPolitician(step.rivalId)!;
        const won = index < done;
        const next = index === done;
        return (
          <li
            key={step.rivalId}
            aria-current={next ? "step" : undefined}
            className={`flex flex-col border-2 bg-panel ${step.boss ? "border-red" : next ? "border-paper" : "border-line"}`}
          >
            <div className="relative">
              <img
                src={rival.portrait}
                alt=""
                width={900}
                height={900}
                className={`aspect-square w-full object-cover ${won ? "grayscale" : ""}`}
              />
              {won ? (
                <span className="absolute top-2 right-2 grid size-9 place-content-center border-2 border-paper bg-primary text-white">
                  <Check aria-hidden="true" />
                </span>
              ) : null}
              {step.boss ? (
                <span className="absolute bottom-0 left-0 bg-red px-2.5 py-1 font-bold text-white">
                  Финален бос
                </span>
              ) : null}
            </div>
            <div className="px-3 py-2">
              <b className="block leading-tight">
                {index + 1}. {shortName(rival)}
              </b>
              <span className="block text-[15px] leading-snug text-mute-dark">
                {won ? "Спечелено" : LEVEL_LABELS[step.difficulty]}
              </span>
              <span className="block text-[15px] leading-snug text-mute-dark">
                {getArena(step.arenaId).name}
              </span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
