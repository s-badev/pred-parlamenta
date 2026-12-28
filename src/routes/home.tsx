import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { useState } from "react";

import { AppShell } from "@/components/AppShell";
import { DiceButton } from "@/components/DiceButton";
import { DutyTribune } from "@/components/questions/DutyTribune";
import { ErrorState, Loading } from "@/components/states";
import { categories } from "@/data/categories";
import { useCoverage, useQuestions } from "@/hooks/use-content";
import { SEATS } from "@/lib/debate";
import { homeSearch } from "@/lib/search";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/home")({
  validateSearch: homeSearch,
  head: () =>
    pageHead("Въпрос към Парламента", "Избери въпрос по категория или остави зарчето да реши."),
  component: Home,
});

function Home() {
  const { c } = Route.useSearch();
  const navigate = useNavigate();
  const questions = useQuestions();
  const coverage = useCoverage();
  // Докато нищо не е пипано, отворен е въпросът от темата в адреса.
  const [picked, setPicked] = useState<string | null>();
  const openId =
    picked === undefined ? questions.data?.find(({ category }) => category === c)?.id : picked;

  return (
    <AppShell>
      <div className="ask-page">
        <section className="ask-main" aria-labelledby="ask-title">
          <div className="ask-head">
            <div>
              <h1 id="ask-title">Въпрос към Парламента</h1>
              <p className="quote">Избери въпрос по категория или остави зарчето да реши.</p>
            </div>
            <DiceButton className="btn btn-fight" />
          </div>
          {questions.isError || coverage.isError ? (
            <ErrorState
              onRetry={() => {
                void questions.refetch();
                void coverage.refetch();
              }}
            />
          ) : !questions.data || !coverage.data ? (
            <Loading />
          ) : (
            <ul aria-label="Въпроси">
              {questions.data.map((question) => {
                const topic = categories.find(({ id }) => id === question.category);
                const Icon = topic?.icon;
                const answers = coverage.data[question.id]?.length ?? 0;
                const open = answers > 0 && openId === question.id;
                return (
                  <li key={question.id} className={open ? "qline is-open" : "qline"}>
                    <button
                      type="button"
                      className="qline-head"
                      aria-expanded={open}
                      disabled={answers === 0}
                      onClick={() => {
                        setPicked(open ? null : question.id);
                        void navigate({
                          to: "/home",
                          search: open ? {} : { c: question.category },
                          replace: true,
                          resetScroll: false,
                        });
                      }}
                    >
                      <span className="qline-icon">
                        {Icon ? <Icon aria-hidden="true" /> : null}
                      </span>
                      <span className="grow">
                        <span className="qline-topic">{topic?.label}</span>
                        <span className="qline-text">{question.text}</span>
                        {answers === 0 ? (
                          <span className="block">Отговорите още се пишат</span>
                        ) : null}
                      </span>
                      {open ? null : <ChevronRight aria-hidden="true" />}
                    </button>
                    {open ? (
                      <div className="qline-acts" data-testid="question-actions">
                        <Link to="/heroes" search={{ q: question.id }} className="btn btn-fight">
                          Избери кой да отговори
                        </Link>
                        {answers >= SEATS ? (
                          <Link to="/debate" search={{ q: question.id }} className="btn btn-second">
                            Прати го в дебата
                          </Link>
                        ) : null}
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
        <DutyTribune />
      </div>
    </AppShell>
  );
}
