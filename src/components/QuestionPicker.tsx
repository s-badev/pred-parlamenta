import { ChevronRight } from "lucide-react";

import { categories } from "@/data/categories";
import type { Question } from "@/lib/content";
import type { Coverage } from "@/lib/pick";

export function CategoryChips({
  selected,
  onSelect,
}: {
  selected: string | undefined;
  onSelect: (id: string) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Категории"
      className="grid auto-rows-fr grid-cols-2 gap-x-3 gap-y-3.5 max-sm:grid-cols-[repeat(auto-fit,minmax(min(100%,9em),1fr))] max-sm:[&>.chip]:px-2.5 max-sm:[&>.chip]:text-left max-sm:[&>.chip]:text-[15px]"
    >
      {categories.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          className="chip"
          aria-pressed={selected === id}
          onClick={() => onSelect(id)}
        >
          <Icon aria-hidden="true" />
          {label}
        </button>
      ))}
    </div>
  );
}

/** Въпросите от една категория. `minAnswers` спира тези, за които още няма достатъчно отговори. */
export function QuestionList({
  questions,
  coverage,
  minAnswers = 1,
  selectedId,
  onSelect,
  columns = false,
}: {
  /** Две колони на широк екран. */
  columns?: boolean;
  questions: readonly Question[];
  coverage: Coverage;
  minAnswers?: number;
  selectedId?: string | undefined;
  onSelect: (question: Question) => void;
}) {
  return (
    <ul className={columns ? "grid gap-3.5 lg:grid-cols-2" : "grid gap-3.5"}>
      {questions.map((question) => {
        const ready = (coverage[question.id]?.length ?? 0) >= minAnswers;
        return (
          <li key={question.id}>
            <button
              type="button"
              className="qrow"
              disabled={!ready}
              aria-pressed={selectedId === undefined ? undefined : selectedId === question.id}
              onClick={() => onSelect(question)}
            >
              <span>
                {question.text}
                {ready ? null : (
                  <span className="block text-base font-normal">Отговорите още се пишат</span>
                )}
              </span>
              <ChevronRight aria-hidden="true" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
