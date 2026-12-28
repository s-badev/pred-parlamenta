import { Link } from "@tanstack/react-router";
import { useMemo } from "react";

import { getPolitician } from "@/data/politicians";
import type { Answer } from "@/lib/content";
import { pickSome, pickVariant } from "@/lib/pick";

/** Репликите на още трима по същия въпрос, за да се сравняват на място. */
export function OtherAnswers({ answers, heroId }: { answers: Answer[]; heroId: string }) {
  // Тримата се избират веднъж за разговора, не при всяко рисуване.
  const picks = useMemo(() => {
    const ids = [...new Set(answers.map((answer) => answer.heroId))].filter(
      (id) => id !== heroId && getPolitician(id)?.active,
    );
    return pickSome(ids, 3).flatMap((id) => {
      const hero = getPolitician(id);
      const answer = pickVariant(answers, id);
      return hero && answer ? [{ hero, answer }] : [];
    });
  }, [answers, heroId]);

  if (picks.length === 0) return null;
  return (
    <section className="others" aria-labelledby="others-title">
      <h2 id="others-title">Чуй и другите</h2>
      <ul>
        {picks.map(({ hero, answer }) => (
          <li key={hero.id}>
            <Link
              to="/chat/$heroId"
              params={{ heroId: hero.id }}
              search={{ q: answer.questionId, a: answer.id }}
              className="other"
            >
              <img
                src={hero.portrait}
                alt=""
                width={76}
                height={76}
                style={{ objectPosition: `${hero.focusX ?? 50}% 0` }}
              />
              <span className="other-text">
                <b>{hero.name}</b>
                <span className="quote">„{answer.quote}“</span>
              </span>
              <span className="other-go">Целия отговор</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
