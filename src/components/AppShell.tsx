import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { SATIRE_NOTE } from "@/data/texts";

const nav = [
  { to: "/", label: "Начало" },
  { to: "/home", label: "Въпроси" },
  { to: "/heroes", label: "Политици" },
  { to: "/debate", label: "Дебат" },
  { to: "/arena", label: "Арена" },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="on-dark sticky top-0 z-20 border-b-2 border-paper bg-graphite">
        <nav aria-label="Главно меню" className="wrap flex min-h-13 flex-wrap max-sm:px-0">
          {nav.map(({ to, label }) => (
            <Link
              key={to}
              to={to}
              activeOptions={{ exact: to === "/", includeSearch: false }}
              className="navlink max-sm:min-h-12 max-sm:flex-auto max-sm:px-0.5 max-sm:text-[14px]"
            >
              {label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="flex grow flex-col">{children}</main>
      <footer className="bg-graphite py-5 text-base text-mute-dark">
        <p className="wrap text-center">{SATIRE_NOTE}</p>
      </footer>
    </div>
  );
}

/** Заглавна лента на вътрешните страници: вестникарска глава с двойна линия. */
export function PageTitle({
  title,
  note,
  children,
}: {
  title: string;
  note?: string;
  children?: ReactNode;
}) {
  return (
    <div className="on-paper border-b-6 border-double border-graphite py-4 md:py-5">
      <div className="wrap">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-2">
          <h1 className="text-[clamp(42px,5.2vw,76px)]">{title}</h1>
          {note ? <p className="quote max-w-[34ch] pb-1 text-[19px] leading-snug">{note}</p> : null}
        </div>
        {children}
      </div>
    </div>
  );
}
