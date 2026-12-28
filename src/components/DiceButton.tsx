import { useNavigate } from "@tanstack/react-router";
import { Dices } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { useCoverage } from "@/hooks/use-content";
import { rollDice } from "@/lib/pick";

/** „Зарчето“: случаен въпрос и случаен политик, който има отговор на него. */
export function DiceButton({ className = "btn btn-second" }: { className?: string }) {
  const navigate = useNavigate();
  const coverage = useCoverage();
  const [rolling, setRolling] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const roll = () => {
    const result = rolling || !coverage.data ? null : rollDice(coverage.data);
    if (!result) return;
    setRolling(true);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    timer.current = setTimeout(
      () =>
        void navigate({
          to: "/chat/$heroId",
          params: { heroId: result.heroId },
          search: { q: result.questionId },
        }),
      still ? 0 : 600,
    );
  };

  return (
    <button type="button" className={className} onClick={roll}>
      <Dices aria-hidden="true" className={rolling ? "animate-shake" : undefined} />
      Хвърли зарчето
    </button>
  );
}
