import { Link } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { useEffect, useState } from "react";

import { Typing } from "@/components/speech";
import { ErrorState, Loading } from "@/components/states";
import { VotePanel } from "@/components/VotePanel";
import { getPolitician, shortName } from "@/data/politicians";
import { TYPING_MS, VOTE_QUESTION } from "@/data/texts";
import { useAnswers, useCastVote, useVoteTotals } from "@/hooks/use-content";
import type { Answer, Question } from "@/lib/content";
import { readVotes } from "@/lib/device";
import { SEATS } from "@/lib/debate";
import { pickSome, pickVariant } from "@/lib/pick";

/** Залата: тримата на трибуните и под всеки какво е казал. */
export function DebateFloor({ question, chosen }: { question: Question; chosen: string[] }) {
  const answers = useAnswers(question.id);
  return (
    <div className="debate floor flex grow flex-col">
      <header className="floor-head on-dark">
        <div className="wrap">
          <Link
            to="/debate"
            search={chosen.length ? { h: chosen.join(",") } : {}}
            className="textlink"
          >
            Друг въпрос
          </Link>
          <h1>{question.text}</h1>
          <p className="floor-ask">{VOTE_QUESTION}</p>
        </div>
      </header>
      {answers.data ? (
        <Speakers questionId={question.id} answers={answers.data} chosen={chosen} />
      ) : (
        <div className="on-paper grow py-10">
          <div className="wrap">
            {answers.isError ? <ErrorState onRetry={() => void answers.refetch()} /> : <Loading />}
          </div>
        </div>
      )}
    </div>
  );
}

function Speakers({
  questionId,
  answers,
  chosen,
}: {
  questionId: string;
  answers: Answer[];
  chosen: string[];
}) {
  // Триото и вариантите се определят веднъж: избраните, а липсващите места се теглят.
  const [trio] = useState(() => {
    const spoke = [...new Set(answers.map(({ heroId }) => heroId))];
    const picked = [...new Set(chosen)].filter((id) => spoke.includes(id)).slice(0, SEATS);
    const others = spoke.filter((id) => !picked.includes(id));
    return [...picked, ...pickSome(others, SEATS - picked.length)].flatMap((id) => {
      const hero = getPolitician(id);
      const answer = pickVariant(answers, id);
      return hero && answer ? [{ hero, answer }] : [];
    });
  });
  const [typing, setTyping] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setTyping(false), TYPING_MS);
    return () => clearTimeout(timer);
  }, []);

  const [choice, setChoice] = useState<string | undefined>(() => readVotes()[questionId]);
  const vote = useCastVote(questionId);
  const totals = useVoteTotals(questionId, choice !== undefined);
  const counted = choice ? totals.data?.rows : undefined;
  const sum = counted?.reduce((all, row) => all + row.total, 0) ?? 0;
  const share = (heroId: string) => {
    const total = counted?.find((row) => row.heroId === heroId)?.total ?? 0;
    return `${sum ? Math.round((total / sum) * 100) : 0}%`;
  };

  return (
    <>
      <div className="on-paper grow pb-10">
        <div className="wrap">
          <div className="floor-cols">
            {trio.map(({ hero, answer }) => {
              const name = shortName(hero);
              const mine = choice === hero.id;
              return (
                <article key={hero.id} className="flex flex-col" data-testid="speaker">
                  <div className="floor-pod">
                    {hero.scene ? (
                      <img src={hero.scene.figure} alt={hero.alt} width={600} height={900} />
                    ) : null}
                    <div className="podium-box">
                      <h2 className="podium-plate">{name}</h2>
                    </div>
                  </div>
                  <div className="floor-card">
                    {typing ? (
                      <Typing name={name} />
                    ) : (
                      <div data-testid="reply" className="animate-pop flex flex-col gap-4">
                        <blockquote className="quote">„{answer.quote}“</blockquote>
                        <p>{answer.reply}</p>
                      </div>
                    )}
                    {typing ? null : (
                      <div className="floor-foot">
                        {counted ? (
                          <p className="floor-share">{share(hero.id)} от гласовете</p>
                        ) : null}
                        <button
                          type="button"
                          className="btn btn-fight"
                          aria-pressed={mine}
                          aria-label={mine ? `Твоят глас: ${name}` : undefined}
                          disabled={vote.isPending}
                          onClick={() =>
                            vote.mutate(hero.id, { onSuccess: () => setChoice(hero.id) })
                          }
                        >
                          {mine ? <Check aria-hidden="true" /> : null}
                          {mine ? "Твоят глас" : `Гласувай за ${name}`}
                        </button>
                        <Link
                          to="/share"
                          search={{ q: questionId, hero: hero.id, a: answer.id }}
                          className="textlink"
                          aria-label={`Сподели отговора на ${name}`}
                        >
                          Сподели
                        </Link>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
          {vote.isError ? (
            <p role="alert" className="mb-4 bg-red px-3 py-2 text-center font-bold text-white">
              Гласът не беше приет. Опитай пак.
            </p>
          ) : null}
          <p className="text-center text-mute">Един глас на въпрос. Можеш да си смениш мнението.</p>
        </div>
      </div>
      {choice && !typing ? (
        <VotePanel
          totals={totals.data}
          heroes={trio.map(({ hero }) => hero)}
          onRetry={totals.isError ? () => void totals.refetch() : undefined}
        />
      ) : null}
    </>
  );
}
