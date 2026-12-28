import type { Politician } from "@/types/character";

export function VoteBars({
  rows,
  numbered = false,
}: {
  rows: readonly { hero: Politician; total: number }[];
  numbered?: boolean;
}) {
  const max = Math.max(1, ...rows.map(({ total }) => total));
  const List = numbered ? "ol" : "ul";
  return (
    <List className="grid gap-4">
      {rows.map(({ hero, total }, index) => (
        <li key={hero.id}>
          <div className="flex items-baseline justify-between gap-3 font-display text-[26px] leading-none font-black">
            <span>
              {numbered ? `${index + 1}. ` : ""}
              {hero.name}
            </span>
            <span className="shrink-0 tabular-nums">
              {total} {total === 1 ? "глас" : "гласа"}
            </span>
          </div>
          <div className="mt-2 h-5 border-2 border-paper bg-[#3a4354]">
            <div
              className="h-full bg-primary-lit transition-[width] duration-500"
              style={{ width: `${(total / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </List>
  );
}
