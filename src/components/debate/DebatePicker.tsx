import { ChevronRight, Plus, Shuffle } from "lucide-react";
import { useState } from "react";

import { categories } from "@/data/categories";
import { getPolitician, politicians, shortName } from "@/data/politicians";
import type { Question } from "@/lib/content";
import { SEATS, seated, seatsFrom, toggleSeat } from "@/lib/debate";
import { pickRandom, pickSome, type Coverage } from "@/lib/pick";

const heroes = politicians.filter((hero) => hero.active);
const heroIds = heroes.map(({ id }) => id);
const category = (question: Question) => categories.find(({ id }) => id === question.category);

/** Изборът на дебата: кой ще говори и за какво. Тримата стоят на трибуните в залата. */
export function DebatePicker({
  questions,
  coverage,
  chosen,
  onStart,
}: {
  questions: readonly Question[];
  coverage: Coverage;
  chosen: readonly string[];
  onStart: (questionId: string, heroIds: string[]) => void;
}) {
  const open = (id: string) => (coverage[id]?.length ?? 0) >= SEATS;
  // Компонентът се показва чак след зареждане в браузъра, затова случайното е безопасно тук.
  const [seats, setSeats] = useState(() => {
    const known = chosen.filter((id) => heroIds.includes(id));
    return seatsFrom(known.length === SEATS ? known : pickSome(heroIds, SEATS));
  });
  const [questionId, setQuestionId] = useState(
    () => pickRandom(questions.filter(({ id }) => open(id)))?.id,
  );
  const question = questions.find(({ id }) => id === questionId);
  const ready = seated(seats).length;

  return (
    <div className="debate flex grow flex-col">
      <section className="debate-stage on-dark" aria-labelledby="debate-title">
        <div className="debate-copy">
          <h1 id="debate-title">
            Парламентарен <br />
            дебат
          </h1>
          <p className="quote">
            Трима политици отговарят на един и същ въпрос. <br className="max-[860px]:hidden" />
            Ти решаваш кой е бил най-убедителен.
          </p>
          <button
            type="button"
            className="btn btn-fight"
            onClick={() => setSeats(seatsFrom(pickSome(heroIds, SEATS)))}
          >
            <Shuffle aria-hidden="true" />
            Смени тримата
          </button>
        </div>
        <ul className="debate-podiums" aria-label="На трибуните">
          {seats.slots.map((id, seat) => {
            const hero = getPolitician(id ?? undefined);
            return (
              <li key={seat} className="podium">
                {hero?.scene ? (
                  <img src={hero.scene.figure} alt="" width={600} height={900} />
                ) : (
                  <span className="podium-free" aria-hidden="true">
                    <Plus />
                    Избери
                  </span>
                )}
                <span className="podium-box">
                  <span className="podium-plate">{hero ? shortName(hero) : "Свободна"}</span>
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="on-paper grow pt-6 pb-10">
        <div className="wrap">
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[clamp(32px,3vw,42px)]">1. Кой ще говори</h2>
            <p className="font-bold text-mute" role="status">
              Избрани {ready} от {SEATS}
            </p>
          </div>
          <div className="seats" role="group" aria-label="Кой ще говори">
            {heroes.map((hero) => (
              <button
                key={hero.id}
                type="button"
                className="seat"
                aria-pressed={seats.slots.includes(hero.id)}
                onClick={() => setSeats((now) => toggleSeat(now, hero.id))}
              >
                <img src={hero.portrait} alt="" width={900} height={900} />
                <span>{shortName(hero)}</span>
              </button>
            ))}
          </div>

          <h2 className="mt-7 mb-3.5 text-[clamp(32px,3vw,42px)]">2. За какво</h2>
          <div className="flex flex-wrap gap-2.5" role="group" aria-label="За какво">
            {questions.map((item) => {
              const topic = category(item);
              const Icon = topic?.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  className="chip"
                  aria-label={`${topic?.label}: ${item.text}`}
                  aria-pressed={item.id === questionId}
                  disabled={!open(item.id)}
                  onClick={() => setQuestionId(item.id)}
                >
                  {Icon ? <Icon aria-hidden="true" /> : null}
                  {topic?.label}
                </button>
              );
            })}
          </div>

          <div className="ask on-dark">
            <h3 aria-live="polite">{question?.text ?? "Избери тема"}</h3>
            <button
              type="button"
              className="btn btn-fight"
              disabled={!question || ready < SEATS}
              onClick={() => question && onStart(question.id, seated(seats))}
            >
              {ready < SEATS ? `Избери още ${SEATS - ready}` : "Дай им думата"}
              <ChevronRight aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
