import { CanvasTexture, SRGBColorSpace } from "three";

// Canvas-drawn textures for signs and posters. They draw straight away with fallback fonts and
// again once the page's web fonts (Rubik, Inter) have loaded.

export const INK = "#1B1F33";
export const DISPLAY_FONT = "Rubik, 'Arial Rounded MT Bold', sans-serif";
export const BODY_FONT = "Inter, Helvetica, sans-serif";

export type Draw = (ctx: CanvasRenderingContext2D, width: number, height: number) => void;

export function createCanvasTexture(width: number, height: number, draw: Draw): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const render = () => {
    const ctx = canvas.getContext("2d");
    if (ctx) draw(ctx, width, height);
  };
  render();
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  document.fonts
    ?.load(`700 40px Rubik`)
    .then(() => document.fonts.load(`600 40px Inter`))
    .then(() => {
      render();
      texture.needsUpdate = true;
    })
    .catch(() => undefined);
  return texture;
}

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** A simple sign: coloured background, one or two lines of centred text. */
export const signDraw =
  (title: string, options: { bg: string; fg?: string; subtitle?: string; border?: string } = { bg: "#FFFFFF" }): Draw =>
  (ctx, w, h) => {
    ctx.fillStyle = options.bg;
    ctx.fillRect(0, 0, w, h);
    if (options.border) {
      ctx.strokeStyle = options.border;
      ctx.lineWidth = Math.max(6, h * 0.06);
      ctx.strokeRect(ctx.lineWidth / 2, ctx.lineWidth / 2, w - ctx.lineWidth, h - ctx.lineWidth);
    }
    ctx.fillStyle = options.fg ?? INK;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const titleSize = Math.round(h * (options.subtitle ? 0.36 : 0.5));
    ctx.font = `700 ${titleSize}px ${DISPLAY_FONT}`;
    ctx.fillText(title, w / 2, options.subtitle ? h * 0.4 : h / 2, w * 0.9);
    if (options.subtitle) {
      ctx.font = `600 ${Math.round(h * 0.18)}px ${BODY_FONT}`;
      ctx.fillText(options.subtitle, w / 2, h * 0.74, w * 0.9);
    }
  };
