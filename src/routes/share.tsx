import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useCallback, useMemo } from "react";

import { AppShell, PageTitle } from "@/components/AppShell";
import { ShareCard } from "@/components/ShareCard";
import { EmptyState, ErrorState, Loading } from "@/components/states";
import { getPolitician } from "@/data/politicians";
import { useAnswers, useQuestions } from "@/hooks/use-content";
import { shareSearch } from "@/lib/search";
import { pageHead } from "@/lib/seo";
import { drawShareQuote, type ShareQuoteData } from "@/lib/share-quote";

export const Route = createFileRoute("/share")({
  validateSearch: shareSearch,
  head: () => pageHead("Сподели", "Картичка с репликата на политика, готова за споделяне."),
  component: Share,
});

function Share() {
  const { q, hero: heroId, a } = Route.useSearch();
  const hero = getPolitician(heroId);
  const questions = useQuestions();
  const answers = useAnswers(q);

  const question = questions.data?.find(({ id }) => id === q)?.text;
  const own = answers.data?.filter((answer) => answer.heroId === heroId) ?? [];
  const quote = (own.find(({ id }) => id === a) ?? own[0])?.quote;
  const data = useMemo<ShareQuoteData | null>(
    () => (hero && question && quote ? { ...hero, question, quote } : null),
    [hero, question, quote],
  );
  const draw = useCallback(
    async (canvas: HTMLCanvasElement) => {
      if (data) await drawShareQuote(canvas, data);
    },
    [data],
  );

  return (
    <AppShell>
      <PageTitle title="Сподели репликата" />
      <div className="on-paper grow py-[clamp(24px,3vw,44px)]">
        <div className="wrap">
          {!q || !hero ? (
            <EmptyState title="Първо избери отговор">
              <Link to="/home" className="btn btn-primary">
                Към въпросите
              </Link>
            </EmptyState>
          ) : questions.isError || answers.isError ? (
            <ErrorState
              onRetry={() => {
                void questions.refetch();
                void answers.refetch();
              }}
            />
          ) : questions.isPending || answers.isPending ? (
            <Loading />
          ) : data ? (
            <>
              <Link
                to="/chat/$heroId"
                params={{ heroId: hero.id }}
                search={a ? { q, a } : { q }}
                className="textlink mb-5"
              >
                <ArrowLeft aria-hidden="true" />
                Назад към отговора
              </Link>
              <ShareCard
                draw={draw}
                label={`Картичка: ${data.name} казва „${data.quote}“`}
                title={data.name}
                filename={`pred-parlamenta-${hero.id}.png`}
              />
            </>
          ) : (
            <EmptyState title="Този отговор вече го няма">
              <Link to="/home" className="btn btn-primary">
                Избери друг въпрос
              </Link>
            </EmptyState>
          )}
        </div>
      </div>
    </AppShell>
  );
}
