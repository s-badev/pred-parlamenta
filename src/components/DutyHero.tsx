import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { dutyForVisit, nextDuty } from "@/lib/visit";

/** „Дежурният на трибуната“: случаен политик с една от мъдростите си. */
export function DutyHero() {
  const [duty, setDuty] = useState<ReturnType<typeof dutyForVisit>>(null);
  useEffect(() => setDuty(dutyForVisit()), []);

  return (
    <section
      aria-labelledby="duty-title"
      className="on-dark relative flex min-h-110 flex-col max-sm:min-h-0 overflow-clip rounded-sm bg-graphite p-[clamp(18px,2.4vw,32px)] text-paper"
    >
      <h2 id="duty-title" className="mb-4 text-[clamp(34px,3.4vw,50px)]">
        Дежурният на трибуната
      </h2>
      <div className="flex grow flex-col" aria-live="polite">
        {duty ? (
          <>
            <div className="relative z-10 w-[62%] max-sm:w-full">
              <blockquote className="quote mb-4 text-[clamp(21px,1.9vw,27px)] leading-[1.3]">
                „{duty.thought}“
              </blockquote>
              <p className="text-[19px] font-bold">{duty.hero.name}</p>
            </div>
            <img
              key={duty.hero.id}
              src={duty.hero.scene.figure}
              alt=""
              width={600}
              height={900}
              className="pointer-events-none absolute right-[-6%] bottom-0 h-[82%] max-h-120 w-auto max-w-none max-sm:h-60"
            />
            <div className="relative z-10 mt-auto grid w-[58%] grid-cols-[minmax(0,max-content)] gap-3.5 pt-5 max-sm:min-h-44 max-sm:content-end max-sm:[&>.btn]:px-3">
              <Link
                to="/chat/$heroId"
                params={{ heroId: duty.hero.id }}
                search={{}}
                className="btn btn-primary"
              >
                Задай въпрос
              </Link>
              <button type="button" className="btn btn-second" onClick={() => setDuty(nextDuty())}>
                Смени дежурния
              </button>
            </div>
          </>
        ) : null}
      </div>
    </section>
  );
}
