import type { ReactNode } from "react";

import type { Politician } from "@/types/character";

export function Portrait({ hero, className = "" }: { hero: Politician; className?: string }) {
  return (
    <img
      src={hero.portrait}
      alt={hero.alt}
      width={900}
      height={900}
      className={`aspect-square w-full border-2 border-graphite border-b-8 object-cover ${className}`}
      style={{ borderBottomColor: hero.frameColor, objectPosition: `${hero.focusX ?? 50}% 0` }}
    />
  );
}

/** Балонче на политика. Опашката сочи към портрета: наляво на десктоп или нагоре. */
export function SpeechBubble({ children, tail }: { children: ReactNode; tail: "side" | "up" }) {
  return (
    <div className="relative grow border-2 border-graphite bg-white p-5 text-graphite md:p-6">
      <span
        aria-hidden="true"
        className={`absolute size-4 rotate-45 border-graphite bg-white ${
          tail === "side"
            ? "-top-[9.5px] left-8 border-t-2 border-l-2 md:top-9 md:-left-[9.5px] md:border-t-0 md:border-b-2"
            : "-top-[9.5px] left-8 border-t-2 border-l-2"
        }`}
      />
      {children}
    </div>
  );
}

export function Typing({ name }: { name: string }) {
  return (
    <div role="status" className="flex h-8 items-center gap-2">
      <span className="sr-only">{name} пише</span>
      {[0, 150, 300].map((delay) => (
        <span
          key={delay}
          aria-hidden="true"
          className="size-3 animate-dot rounded-full bg-mute"
          style={{ animationDelay: `${delay}ms` }}
        />
      ))}
    </div>
  );
}

export function Reply({ reply, quote }: { reply: string; quote: string }) {
  return (
    <div data-testid="reply" className="animate-pop">
      <p className="max-w-[62ch] text-[18px] leading-relaxed">{reply}</p>
      <blockquote className="quote mt-4 border-t-2 border-graphite pt-4 text-2xl leading-snug">
        „{quote}“
      </blockquote>
    </div>
  );
}
