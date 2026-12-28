import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { shortName } from "@/data/politicians";
import { dutyForVisit, nextDuty } from "@/lib/visit";

/** Дежурният на трибуната в цял ръст. Стои пред очите, докато превърташ въпросите. */
export function DutyTribune() {
  const [duty, setDuty] = useState<ReturnType<typeof dutyForVisit>>(null);
  useEffect(() => setDuty(dutyForVisit()), []);

  return (
    <aside aria-labelledby="duty-title" className="tribune on-dark">
      <div className="tribune-inner">
        <h2 id="duty-title">Дежурният на трибуната</h2>
        {duty ? (
          <>
            <blockquote className="tribune-say quote" aria-live="polite">
              „{duty.thought}“
            </blockquote>
            <div className="tribune-pod">
              <img
                key={duty.hero.id}
                src={duty.hero.scene.figure}
                alt={duty.hero.alt}
                width={600}
                height={900}
              />
              <span className="podium-box">
                <span className="podium-plate">{shortName(duty.hero)}</span>
              </span>
            </div>
            <div className="tribune-acts">
              <Link
                to="/chat/$heroId"
                params={{ heroId: duty.hero.id }}
                search={{}}
                className="btn btn-fight"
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
    </aside>
  );
}
