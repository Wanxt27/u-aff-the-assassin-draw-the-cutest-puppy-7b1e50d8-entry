// Draw the Cutest Puppy — make.fun entry (u-aff-the-assassin-draw-the-cutest-puppy-7b1e50d8)
// A pure TypeScript + Node built-ins program: own rasterizer + own PNG encoder.
// Writes one original cartoon puppy image to /output/entry.png. No network, no deps.

import { deflateSync } from "node:zlib";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const W = 1024;
const H = 1024;

// ---------------------------------------------------------------------------
// Pixel buffer + tiny rasterizer
// ---------------------------------------------------------------------------

type RGBA = [number, number, number, number]; // r, g, b, a (0-255)

const buf = new Uint8Array(W * H * 4);

function blend(px: number, c: RGBA): void {
  const a = c[3] / 255;
  if (a <= 0) return;
  if (a >= 1) {
    buf[px] = c[0];
    buf[px + 1] = c[1];
    buf[px + 2] = c[2];
    buf[px + 3] = 255;
    return;
  }
  const inv = 1 - a;
  buf[px] = Math.round(c[0] * a + buf[px] * inv);
  buf[px + 1] = Math.round(c[1] * a + buf[px + 1] * inv);
  buf[px + 2] = Math.round(c[2] * a + buf[px + 2] * inv);
  buf[px + 3] = 255;
}

function setPixel(x: number, y: number, c: RGBA): void {
  const ix = Math.round(x);
  const iy = Math.round(y);
  if (ix < 0 || iy < 0 || ix >= W || iy >= H) return;
  blend((iy * W + ix) * 4, c);
}

function fillEllipse(cx: number, cy: number, rx: number, ry: number, c: RGBA): void {
  const x0 = Math.max(0, Math.floor(cx - rx));
  const x1 = Math.min(W - 1, Math.ceil(cx + rx));
  const y0 = Math.max(0, Math.floor(cy - ry));
  const y1 = Math.min(H - 1, Math.ceil(cy + ry));
  for (let y = y0; y <= y1; y++) {
    const dy = (y - cy) / ry;
    const dxMax = Math.sqrt(Math.max(0, 1 - dy * dy)) * rx;
    const xa = Math.max(x0, Math.ceil(cx - dxMax));
    const xb = Math.min(x1, Math.floor(cx + dxMax));
    for (let x = xa; x <= xb; x++) blend((y * W + x) * 4, c);
  }
}

function fillEllipseRot(cx: number, cy: number, rx: number, ry: number, angleDeg: number, c: RGBA): void {
  const a = (angleDeg * Math.PI) / 180;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  const r = Math.max(rx, ry);
  const x0 = Math.max(0, Math.floor(cx - r));
  const x1 = Math.min(W - 1, Math.ceil(cx + r));
  const y0 = Math.max(0, Math.floor(cy - r));
  const y1 = Math.min(H - 1, Math.ceil(cy + r));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const lx = dx * cos + dy * sin;
      const ly = -dx * sin + dy * cos;
      if ((lx * lx) / (rx * rx) + (ly * ly) / (ry * ry) <= 1) {
        blend((y * W + x) * 4, c);
      }
    }
  }
}

function fillCircle(cx: number, cy: number, r: number, c: RGBA): void {
  fillEllipse(cx, cy, r, r, c);
}

function fillPolygon(points: Array<[number, number]>, c: RGBA): void {
  // Even-odd scanline fill.
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [, y] of points) {
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  for (let y = Math.max(0, Math.floor(minY)); y <= Math.min(H - 1, Math.ceil(maxY)); y++) {
    const xs: number[] = [];
    for (let i = 0; i < points.length; i++) {
      const [x1, y1] = points[i];
      const [x2, y2] = points[(i + 1) % points.length];
      if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) {
        xs.push(x1 + ((y - y1) * (x2 - x1)) / (y2 - y1));
      }
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const xa = Math.max(0, Math.ceil(xs[k]));
      const xb = Math.min(W - 1, Math.floor(xs[k + 1]));
      for (let x = xa; x <= xb; x++) blend((y * W + x) * 4, c);
    }
  }
}

function thickLine(x1: number, y1: number, x2: number, y2: number, w: number, c: RGBA): void {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  const steps = Math.max(1, Math.ceil(len));
  const r = w / 2;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    fillCircle(x1 + dx * t, y1 + dy * t, r, c);
  }
}

