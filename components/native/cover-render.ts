export const SIZE = 1080;
export type Point = { x: number; y: number };
export type Recipe = { tint: string; strength: number; lines: number; shift: number; glow: number; saturation: number; mosaic?: number; vignette?: number };
export const palettes = {
  "Neon rose": { tint: "#ec3b9e", strength: 34, lines: 24, shift: 5, glow: 30, saturation: 115 },
  "ASCII Magic Vaporwave": { tint: "#ff3cac", strength: 34, lines: 24, shift: 5, glow: 30, saturation: 100, mosaic: 14, vignette: 38 },
  "Night drive": { tint: "#6b42ed", strength: 38, lines: 17, shift: 3, glow: 15, saturation: 132 },
  "Faded tape": { tint: "#d490ce", strength: 25, lines: 14, shift: 2, glow: 25, saturation: 80 },
} satisfies Record<string, Recipe>;
export type Palette = keyof typeof palettes;
export const center: Point = { x: 0.5, y: 0.5 };
export const titleStart: Point = { x: 0.5, y: 0.74 };
export const artistStart: Point = { x: 0.5, y: 0.86 };
export const clamp = (n: number, min = 0, max = 1) => Math.min(max, Math.max(min, n));

export function cropFor(photo: HTMLImageElement, position: Point) {
  const { naturalWidth: width, naturalHeight: height } = photo;
  const edge = Math.min(width, height);
  return { edge, x: (width - edge) * position.x, y: (height - edge) * position.y };
}

// Sample the original once per crop. Color and lettering changes only need
// the output-resolution pixels, not three filtered passes over a phone photo.
const sampled = new WeakMap<HTMLImageElement, { bitmap: HTMLCanvasElement; x: number; y: number; edge: number }>();
function sampleCrop(photo: HTMLImageElement, position: Point) {
  const { x, y, edge } = cropFor(photo, position);
  const prior = sampled.get(photo);
  if (prior && prior.x === x && prior.y === y && prior.edge === edge) return prior.bitmap;
  const bitmap = prior?.bitmap ?? document.createElement('canvas');
  if (!prior) bitmap.width = bitmap.height = SIZE;
  const context = bitmap.getContext('2d');
  if (!context) throw new Error('Canvas is unavailable');
  context.clearRect(0, 0, SIZE, SIZE);
  context.drawImage(photo, x, y, edge, edge, 0, 0, SIZE, SIZE);
  sampled.set(photo, { bitmap, x, y, edge });
  return bitmap;
}

export function drawCover(canvas: HTMLCanvasElement, photo: HTMLImageElement, crop: Point, recipe: Recipe, title: string, artist: string, titleAt: Point, artistAt: Point) {
  // Newly created batch canvases default to 300 × 150. Use the same bitmap
  // size as the editing proof before painting any crop or lettering.
  if (canvas.width !== SIZE) canvas.width = SIZE;
  if (canvas.height !== SIZE) canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is unavailable");
  const bitmap = sampleCrop(photo, crop);
  ctx.save();
  try {
    ctx.clearRect(0, 0, SIZE, SIZE);
    ctx.fillStyle = "#181020";
    ctx.fillRect(0, 0, SIZE, SIZE);
    ctx.filter = `saturate(${recipe.saturation}%) contrast(115%)`;
    if (recipe.mosaic) {
      const reduced = document.createElement("canvas");
      reduced.width = reduced.height = Math.ceil(SIZE / recipe.mosaic);
      const mini = reduced.getContext("2d"); if (!mini) throw new Error("Canvas unavailable");
      mini.drawImage(bitmap,0,0,reduced.width,reduced.height);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(reduced,0,0,reduced.width * recipe.mosaic,reduced.height * recipe.mosaic);
      ctx.imageSmoothingEnabled = true;
    } else ctx.drawImage(bitmap, 0, 0);
    ctx.filter = "none";
    if (recipe.shift) {
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = 0.23;
      ctx.filter = "grayscale(1) sepia(1) saturate(7) hue-rotate(275deg)";
      ctx.drawImage(bitmap, recipe.shift, 0);
      ctx.filter = "grayscale(1) sepia(1) saturate(7) hue-rotate(134deg)";
      ctx.drawImage(bitmap, -recipe.shift, 0);
      ctx.filter = "none";
    }
    ctx.globalCompositeOperation = "soft-light";
    ctx.globalAlpha = recipe.strength / 100;
    ctx.fillStyle = recipe.tint;
    ctx.fillRect(0, 0, SIZE, SIZE);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    const glow = ctx.createRadialGradient(400, 310, 0, 400, 310, 800);
    glow.addColorStop(0, `rgba(255,197,233,${recipe.glow / 160})`);
    glow.addColorStop(1, "rgba(0,0,0,0.38)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, SIZE, SIZE);
    ctx.fillStyle = `rgba(15,4,28,${recipe.lines / 100})`;
    for (let row = 0; row < SIZE; row += 6) ctx.fillRect(0, row, SIZE, 2);
    if (recipe.vignette) {
      const shade=ctx.createRadialGradient(SIZE/2,SIZE/2,SIZE*.22,SIZE/2,SIZE/2,SIZE*.71);
      shade.addColorStop(0,"transparent"); shade.addColorStop(1,`rgba(0,0,0,${recipe.vignette/100})`);
      ctx.fillStyle=shade;ctx.fillRect(0,0,SIZE,SIZE);
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#201020";
    ctx.fillStyle = "#fff0fa";
    for (const [text, at, font, line] of [[title, titleAt, "bold 94px system-ui", 8], [artist, artistAt, "bold 54px system-ui", 5]] as const) {
      if (!text.trim()) continue;
      ctx.font = font;
      const width = Math.min(SIZE * 0.89, ctx.measureText(text).width);
      const tx = clamp(at.x * SIZE, width / 2 + 12, SIZE - width / 2 - 12);
      const ty = clamp(at.y * SIZE, 60, SIZE - 60);
      ctx.lineWidth = line;
      ctx.strokeText(text, tx, ty, width);
      ctx.fillText(text, tx, ty, width);
    }
  } finally {
    ctx.restore();
  }
}
