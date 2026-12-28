import type { ReactNode } from "react";

export function Loading() {
  return (
    <div role="status" className="grid gap-3">
      <span className="sr-only">Зарежда се</span>
      {[80, 100, 60].map((width) => (
        <span
          key={width}
          aria-hidden="true"
          className="block h-12 border-2 border-dashed border-current opacity-25"
          style={{ width: `${width}%` }}
        />
      ))}
    </div>
  );
}

export function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className="grid justify-items-start gap-4">
      <p className="text-xl font-bold">Данните не се заредиха. Провери връзката и опитай пак.</p>
      <button type="button" className="btn btn-second" onClick={onRetry}>
        Опитай пак
      </button>
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="grid justify-items-start gap-3">
      <h2 className="text-[clamp(32px,4vw,48px)]">{title}</h2>
      {children}
    </div>
  );
}
