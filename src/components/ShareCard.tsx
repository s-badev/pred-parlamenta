import { Download, Share2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import {
  canvasToBlob,
  downloadBlob,
  SHARE_HEIGHT,
  SHARE_WIDTH,
  shareOrDownload,
} from "@/lib/share-canvas";

/** Един и същ canvas е прегледът и готовият PNG 1080 x 1350. */
export function ShareCard({
  draw,
  label,
  title,
  filename,
}: {
  /** Стабилна функция (useCallback): нова функция рисува картичката отново. */
  draw: (canvas: HTMLCanvasElement) => Promise<void>;
  /** Какво пише на картичката, за екранен четец. */
  label: string;
  title: string;
  filename: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    const canvas = ref.current;
    if (!canvas) return;
    draw(canvas).then(
      () => live && setReady(true),
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [draw]);

  const run = (action: (blob: Blob) => Promise<void> | void) => async () => {
    if (!ref.current) return;
    setFailed(false);
    try {
      await action(await canvasToBlob(ref.current));
    } catch {
      setFailed(true);
    }
  };

  return (
    <div className="grid items-end gap-8 md:grid-cols-[minmax(0,480px)_minmax(0,1fr)] md:gap-14">
      <canvas
        ref={ref}
        width={SHARE_WIDTH}
        height={SHARE_HEIGHT}
        role="img"
        aria-label={label}
        className="h-auto w-full border-2 border-graphite"
      />
      <div>
        <p className="mb-5 max-w-[40ch] text-lg">
          PNG в размер 1080 × 1350, готов за Instagram, TikTok и Viber.
        </p>
        <div className="flex flex-wrap gap-3.5">
          <button
            type="button"
            className="btn btn-primary"
            disabled={!ready}
            onClick={run((blob) => shareOrDownload(blob, filename, title))}
          >
            <Share2 aria-hidden="true" />
            Сподели
          </button>
          <button
            type="button"
            className="btn btn-second"
            disabled={!ready}
            onClick={run((blob) => downloadBlob(blob, filename))}
          >
            <Download aria-hidden="true" />
            Изтегли
          </button>
        </div>
        {failed ? (
          <p role="alert" className="mt-4 inline-block bg-red px-3 py-2 font-bold text-white">
            Картичката не се запази. Опитай пак.
          </p>
        ) : null}
      </div>
    </div>
  );
}
