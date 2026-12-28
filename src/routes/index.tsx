import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Gavel, MessageSquareText, Swords } from "lucide-react";
import { useEffect, useState } from "react";

import { AppShell } from "@/components/AppShell";
import { Dialog } from "@/components/Dialog";
import { DiceButton } from "@/components/DiceButton";
import { DutyHero } from "@/components/DutyHero";
import { CategoryChips } from "@/components/QuestionPicker";
import { StepsScene } from "@/components/StepsScene";
import type { StepsScene as Scene } from "@/data/steps-scenes";
import { APP_DESCRIPTION, APP_NAME, APP_TAGLINE, ARENA_NAME } from "@/data/texts";
import { useAgeConfirmed } from "@/lib/age-gate";
import { pageHead } from "@/lib/seo";
import { sceneForVisit } from "@/lib/visit";
import type { Politician } from "@/types/character";

export const Route = createFileRoute("/")({
  head: () => pageHead(APP_NAME, APP_DESCRIPTION),
  component: Welcome,
});

function Welcome() {
  const [scene, setScene] = useState<Scene | null>(null);
  const [hero, setHero] = useState<Politician | null>(null);
  const [category, setCategory] = useState("sofia");
  const confirmed = useAgeConfirmed();
  // Съставът зависи от устройството, затова се избира след зареждането в браузъра.
  useEffect(() => setScene(sceneForVisit()), []);

  return (
    <AppShell>
      <div className="on-paper border-b-6 border-double border-graphite pt-[clamp(10px,1.6vw,18px)] pb-[clamp(8px,1vw,12px)]">
        <div className="wrap flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
          <h1 className="pb-[.06em] text-[clamp(56px,9.6vw,138px)] max-sm:text-[52px] leading-[.8]">
            {APP_NAME}
          </h1>
          <p className="quote pb-1.5 text-[clamp(17px,1.5vw,21px)] leading-[1.35] md:max-w-[23ch]">
            {APP_TAGLINE}
          </p>
        </div>
      </div>

      <StepsScene scene={scene} paused={hero !== null || !confirmed} onPick={setHero} />

      <div className="on-paper pt-[clamp(24px,3vw,40px)] pb-[clamp(32px,4vw,56px)]">
        <div className="wrap grid gap-[clamp(24px,4vw,64px)] lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          <section aria-labelledby="ask-title">
            <h2 id="ask-title" className="mb-3.5 text-[clamp(36px,4vw,56px)]">
              Какво ще ги питаш?
            </h2>
            <CategoryChips selected={category} onSelect={setCategory} />
            <div className="mt-6 flex flex-wrap gap-3.5">
              <Link to="/home" search={{ c: category }} className="btn btn-primary">
                <MessageSquareText aria-hidden="true" />
                Избери въпрос
              </Link>
              <DiceButton />
              <Link to="/debate" className="btn btn-second">
                <Gavel aria-hidden="true" />
                Дебат
              </Link>
            </div>
          </section>
          <DutyHero />
        </div>
      </div>

      <section
        aria-labelledby="arena-title"
        className="on-red border-y-2 border-graphite bg-red text-white"
      >
        <div className="wrap flex flex-wrap items-center justify-between gap-x-10 gap-y-5 py-6.5">
          <h2 id="arena-title" className="text-[clamp(44px,6vw,84px)] leading-[.82]">
            {ARENA_NAME}
          </h2>
          <p className="max-w-[44ch] flex-[1_1_280px] text-lg">
            Когато дебатът свърши, започва истинската работа. Един народен герой, един политик, един
            рейтинг.
          </p>
          <Link to="/arena" className="btn btn-gate">
            <Swords aria-hidden="true" />
            Влез в кулоарите
          </Link>
        </div>
      </section>

      {hero ? <HeroDialog hero={hero} onClose={() => setHero(null)} /> : null}
    </AppShell>
  );
}

function HeroDialog({ hero, onClose }: { hero: Politician; onClose: () => void }) {
  const navigate = useNavigate();
  return (
    <Dialog labelledBy="hero-title" onClose={onClose}>
      <div className="flex items-center gap-4.5">
        <img
          src={hero.portrait}
          alt=""
          width={900}
          height={900}
          className="size-28 shrink-0 rounded-xs border-2 border-graphite object-cover"
        />
        <h2 id="hero-title" className="text-[clamp(34px,7vw,54px)]">
          {hero.name}
        </h2>
      </div>
      <p className="quote text-2xl leading-[1.35]">„{hero.phrase}“</p>
      <div className="flex flex-wrap gap-3.5">
        <button
          type="button"
          className="btn btn-primary"
          onClick={() =>
            void navigate({ to: "/chat/$heroId", params: { heroId: hero.id }, search: {} })
          }
        >
          Задай въпрос
        </button>
        {hero.arena ? (
          <button
            type="button"
            className="btn btn-fight"
            onClick={() => void navigate({ to: "/arena", search: { opponent: hero.id } })}
          >
            Предизвикай на арената
          </button>
        ) : null}
        <button type="button" className="btn btn-second" onClick={onClose}>
          Затвори
        </button>
      </div>
    </Dialog>
  );
}