function arc(cx: number, cy: number, r: number, a0deg: number, a1deg: number, w: number, c: RGBA): void {
  const steps = Math.max(8, Math.ceil(Math.abs(a1deg - a0deg)));
  for (let i = 0; i <= steps; i++) {
    const t = (a0deg + ((a1deg - a0deg) * i) / steps) * (Math.PI / 180);
    fillCircle(cx + r * Math.cos(t), cy + r * Math.sin(t), w / 2, c);
  }
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

// ---------------------------------------------------------------------------
// Palette
// ---------------------------------------------------------------------------

const CREAM: RGBA = [255, 243, 224, 255];
const CREAM_DARK: RGBA = [250, 228, 196, 255];
const TAN: RGBA = [217, 160, 102, 255];
const TAN_DARK: RGBA = [190, 128, 70, 255];
const OUTLINE: RGBA = [122, 74, 38, 255];
const DARK: RGBA = [74, 44, 26, 255];
const BLUSH: RGBA = [244, 167, 185, 150];
const PINK: RGBA = [248, 170, 190, 255];
const RED: RGBA = [228, 87, 46, 255];
const RED_DARK: RGBA = [196, 62, 28, 255];
const WHITE: RGBA = [255, 255, 255, 255];

// ---------------------------------------------------------------------------
// Scene
// ---------------------------------------------------------------------------

function drawBackground(): void {
  // Vertical peach -> cream gradient.
  const top: RGBA = [255, 232, 214, 255];
  const bottom: RGBA = [255, 248, 239, 255];
  for (let y = 0; y < H; y++) {
    const t = y / (H - 1);
    const r = Math.round(lerp(top[0], bottom[0], t));
    const g = Math.round(lerp(top[1], bottom[1], t));
    const b = Math.round(lerp(top[2], bottom[2], t));
    for (let x = 0; x < W; x++) {
      const px = (y * W + x) * 4;
      buf[px] = r;
      buf[px + 1] = g;
      buf[px + 2] = b;
      buf[px + 3] = 255;
    }
  }
  // Soft pastel polka dots (fixed positions, deterministic).
  const dots: Array<[number, number, number, RGBA]> = [
    [120, 130, 26, [255, 205, 180, 90]],
    [900, 110, 22, [255, 190, 205, 90]],
    [80, 700, 30, [255, 205, 180, 80]],
    [940, 640, 26, [255, 190, 205, 80]],
    [180, 420, 16, [255, 220, 200, 90]],
    [860, 380, 16, [255, 220, 200, 90]],
    [512, 90, 18, [255, 205, 180, 80]],
    [300, 940, 20, [255, 190, 205, 70]],
    [720, 950, 20, [255, 205, 180, 70]],
  ];
  for (const [x, y, r, c] of dots) fillCircle(x, y, r, c);
  // Soft halo behind the puppy.
  fillCircle(512, 480, 330, [255, 252, 246, 110]);
  fillCircle(512, 480, 300, [255, 252, 246, 90]);
}

function drawTail(): void {
  // Fluffy tail curling up on the puppy's left (viewer's right), tucked behind the body.
  fillCircle(796, 792, 46, OUTLINE);
  fillCircle(796, 792, 40, TAN);
  fillCircle(816, 752, 36, OUTLINE);
  fillCircle(816, 752, 30, CREAM);
}

function drawBodyAndPaws(): void {
  // Body (mostly behind the head, peeking at the bottom).
  fillEllipse(512, 830, 285, 190, OUTLINE);
  fillEllipse(512, 828, 276, 182, CREAM);
  // Belly patch.
  fillEllipse(512, 880, 150, 110, CREAM_DARK);
  // Front paws at the bottom edge.
  for (const px of [392, 632]) {
    fillEllipse(px, 920, 96, 62, OUTLINE);
    fillEllipse(px, 918, 88, 55, CREAM);
    // Toe lines.
    thickLine(px - 26, 905, px - 26, 945, 5, TAN_DARK);
    thickLine(px + 26, 905, px + 26, 945, 5, TAN_DARK);
  }
}

function drawEar(side: -1 | 1): void {
  // Floppy ear: rotated ellipse hanging beside the head.
  const cx = 512 + side * 262;
  const cy = 520;
  const angle = side * 24;
  fillEllipseRot(cx, cy, 92, 168, angle, OUTLINE);
  fillEllipseRot(cx, cy, 84, 160, angle, TAN);
  fillEllipseRot(cx + side * 6, cy + 18, 52, 108, angle, TAN_DARK);
}

function drawHead(): void {
  // Head with a thin outline.
  fillEllipse(512, 470, 306, 286, OUTLINE);
  fillEllipse(512, 470, 296, 276, CREAM);
  // Tan patch over the puppy's left eye (viewer's left).
  fillEllipse(404, 430, 118, 100, TAN);
  // Re-cover the patch's bottom edge so it reads as a soft patch, not a blob.
  fillEllipse(404, 486, 96, 52, CREAM);
}

function drawEye(cx: number, cy: number): void {
  // Oversized round eye with catchlights and lashes.
  fillCircle(cx, cy, 64, OUTLINE);
  fillCircle(cx, cy, 58, DARK);
  fillCircle(cx - 20, cy - 22, 20, WHITE);
  fillCircle(cx + 18, cy + 16, 9, WHITE);
  // Lashes at the outer top edge.
  const dir = cx < 512 ? -1 : 1;
  thickLine(cx + dir * 34, cy - 52, cx + dir * 52, cy - 72, 6, DARK);
  thickLine(cx + dir * 8, cy - 60, cx + dir * 12, cy - 84, 6, DARK);
  thickLine(cx - dir * 22, cy - 56, cx - dir * 34, cy - 78, 6, DARK);
  // Raised sweet eyebrow.
  arc(cx, cy - 88, 46, 200, 340, 8, OUTLINE);
}

function drawFace(): void {
  drawEye(408, 470);
  drawEye(616, 470);
  // Blush cheeks.
  fillEllipse(322, 596, 48, 30, BLUSH);
  fillEllipse(702, 596, 48, 30, BLUSH);
  // Freckles.
  for (const [x, y] of [
    [300, 570],
    [326, 622],
    [700, 622],
    [726, 570],
  ] as Array<[number, number]>) {
    fillCircle(x, y, 5, [190, 128, 70, 160]);
  }
  // Nose: one solid rounded triangle with a shine.
  fillPolygon(
    [
      [468, 546],
      [556, 546],
      [512, 608],
    ],
    DARK,
  );
  fillEllipse(512, 556, 44, 26, DARK);
  fillEllipse(490, 554, 13, 8, [255, 255, 255, 210]);
  // Mouth: short line down, then two curves; tongue peeking at one corner.
  thickLine(512, 604, 512, 632, 6, OUTLINE);
  arc(478, 632, 34, 20, 160, 6, OUTLINE);
  arc(546, 632, 34, 20, 160, 6, OUTLINE);
  // Tongue (pink, hanging from the puppy's right corner of the mouth).
  fillEllipseRot(556, 672, 30, 38, -10, OUTLINE);
  fillEllipseRot(556, 670, 24, 32, -10, PINK);
  thickLine(556, 654, 556, 688, 4, [214, 120, 140, 255]);
}

function drawBow(): void {
  // Little red bow at the neck.
  const cy = 748;
  fillPolygon(
    [
      [512, cy],
      [446, cy - 34],
      [446, cy + 34],
    ],
    RED_DARK,
  );
  fillPolygon(
    [
      [512, cy],
      [578, cy - 34],
      [578, cy + 34],
    ],
    RED_DARK,
  );
  fillPolygon(
    [
      [512, cy],
      [452, cy - 28],
      [452, cy + 28],
    ],
    RED,
  );
  fillPolygon(
    [
      [512, cy],
      [572, cy - 28],
      [572, cy + 28],
    ],
    RED,
  );
  fillCircle(512, cy, 18, RED_DARK);
  fillCircle(512, cy, 13, RED);
}

function drawScene(): void {
  drawBackground();
  // Ground shadow under the puppy.
  fillEllipse(512, 936, 330, 42, [120, 70, 40, 60]);
  drawTail();
  drawBodyAndPaws();
  drawEar(-1);
  drawEar(1);
  drawHead();
  drawFace();
  drawBow();
}

// ---------------------------------------------------------------------------
// PNG encoder (8-bit RGBA, filter 0, zlib level 9)
// ---------------------------------------------------------------------------

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  const crcData = new Uint8Array(4 + data.length);
  crcData.set(out.subarray(4, 8 + data.length));
  dv.setUint32(8 + data.length, crc32(crcData));
  return out;
}

