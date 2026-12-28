import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";

import { getPolitician, shortName } from "@/data/politicians";
import { stepsScenes, type StepsScene as Scene } from "@/data/steps-scenes";
import { pickOther, pickRandom } from "@/lib/pick";
import type { Politician } from "@/types/character";

const SPEAK_EVERY_MS = 2600;
const FIRST_MS = 700;

/** Къде започва главата в изрязаната фигура (0-1), за да стъпи балончето точно над нея. */
function measureHead(image: HTMLImageElement): number {
  const w = 60;
  const h = 90;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return 0;
  ctx.drawImage(image, 0, 0, w, h);
  // Само лявата част: реквизитът в дясната ръка може да е по-високо от главата.
  const { data } = ctx.getImageData(0, 0, Math.round(w * 0.6), h);
  const first = data.findIndex((value, index) => index % 4 === 3 && value > 128);
  return first < 0 ? 0 : Math.floor(first / 4 / Math.round(w * 0.6)) / h;
}

export function StepsScene({
  scene,
  paused,
  onPick,
}: {
  scene: Scene | null;
  /** Спира балончетата, докато е отворен прозорец. */
  paused: boolean;
  onPick: (hero: Politician) => void;
}) {
  const background = scene?.background ?? stepsScenes[0]?.background;
  return (
    <div className="steps">
      <div className="steps-inner">
        <img
          src={background}
          alt="Сградата на Народното събрание в слънчев ден, жълтите павета и репортери зад преградите"
          width={1600}
          height={900}
          fetchPriority="high"
          className="steps-bg"
        />
        {scene ? <Cast key={scene.id} scene={scene} paused={paused} onPick={onPick} /> : null}
      </div>
    </div>
  );
}

function Cast({
  scene,
  paused,
  onPick,
}: {
  scene: Scene;
  paused: boolean;
  onPick: (hero: Politician) => void;
}) {
  const cast = scene.cast.flatMap((id) => getPolitician(id) ?? []);
  const [spoken, setSpoken] = useState<{ index: number; line: string; turn: number } | null>(null);
  const [focused, setFocused] = useState<number | null>(null);
  const [heads, setHeads] = useState<Record<number, number>>({});
  const shown = focused ?? spoken?.index ?? null;
  const hero = shown === null ? undefined : cast[shown];
  const line = shown === spoken?.index ? spoken?.line : hero?.scene.lines[0];

  useEffect(() => {
    if (paused) return;
    const indexes = scene.cast.map((_, index) => index);
    const speak = () =>
      setSpoken((last) => {
        const index = pickOther(indexes, last?.index) ?? 0;
        const lines = getPolitician(scene.cast[index])?.scene.lines ?? [];
        return { index, line: pickRandom(lines) ?? "", turn: (last?.turn ?? 0) + 1 };
      });
    const first = setTimeout(speak, FIRST_MS);
    const timer = setInterval(speak, SPEAK_EVERY_MS);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [paused, scene]);

  return (
    <>
      {scene.signs.map((text, index) => (
        <span
          key={text}
          aria-hidden="true"
          className="steps-sign"
          style={
            index === 0
              ? {
                  left: "2.4cqw",
                  rotate: "4deg",
                  background: "var(--color-paper)",
                  color: "var(--color-graphite)",
                }
              : { right: "2.4cqw", rotate: "-4deg", background: "var(--color-red)", color: "#fff" }
          }
        >
          {text}
        </span>
      ))}
      {cast.map((member, index) => (
        <button
          key={member.id}
          type="button"
          className="spot"
          style={{ "--i": index } as CSSProperties}
          data-flip={index > 1}
          data-odd={index % 2 === 1}
          data-talking={shown === index}
          data-testid="spot"
          aria-label={`${member.name}: разговор или двубой`}
          onMouseEnter={() => setFocused(index)}
          onMouseLeave={() => setFocused(null)}
          onFocus={() => setFocused(index)}
          onBlur={() => setFocused(null)}
          onClick={() => onPick(member)}
        >
          <img
            src={member.scene.figure}
            alt=""
            width={600}
            height={900}
            onLoad={({ currentTarget }) => {
              const head = measureHead(currentTarget);
              setHeads((known) => ({ ...known, [index]: head }));
            }}
          />
          <span className="tag">{shortName(member)}</span>
        </button>
      ))}
      {hero && line && shown !== null && !paused ? (
        <Bubble
          key={`${shown}-${focused === null ? spoken?.turn : "focus"}`}
          index={shown}
          head={heads[shown] ?? 0}
          text={line}
        />
      ) : null}
    </>
  );
}

function Bubble({ index, head, text }: { index: number; head: number; text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);

  // Балончето остава изцяло в сцената, а опашката сочи главата.
  useLayoutEffect(() => {
    const bubble = ref.current;
    const box = bubble?.parentElement;
    if (!bubble || !box) return;
    const place = () => {
      const spot = box.querySelectorAll<HTMLElement>(".spot")[index];
      const figure = spot?.querySelector("img");
      if (!spot || !figure) return;
      const frame = box.getBoundingClientRect();
      const body = spot.getBoundingClientRect();
      const x = body.left + body.width / 2 - frame.left;
      const headTop = spot.offsetTop + figure.offsetTop + figure.offsetHeight * head;
      const half = bubble.offsetWidth / 2;
      const center = Math.min(frame.width - half - 10, Math.max(half + 10, x));
      bubble.style.left = `${center - half}px`;
      bubble.style.top = `${headTop - bubble.offsetHeight - 10}px`;
      const tip = 50 + ((x - center) / bubble.offsetWidth) * 100;
      bubble.style.setProperty("--tip", `${Math.min(90, Math.max(10, tip))}%`);
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(box);
    return () => observer.disconnect();
  }, [head, index, text]);

  return (
    <p ref={ref} aria-hidden="true" className="bubble animate-pop" data-testid="bubble">
      „{text}“
    </p>
  );
}
