import { Check } from "lucide-react";
import type { CSSProperties } from "react";

import { shortName } from "@/data/politicians";
import type { Character } from "@/types/character";

/** Карта на герой. С `pressed` е избор (гласуване), без него е бутон към действие. */
export function HeroPick<T extends Character>({
  hero,
  note,
  pressed,
  disabled = false,
  eager = false,
  onPick,
}: {
  hero: T;
  note?: string;
  pressed?: boolean;
  disabled?: boolean;
  eager?: boolean;
  onPick: (hero: T) => void;
}) {
  return (
    <button
      type="button"
      className="pick"
      style={{ "--hero": hero.frameColor } as CSSProperties}
      disabled={disabled}
      aria-pressed={pressed}
      onClick={() => onPick(hero)}
    >
      <img
        src={hero.portrait}
        alt=""
        width={900}
        height={900}
        loading={eager ? "eager" : "lazy"}
        style={{ objectPosition: `${hero.focusX ?? 50}% 0` }}
      />
      <span className="flex min-h-14 min-w-0 items-center px-3 py-2">
        <span className="min-w-0 [overflow-wrap:anywhere] hyphens-auto">
          <span className="block text-[17px] leading-tight font-bold max-sm:text-[14px]">
            {shortName(hero)}
          </span>
          {note ? <span className="block text-[15px] leading-tight">{note}</span> : null}
        </span>
      </span>
      {pressed ? (
        <span className="pick-check">
          <Check strokeWidth={3} aria-hidden="true" />
        </span>
      ) : null}
    </button>
  );
}
