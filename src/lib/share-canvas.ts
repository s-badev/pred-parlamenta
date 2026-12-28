// Общи помощници за картичките 1080 x 1350. Само в браузъра.
export const SHARE_WIDTH = 1080;
export const SHARE_HEIGHT = 1350;

export const DISPLAY = '"Sofia Sans Extra Condensed", "Arial Narrow", sans-serif';
export const SANS = '"Sofia Sans", sans-serif';
export const QUOTE = '"Lora", Georgia, serif';

export const INK = "#0D1732";
export const PAPER = "#E9EEF6";
export const RED = "#C42B39";
export const MUTE = "#4C5672";

export function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** Най-големият размер, при който текстът се събира в полето. */
export function fitText(
  ctx: CanvasRenderingContext2D,
  text: string,
  font: (size: number) => string,
  box: { width: number; height: number; max: number; min: number; leading: number },
) {
  for (let size = box.max; ; size -= 4) {
    ctx.font = font(size);
    const lines = wrap(ctx, text, box.width);
    const lineHeight = Math.round(size * box.leading);
    const fits =
      lines.length * lineHeight <= box.height &&
      lines.every((line) => ctx.measureText(line).width <= box.width);
    if (fits || size <= box.min) return { size, lines, lineHeight };
  }
}

export function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

export async function loadFonts(fonts: readonly string[], sample: string) {
  try {
    await Promise.all(fonts.map((font) => document.fonts.load(font, sample)));
  } catch {
    // рисуваме с резервните шрифтове
  }
}

export function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("no image"))), "image/png");
  });
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Менюто за споделяне на телефона, а където го няма, сваляне. */
export async function shareOrDownload(blob: Blob, filename: string, title: string) {
  const file = new File([blob], filename, { type: "image/png" });
  if (typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title });
      return;
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
    }
  }
  downloadBlob(blob, filename);
}
