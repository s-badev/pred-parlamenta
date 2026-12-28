import { createFileRoute, useNavigate } from "@tanstack/react-router";

import { AppShell, PageTitle } from "@/components/AppShell";
import { DebateFloor } from "@/components/debate/DebateFloor";
import { DebatePicker } from "@/components/debate/DebatePicker";
import { ErrorState, Loading } from "@/components/states";
import { useCoverage, useQuestions } from "@/hooks/use-content";
import { SEATS } from "@/lib/debate";
import { debateSearch } from "@/lib/search";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/debate")({
  validateSearch: debateSearch,
  head: () =>
    pageHead(
      "Парламентарен дебат",
      "Трима политици отговарят на един въпрос. Гласувай кой го каза най-убедително.",
    ),
  component: Debate,
});

function Debate() {
  const { q, h } = Route.useSearch();
  const navigate = useNavigate();
  const questions = useQuestions();
  const coverage = useCoverage();
  const answersFor = (id: string) => coverage.data?.[id]?.length ?? 0;
  const question = questions.data?.find(({ id }) => id === q && answersFor(id) >= SEATS);
  const chosen = h ? h.split(",") : [];

  if (question) {
    return (
      <AppShell>
        <DebateFloor key={`${question.id}|${h}`} question={question} chosen={chosen} />
      </AppShell>
    );
  }

  return (
    <AppShell>
      {questions.data && coverage.data ? (
        <DebatePicker
          questions={questions.data}
          coverage={coverage.data}
          chosen={chosen}
          onStart={(id, ids) =>
            void navigate({ to: "/debate", search: { q: id, h: ids.join(",") } })
          }
        />
      ) : (
        <>
          <PageTitle title="Парламентарен дебат" />
          <div className="on-paper grow py-10">
            <div className="wrap">
              {questions.isError || coverage.isError ? (
                <ErrorState
                  onRetry={() => {
                    void questions.refetch();
                    void coverage.refetch();
                  }}
                />
              ) : (
                <Loading />
              )}
            </div>
          </div>
        </>
      )}
    </AppShell>
  );
}
