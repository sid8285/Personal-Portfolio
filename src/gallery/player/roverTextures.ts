import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";

// Procedural textures for the rover, drawn on canvases so no image assets are needed.

const ORANGE = "#FF8A3D";
const ORANGE_DARK = "#C9631F";
const INK = "#1B1F33";
const CREAM = "#FFF1E0";
const MINT = "#7FF3D4";

function makeTexture(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (ctx) draw(ctx);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function hazardStripes(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = "#F4D35E";
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = INK;
  for (let i = -h; i < w + h; i += 28) {
    ctx.beginPath();
    ctx.moveTo(x + i, y + h);
    ctx.lineTo(x + i + 14, y + h);
    ctx.lineTo(x + i + 14 + h, y);
    ctx.lineTo(x + i + h, y);
    ctx.fill();
  }
  ctx.restore();
}

function rivets(ctx: CanvasRenderingContext2D, xs: number[], ys: number[]) {
  for (const x of xs) {
    for (const y of ys) {
      ctx.fillStyle = ORANGE_DARK;
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#FFB37A";
      ctx.beginPath();
      ctx.arc(x - 1.5, y - 1.5, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** Left/right body panels: seams, rivets, racing stripe, unit number, hazard skirt. */
export function createSideTexture(): CanvasTexture {
  return makeTexture(512, 256, (ctx) => {
    ctx.fillStyle = ORANGE;
    ctx.fillRect(0, 0, 512, 256);
    // Racing stripe
    ctx.fillStyle = CREAM;
    ctx.fillRect(0, 70, 512, 26);
    ctx.fillStyle = INK;
    ctx.fillRect(0, 100, 512, 6);
    // Panel seams
    ctx.strokeStyle = ORANGE_DARK;
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 14, 236, 190);
    ctx.strokeRect(262, 14, 236, 190);
    rivets(ctx, [28, 236, 276, 484], [28, 190]);
    // Unit number
    ctx.fillStyle = INK;
    ctx.font = "bold 54px Rubik, 'Arial Black', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("SR-01", 380, 155);
    // Vent slats
    ctx.fillStyle = ORANGE_DARK;
    for (let i = 0; i < 5; i++) ctx.fillRect(48 + i * 30, 132, 16, 52);
    // Hazard skirt
    hazardStripes(ctx, 0, 216, 512, 40);
  });
}

/** Roof: a grille, a hatch and a small solar panel. */
export function createTopTexture(): CanvasTexture {
  return makeTexture(256, 256, (ctx) => {
    ctx.fillStyle = "#FFA766";
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = ORANGE_DARK;
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, 236, 236);
    // Solar panel
    ctx.fillStyle = "#2E3A66";
    ctx.fillRect(40, 30, 176, 96);
    ctx.strokeStyle = "#6F86C9";
    ctx.lineWidth = 2;
    for (let x = 40; x <= 216; x += 44) {
      ctx.beginPath();
      ctx.moveTo(x, 30);
      ctx.lineTo(x, 126);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(40, 78);
    ctx.lineTo(216, 78);
    ctx.stroke();
    // Grille
    ctx.fillStyle = ORANGE_DARK;
    for (let i = 0; i < 6; i++) ctx.fillRect(48 + i * 28, 156, 14, 64);
    rivets(ctx, [24, 232], [24, 232]);
  });
}

/** Back panel: tail-light housings, a hatch and a hazard bumper. */
export function createBackTexture(): CanvasTexture {
  return makeTexture(256, 256, (ctx) => {
    ctx.fillStyle = ORANGE;
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = ORANGE_DARK;
    ctx.lineWidth = 4;
    ctx.strokeRect(60, 30, 136, 110);
    ctx.fillStyle = INK;
    ctx.fillRect(108, 70, 40, 10);
    rivets(ctx, [74, 182], [44, 126]);
    hazardStripes(ctx, 0, 200, 256, 56);
  });
}

/** Front panel around the face screen. */
export function createFrontTexture(): CanvasTexture {
  return makeTexture(256, 256, (ctx) => {
    ctx.fillStyle = ORANGE;
    ctx.fillRect(0, 0, 256, 256);
    rivets(ctx, [20, 236], [20, 180]);
    hazardStripes(ctx, 0, 200, 256, 56);
  });
}

/** Rubber tire with chunky tread blocks; wraps around the wheel. */
export function createTreadTexture(): CanvasTexture {
  const texture = makeTexture(256, 64, (ctx) => {
    ctx.fillStyle = "#23263A";
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = "#3A3F5C";
    for (let x = 0; x < 256; x += 32) {
      ctx.fillRect(x + 4, 6, 12, 22);
      ctx.fillRect(x + 18, 36, 12, 22);
    }
  });
  texture.wrapS = RepeatWrapping;
  texture.repeat.set(2, 1);
  return texture;
}

/** Hubcap face: mint ring with bolts. */
export function createHubTexture(): CanvasTexture {
  return makeTexture(128, 128, (ctx) => {
    ctx.fillStyle = INK;
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = MINT;
    ctx.beginPath();
    ctx.arc(64, 64, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3BB89A";
    ctx.beginPath();
    ctx.arc(64, 64, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(64 + Math.cos(a) * 31, 64 + Math.sin(a) * 31, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}
