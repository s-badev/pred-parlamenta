import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { MessageCirclePlus, Share2, Swords, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { AppShell } from "@/components/AppShell";
import { OtherAnswers } from "@/components/OtherAnswers";
import { QuestionList } from "@/components/QuestionPicker";
import { Portrait, Reply, SpeechBubble, Typing } from "@/components/speech";
import { EmptyState, ErrorState, Loading } from "@/components/states";
import { getPolitician } from "@/data/politicians";
import { TYPING_MS } from "@/data/texts";
import { useAnswers, useCoverage, useQuestions } from "@/hooks/use-content";
import type { Question } from "@/lib/content";
import { pickVariant } from "@/lib/pick";
import { chatSearch } from "@/lib/search";
import { pageHead } from "@/lib/seo";
import type { Politician } from "@/types/character";

export const Route = createFileRoute("/chat/$heroId")({
  validateSearch: chatSearch,
  head: ({ params }) => {
    const hero = getPolitician(params.heroId);
    return hero
      ? pageHead(hero.name, `${hero.name} в кулоарите: „${hero.phrase}“`)
      : pageHead("Кулоарите", "Избери политик и го питай.");
  },
  component: Chat,
});

function Chat() {
  const { heroId } = Route.useParams();
  const { q, a } = Route.useSearch();
  const hero = getPolitician(heroId);
  const questions = useQuestions();
  const coverage = useCoverage();

  if (!hero?.active) {
    return (
      <AppShell>
        <div className="on-paper grow py-14">
          <div className="wrap">
            <EmptyState title="Този политик не е в залата">
              <Link to="/heroes" className="btn btn-primary">
                Виж кой е тук
              </Link>
            </EmptyState>
          </div>
        </div>
      </AppShell>
    );
  }

  const question = questions.data?.find(({ id }) => id === q);
  return (
    <AppShell>
      <div className="on-paper grow py-[clamp(20px,3vw,44px)]">
        <div className="wrap grid max-w-[1500px]! items-start gap-x-14 gap-y-7 md:grid-cols-[minmax(0,5fr)_minmax(0,8fr)]">
          <header className="grid gap-4 max-md:grid-cols-[132px_minmax(0,1fr)] max-md:items-center md:sticky md:top-20">
            <Portrait hero={hero} />
            <div>
              <h1 className="text-[clamp(38px,5vw,68px)]">{hero.name}</h1>
              <p className="mt-2 text-mute">{hero.role}</p>
              {hero.arena ? (
                <Link
                  to="/arena"
                  search={{ opponent: hero.id }}
                  className="btn btn-fight mt-5 max-md:hidden"
                >
                  <Swords aria-hidden="true" />
                  Предизвикай на арената
                </Link>
              ) : null}
            </div>
          </header>
          <div>
            {questions.isError || coverage.isError ? (
              <ErrorState
                onRetry={() => {
                  void questions.refetch();
                  void coverage.refetch();
                }}
              />
            ) : !questions.data || !coverage.data ? (
              <Loading />
            ) : question ? (
              <Conversation
                key={`${hero.id}/${question.id}`}
                {...{ hero, question, answerId: a }}
              />
            ) : (
              <Opening
                hero={hero}
                questions={questions.data}
                coverage={Object.fromEntries(
                  Object.entries(coverage.data).map(([id, ids]) => [
                    id,
                    ids.filter((other) => other === hero.id),
                  ]),
                )}
              />
            )}
            {hero.arena ? (
              <Link
                to="/arena"
                search={{ opponent: hero.id }}
                className="btn btn-fight mt-6 md:hidden"
              >
                <Swords aria-hidden="true" />
                Предизвикай на арената
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function Opening({
  hero,
  questions,
  coverage,
}: {
  hero: Politician;
  questions: Question[];
  coverage: Record<string, readonly string[]>;
}) {
  const navigate = useNavigate();
  const ready = (id: string) => (coverage[id]?.length ?? 0) > 0;
  const sorted = [...questions].sort((a, b) => Number(ready(b.id)) - Number(ready(a.id)));
  return (
    <>
      <SpeechBubble tail="side">
        <p className="quote text-2xl leading-snug">„{hero.phrase}“</p>
      </SpeechBubble>
      <h2 className="mt-9 mb-4 text-[clamp(32px,3.6vw,48px)]">Избери въпрос</h2>
      <QuestionList
        questions={sorted}
        coverage={coverage}
        onSelect={({ id }) =>
          void navigate({ to: "/chat/$heroId", params: { heroId: hero.id }, search: { q: id } })
        }
      />
    </>
  );
}

function Conversation({
  hero,
  question,
  answerId,
}: {
  hero: Politician;
  question: Question;
  answerId: number | undefined;
}) {
  const answers = useAnswers(question.id);
  const [typing, setTyping] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setTyping(false), TYPING_MS);
    return () => clearTimeout(timer);
  }, []);

  // Един вариант за целия разговор: не се сменя при повторно рисуване.
  const answer = useMemo(() => {
    const all = answers.data ?? [];
    const carried = all.find(({ id, heroId }) => id === answerId && heroId === hero.id);
    return carried ?? pickVariant(all, hero.id);
  }, [answerId, answers.data, hero.id]);

  return (
    <div className="grid gap-5">
      <p className="ml-auto max-w-[85%] border-2 border-graphite bg-primary px-5 py-3.5 text-[19px] leading-snug font-semibold text-white">
        {question.text}
      </p>
      {answers.isError ? (
        <ErrorState onRetry={() => void answers.refetch()} />
      ) : typing || answers.isPending ? (
        <SpeechBubble tail="side">
          <Typing name={hero.name} />
        </SpeechBubble>
      ) : answer ? (
        <>
          <SpeechBubble tail="side">
            <Reply reply={answer.reply} quote={answer.quote} />
          </SpeechBubble>
          <div className="mt-2 flex flex-wrap gap-3.5">
            <Link
              to="/share"
              search={{ q: question.id, hero: hero.id, a: answer.id }}
              className="btn btn-primary"
            >
              <Share2 aria-hidden="true" />
              Сподели
            </Link>
            <Link to="/heroes" search={{ q: question.id }} className="btn btn-second">
              <Users aria-hidden="true" />
              Питай друг
            </Link>
            <NewQuestion hero={hero} />
          </div>
          <OtherAnswers answers={answers.data ?? []} heroId={hero.id} />
        </>
      ) : (
        <EmptyState title={`${hero.name} още няма отговор на този въпрос`}>
          <div className="flex flex-wrap gap-3.5">
            <Link to="/heroes" search={{ q: question.id }} className="btn btn-primary">
              Виж кой е отговорил
            </Link>
            <NewQuestion hero={hero} />
          </div>
        </EmptyState>
      )}
    </div>
  );
}

function NewQuestion({ hero }: { hero: Politician }) {
  return (
    <Link to="/chat/$heroId" params={{ heroId: hero.id }} search={{}} className="btn btn-second">
      <MessageCirclePlus aria-hidden="true" />
      Нов въпрос
    </Link>
  );
}
