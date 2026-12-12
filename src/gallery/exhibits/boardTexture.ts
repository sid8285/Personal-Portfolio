import { CanvasTexture, SRGBColorSpace } from "three";
import type { Exhibit } from "../exhibitLayout";

// Draws an exhibit board's face: accent header, title, subtitle, detail line and chips.

const W = 1024;
const H = Math.round((W * 2.3) / 3.6);
const INK = "#1B1F33";
const SLATE = "#4A5070";
const DISPLAY = "Rubik, 'Arial Rounded MT Bold', sans-serif";
const BODY = "Inter, Helvetica, sans-serif";

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    let last = kept[maxLines - 1];
    while (ctx.measureText(`${last}…`).width > maxWidth && last.length > 1) last = last.slice(0, -1);
    kept[maxLines - 1] = `${last.trimEnd()}…`;
    return kept;
  }
  return lines;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawBoard(canvas: HTMLCanvasElement, exhibit: Exhibit) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const pad = 56;

  ctx.fillStyle = "#FFFDF8";
  ctx.fillRect(0, 0, W, H);

  // Header band.
  ctx.fillStyle = exhibit.accent;
  ctx.fillRect(0, 0, W, 104);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `700 38px ${BODY}`;
  ctx.textBaseline = "middle";
  ctx.fillText(exhibit.label.toUpperCase().split("").join(" "), pad, 54);

  // Title, up to two lines.
  ctx.fillStyle = INK;
  ctx.textBaseline = "alphabetic";
  ctx.font = `700 82px ${DISPLAY}`;
  let y = 104 + 104;
  for (const line of wrapLines(ctx, exhibit.title, W - pad * 2, 2)) {
    ctx.fillText(line, pad, y);
    y += 88;
  }

  // Subtitle and detail.
  ctx.font = `600 40px ${BODY}`;
  ctx.fillStyle = SLATE;
  for (const line of wrapLines(ctx, exhibit.subtitle, W - pad * 2, 2)) {
    ctx.fillText(line, pad, y + 4);
    y += 50;
  }
  ctx.font = `400 34px ${BODY}`;
  ctx.fillText(exhibit.detail, pad, y + 14, W - pad * 2);

  // Chips along the bottom.
  ctx.font = `600 32px ${BODY}`;
  let x = pad;
  const chipY = H - pad - 56;
  for (const chip of exhibit.chips) {
    const width = ctx.measureText(chip).width + 44;
    if (x + width > W - pad) break;
    roundRect(ctx, x, chipY, width, 56, 28);
    ctx.fillStyle = `${exhibit.accent}26`;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = exhibit.accent;
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.textBaseline = "middle";
    ctx.fillText(chip, x + 22, chipY + 30);
    x += width + 16;
  }
  ctx.textBaseline = "alphabetic";
}

/** A board texture that redraws itself once the web fonts have loaded. */
export function createBoardTexture(exhibit: Exhibit): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  drawBoard(canvas, exhibit);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  if (typeof document !== "undefined" && document.fonts) {
    Promise.all([document.fonts.load(`700 82px Rubik`), document.fonts.load(`600 40px Inter`), document.fonts.load(`700 38px Inter`)])
      .then(() => {
        drawBoard(canvas, exhibit);
        texture.needsUpdate = true;
      })
      .catch(() => undefined);
  }
  return texture;
}

/** A small caption plaque for a photo stand. */
export function createCaptionTexture(caption: string, accent: string): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 96;
  const draw = () => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#FFFDF8";
    ctx.fillRect(0, 0, 512, 96);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, 10, 96);
    ctx.fillStyle = INK;
    ctx.font = `600 30px ${BODY}`;
    ctx.textBaseline = "middle";
    ctx.fillText(caption, 30, 50, 460);
  };
  draw();
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  document.fonts?.load(`600 30px Inter`).then(() => {
    draw();
    texture.needsUpdate = true;
  });
  return texture;
}