function encodePNG(): Uint8Array {
  const raw = new Uint8Array(H * (1 + W * 4));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 4)] = 0; // filter: none
    raw.set(buf.subarray(y * W * 4, (y + 1) * W * 4), y * (1 + W * 4) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  const ihdr = new Uint8Array(13);
  const dv = new DataView(ihdr.buffer);
  dv.setUint32(0, W);
  dv.setUint32(4, H);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace
  const sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const parts = [sig, chunk("IHDR", ihdr), chunk("IDAT", idat), chunk("IEND", new Uint8Array(0))];
  const total = parts.reduce((s, p) => s + p.length, 0);
  const out = new Uint8Array(total);
  let off = 0;
  for (const p of parts) {
    out.set(p, off);
    off += p.length;
  }
  return out;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

function main(): void {
  const outDir = process.env.OUTPUT_DIR ?? "/output";
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, "entry.png");
  if (existsSync(outPath)) rmSync(outPath); // remove only the file, never the dir
  drawScene();
  const png = encodePNG();
  writeFileSync(outPath, png);
  // Verify the written bytes back.
  const back = readFileSync(outPath);
  if (back.length !== png.length || !back.equals(png)) {
    throw new Error("verification failed: written bytes differ");
  }
  if (back.length > 1048576) {
    throw new Error(`verification failed: PNG is ${back.length} bytes, over the 1 MiB gate`);
  }
  const sig = [137, 80, 78, 71, 13, 10, 26, 10];
  for (let i = 0; i < 8; i++) {
    if (back[i] !== sig[i]) throw new Error("verification failed: not a PNG");
  }
  const w = back.readUInt32BE(16);
  const h = back.readUInt32BE(20);
  if (w > 1024 || h > 1024) {
    throw new Error(`verification failed: ${w}x${h} exceeds the 1024x1024 gate`);
  }
  console.log(`wrote ${outPath}: ${w}x${h}, ${back.length} bytes`);
}

main();
