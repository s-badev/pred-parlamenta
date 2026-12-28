/** Новинарската лента в долния край на студиото. Координатите са на света, x = 0 е средата. */
export function drawTicker(
  ctx: CanvasRenderingContext2D,
  lines: readonly string[],
  view: { width: number; bottom: number; time: number; calm: boolean; zoom: number },
) {
  const { bottom, time, calm, zoom } = view;
  // На малък екран светът се смалява; лентата се уголемява, за да се чете.
  const width = view.width / zoom;
  const height = 34;
  const top = -height;
  const left = -width / 2;
  const badge = 118;
  ctx.save();
  ctx.translate(0, bottom);
  ctx.scale(zoom, zoom);
  ctx.save();
  ctx.fillStyle = "#e9eef6";
  ctx.fillRect(left, top, width, height);
  ctx.textBaseline = "middle";
  ctx.font = '700 19px "Sofia Sans", Arial, sans-serif';
  ctx.fillStyle = "#0d1732";
  const middle = top + height / 2 + 1;
  if (calm) {
    // Без движение: новината се сменя на всеки шест секунди и се свива, ако не се побира.
    const line = lines[Math.floor(time / 6) % lines.length] ?? "";
    ctx.textAlign = "left";
    ctx.fillText(line, left + badge + 14, middle, width - badge - 28);
  } else {
    ctx.beginPath();
    ctx.rect(left + badge, top, width - badge, height);
    ctx.clip();
    ctx.textAlign = "left";
    const gap = 70;
    const sizes = lines.map((line) => ctx.measureText(line).width + gap);
    const total = sizes.reduce((sum, size) => sum + size, 0);
    let x = left + badge + 14 - ((time * 80) % total);
    for (let i = 0; x < left + width; i++) {
      const at = i % lines.length;
      if (x + sizes[at]! > left) ctx.fillText(lines[at]!, x, middle);
      x += sizes[at]!;
    }
  }
  ctx.restore();
  ctx.fillStyle = "#c42b39";
  ctx.fillRect(left, top, badge, height);
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = '900 24px "Sofia Sans Extra Condensed", Arial, sans-serif';
  ctx.fillText("НОВИНИ", left + badge / 2, middle);
  ctx.restore();
}
