import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";

import { AppShell, PageTitle } from "@/components/AppShell";
import { HeroPick } from "@/components/HeroPick";
import { ErrorState, Loading } from "@/components/states";
import { VoteBars } from "@/components/VoteBars";
import { getPolitician, politicians } from "@/data/politicians";
import { VOTE_QUESTION } from "@/data/texts";
import { useCoverage, useLeaderboard, useQuestions } from "@/hooks/use-content";
import { questionSearch } from "@/lib/search";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/heroes")({
  validateSearch: questionSearch,
  head: () => pageHead("Политиците", "Двайсет карикатурни политици и класацията на дебата."),
  component: Heroes,
});

function Heroes() {
  const { q } = Route.useSearch();
  const navigate = useNavigate();
  const question = useQuestions().data?.find(({ id }) => id === q);
  const coverage = useCoverage().data;
  const answering = question ? (coverage?.[question.id] ?? []) : null;

  // С избран въпрос първо са тези, които имат отговор.
  const cast = politicians.filter(({ active }) => active);
  const heroes = answering
    ? [...cast].sort((a, b) => Number(answering.includes(b.id)) - Number(answering.includes(a.id)))
    : cast;

  return (
    <AppShell>
      <PageTitle
        title={question ? "Кой да отговори?" : "Политиците"}
        {...(question ? {} : { note: "Двайсет карикатурни политици и класацията на дебата." })}
      >
        {question ? (
          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
            <p className="quote text-xl">„{question.text}“</p>
            <Link to="/heroes" search={{}} replace resetScroll={false} className="textlink">
              Махни въпроса
            </Link>
          </div>
        ) : null}
      </PageTitle>
      <div className="on-dark grow py-[clamp(24px,3vw,44px)]">
        <ul className="wrap grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3 lg:grid-cols-5">
          {heroes.map((hero, index) => {
            const silent = answering !== null && !answering.includes(hero.id);
            return (
              <li key={hero.id}>
                <HeroPick
                  hero={hero}
                  note={silent ? "Още няма отговор" : hero.role}
                  disabled={silent}
                  eager={index < 5}
                  onPick={({ id }) =>
                    void navigate({
                      to: "/chat/$heroId",
                      params: { heroId: id },
                      search: question ? { q: question.id } : {},
                    })
                  }
                />
              </li>
            );
          })}
        </ul>
        <Leaderboard />
      </div>
    </AppShell>
  );
}

function Leaderboard() {
  const board = useLeaderboard();
  const rows = (board.data?.rows ?? []).flatMap(({ heroId, total }) => {
    const hero = getPolitician(heroId);
    return hero ? [{ hero, total }] : [];
  });

  return (
    <section
      aria-labelledby="board-title"
      className="wrap mt-12 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:gap-14"
    >
      <div>
        <h2 id="board-title" className="text-[clamp(38px,5vw,68px)]">
          Класация на дебата
        </h2>
        <p className="mt-3 max-w-[44ch] text-mute-dark">
          Гласовете на въпроса „{VOTE_QUESTION}“
          {board.data?.shared === false ? " Засега се броят само тези от това устройство." : ""}
        </p>
        <Link to="/debate" className="btn btn-fight mt-6">
          Гласувай в дебата
        </Link>
      </div>
      {board.isPending ? (
        <Loading />
      ) : board.isError ? (
        <ErrorState onRetry={() => void board.refetch()} />
      ) : rows.length > 0 ? (
        <VoteBars rows={rows} numbered />
      ) : (
        <p className="grid place-content-center border-2 border-dashed border-mute-dark p-6 text-center text-xl">
          Още няма гласове. Отвори дебата и дай първия.
        </p>
      )}
    </section>
  );
}
