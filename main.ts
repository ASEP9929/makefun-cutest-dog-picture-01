// Cutest Dog Picture Showdown — entry
// A deterministic procedural renderer: draws one cute golden puppy portrait
// from scratch (no assets, no network) and writes a single PNG to /output/entry.png
// (or ./output/entry.png when /output is not writable).
import { writeFileSync, mkdirSync } from "node:fs";
import { deflateSync } from "node:zlib";

const W = 1024;
const H = 1024;
const buf = new Uint8ClampedArray(W * H * 4);

// ---------- tiny raster helpers ----------
function px(x: number, y: number, r: number, g: number, b: number, a = 1) {
  const xi = Math.round(x), yi = Math.round(y);
  if (xi < 0 || yi < 0 || xi >= W || yi >= H) return;
  const i = (yi * W + xi) * 4;
  const oa = a;
  buf[i] = Math.round(buf[i] * (1 - oa) + r * oa);
  buf[i + 1] = Math.round(buf[i + 1] * (1 - oa) + g * oa);
  buf[i + 2] = Math.round(buf[i + 2] * (1 - oa) + b * oa);
  buf[i + 3] = 255;
}

function ellipse(cx: number, cy: number, rx: number, ry: number, c: [number, number, number], a = 1) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const dx = (x - cx) / rx, dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1) px(x, y, c[0], c[1], c[2], a);
    }
  }
}

function circle(cx: number, cy: number, r: number, c: [number, number, number], a = 1) {
  ellipse(cx, cy, r, r, c, a);
}

// Soft-edged ellipse (feathered rim) — good for shadows and blush.
function softEllipse(cx: number, cy: number, rx: number, ry: number, c: [number, number, number], a: number, feather = 0.25) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const dx = (x - cx) / rx, dy = (y - cy) / ry;
      const d = dx * dx + dy * dy;
      if (d > 1) continue;
      const edge = d > 1 - feather ? (1 - d) / feather : 1;
      px(x, y, c[0], c[1], c[2], a * edge);
    }
  }
}

// Filled polygon (scanline).
function poly(pts: [number, number][], c: [number, number, number], a = 1) {
  let minY = Infinity, maxY = -Infinity;
  for (const [, y] of pts) { minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
  for (let y = Math.ceil(minY); y <= Math.floor(maxY); y++) {
    const xs: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length];
      if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) {
        xs.push(x1 + (y - y1) * (x2 - x1) / (y2 - y1));
      }
    }
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      for (let x = Math.ceil(xs[k]); x <= Math.floor(xs[k + 1]); x++) px(x, y, c[0], c[1], c[2], a);
    }
  }
}

// Smooth vertical gradient background.
function vgrad(top: [number, number, number], bot: [number, number, number]) {
  for (let y = 0; y < H; y++) {
    const t = y / (H - 1);
    const r = top[0] + (bot[0] - top[0]) * t;
    const g = top[1] + (bot[1] - top[1]) * t;
    const b = top[2] + (bot[2] - top[2]) * t;
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      buf[i] = r; buf[i + 1] = g; buf[i + 2] = b; buf[i + 3] = 255;
    }
  }
}

// ---------- palette ----------
const SKY_TOP: [number, number, number] = [255, 224, 178];   // warm peach light
const SKY_BOT: [number, number, number] = [255, 246, 230];   // cream
const GRASS: [number, number, number] = [168, 205, 140];
const GRASS_D: [number, number, number] = [140, 185, 115];
const GOLD: [number, number, number] = [232, 178, 96];       // puppy fur
const GOLD_L: [number, number, number] = [245, 205, 140];    // light fur
const GOLD_D: [number, number, number] = [198, 138, 62];     // ear fur
const CREAM: [number, number, number] = [252, 238, 210];     // muzzle/chest
const DARK: [number, number, number] = [58, 38, 26];         // eyes/nose
const PINK: [number, number, number] = [244, 150, 160];      // tongue/blush
const WHITE: [number, number, number] = [255, 255, 255];

// ---------- scene ----------
// 1. Sky
vgrad(SKY_TOP, SKY_BOT);

// 2. Soft sun glow, upper right
softEllipse(800, 170, 260, 260, [255, 240, 190], 0.55, 0.6);

// 3. Dreamy bokeh dots
const bokeh: [number, number, number, number][] = [
  [150, 200, 34, 0.28], [880, 330, 26, 0.25], [120, 480, 22, 0.22],
  [910, 560, 30, 0.20], [230, 120, 18, 0.25], [760, 90, 16, 0.22],
];
for (const [x, y, r, a] of bokeh) softEllipse(x, y, r, r, [255, 255, 255], a, 0.5);

// 4. Grassy ground band
for (let y = 820; y < H; y++) {
  const t = (y - 820) / (H - 820);
  for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    buf[i] = GRASS[0] + (GRASS_D[0] - GRASS[0]) * t;
    buf[i + 1] = GRASS[1] + (GRASS_D[1] - GRASS[1]) * t;
    buf[i + 2] = GRASS[2] + (GRASS_D[2] - GRASS[2]) * t;
  }
}
// soft horizon blend
for (let y = 800; y < 840; y++) {
  const a = (y - 800) / 40;
  for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    buf[i] = buf[i] * (1 - a) + GRASS[0] * a;
    buf[i + 1] = buf[i + 1] * (1 - a) + GRASS[1] * a;
    buf[i + 2] = buf[i + 2] * (1 - a) + GRASS[2] * a;
  }
}

// 5. A few daisies in the grass (echo of the crown)
function daisy(cx: number, cy: number, s: number) {
  for (let k = 0; k < 6; k++) {
    const ang = (k / 6) * Math.PI * 2;
    ellipse(cx + Math.cos(ang) * s * 0.62, cy + Math.sin(ang) * s * 0.62, s * 0.45, s * 0.45, WHITE);
  }
  circle(cx, cy, s * 0.42, [250, 200, 60]);
}
daisy(150, 930, 15); daisy(880, 960, 13); daisy(215, 985, 11); daisy(800, 995, 10);

// 6. Soft ground shadow under puppy
softEllipse(512, 930, 300, 42, [90, 70, 40], 0.28, 0.5);

// ---------- the puppy (centred, head ~512,470) ----------
// Body / chest hint
ellipse(512, 815, 240, 165, GOLD);
ellipse(512, 815, 155, 130, CREAM);           // chest patch
// Front paws
ellipse(420, 905, 78, 42, GOLD_L);
ellipse(604, 905, 78, 42, GOLD_L);
ellipse(420, 907, 58, 30, CREAM);
ellipse(604, 907, 58, 30, CREAM);
// toe lines
for (const cx of [420, 604]) {
  for (const dx of [-22, 0, 22]) {
    for (let y = 0; y < 16; y++) px(cx + dx, 895 + y, 170, 120, 70, 0.55);
  }
}

// Floppy ears (behind head) — big, drooping down the sides, never above the head
poly([[352, 335], [292, 470], [385, 590], [420, 400]], GOLD_D);
poly([[672, 335], [732, 470], [639, 590], [604, 400]], GOLD_D);
ellipse(338, 465, 58, 118, GOLD_D);
ellipse(686, 465, 58, 118, GOLD_D);
ellipse(338, 475, 36, 88, [210, 150, 72]);    // inner ear
ellipse(686, 475, 36, 88, [210, 150, 72]);

// Head
ellipse(512, 490, 218, 205, GOLD);
// forehead highlight
softEllipse(512, 380, 150, 90, GOLD_L, 0.7, 0.5);
// cheeks
softEllipse(390, 560, 90, 70, GOLD_L, 0.55, 0.5);
softEllipse(634, 560, 90, 70, GOLD_L, 0.55, 0.5);

// Muzzle
ellipse(512, 605, 128, 92, CREAM);
ellipse(512, 620, 96, 68, [253, 244, 222]);

// Nose
poly([[470, 565], [554, 565], [538, 605], [486, 605]], DARK);
ellipse(512, 576, 48, 28, DARK);
circle(498, 568, 8, [120, 90, 80], 0.8); // nose shine

// Mouth + tongue
for (let t = 0; t <= 1.0001; t += 0.02) {
  const x = 512 + Math.sin(t * Math.PI) * 0; // centre line
  void x;
}
// smile curves: two arcs from nose down-out
function arc(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, c: [number, number, number]) {
  for (let a = a0; a <= a1; a += 0.02) {
    px(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, c[0], c[1], c[2], 0.9);
    px(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry + 1, c[0], c[1], c[2], 0.9);
  }
}
arc(472, 610, 42, 34, 0.15, 1.45, [120, 80, 55]);
arc(552, 610, 42, 34, Math.PI - 1.45, Math.PI - 0.15, [120, 80, 55]);
// happy open mouth + tongue
ellipse(512, 660, 56, 42, [122, 62, 52]);
ellipse(512, 672, 42, 32, PINK);
ellipse(512, 688, 28, 15, [240, 120, 130]);

// Eyes — big, round, glossy
function eye(cx: number, cy: number) {
  ellipse(cx, cy, 40, 46, [255, 250, 240]);       // eye white rim (puppy look)
  circle(cx, cy + 2, 33, DARK);                   // iris/pupil
  circle(cx - 11, cy - 11, 11, WHITE);            // big highlight
  circle(cx + 11, cy + 11, 5, WHITE, 0.85);       // small highlight
  // upper lash line
  arc(cx, cy - 4, 40, 46, Math.PI * 1.15, Math.PI * 1.85, DARK);
}
eye(415, 450);
eye(609, 450);

// Eyebrow dots (expressive)
ellipse(415, 376, 26, 12, GOLD_L);
ellipse(609, 376, 26, 12, GOLD_L);

// Blush
softEllipse(372, 540, 42, 26, [250, 140, 130], 0.5, 0.5);
softEllipse(652, 540, 42, 26, [250, 140, 130], 0.5, 0.5);

// Whisker dots
for (const [dx, dy] of [[-95, -8], [-100, 12], [-88, 30], [95, -8], [100, 12], [88, 30]]) {
  circle(512 + dx, 605 + dy, 3, [150, 105, 65], 0.7);
}

// ---------- daisy flower crown (originality) ----------
function crownDaisy(cx: number, cy: number, s: number) {
  for (let k = 0; k < 5; k++) {
    const ang = (k / 5) * Math.PI * 2 - Math.PI / 2;
    ellipse(cx + Math.cos(ang) * s * 0.6, cy + Math.sin(ang) * s * 0.6, s * 0.42, s * 0.42, WHITE);
  }
  circle(cx, cy, s * 0.4, [250, 200, 60]);
}
crownDaisy(512, 288, 26);
crownDaisy(430, 316, 19);
crownDaisy(594, 316, 19);
// tiny leaves
poly([[452, 322], [470, 312], [462, 334]], [110, 170, 90]);
poly([[572, 322], [554, 312], [562, 334]], [110, 170, 90]);

// ---------- vignette (gentle, keeps focus centre) ----------
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const dx = (x - 512) / 512, dy = (y - 512) / 512;
    const d = dx * dx + dy * dy;
    if (d > 0.85) {
      const a = Math.min(0.14, (d - 0.85) * 0.35);
      const i = (y * W + x) * 4;
      buf[i] *= 1 - a; buf[i + 1] *= 1 - a; buf[i + 2] *= 1 - a;
    }
  }
}

// ---------- PNG encode (no deps) ----------
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c >>> 0;
}
function crc32(b: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = crcTable[(c ^ b[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

const raw = Buffer.alloc(H * (1 + W * 3));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 3)] = 0; // filter none
  for (let x = 0; x < W; x++) {
    const si = (y * W + x) * 4, di = y * (1 + W * 3) + 1 + x * 3;
    raw[di] = buf[si]; raw[di + 1] = buf[si + 1]; raw[di + 2] = buf[si + 2];
  }
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(raw, { level: 9 })),
  chunk("IEND", Buffer.alloc(0)),
]);

let outDir = "/output";
try { mkdirSync(outDir, { recursive: true }); } catch { outDir = "output"; mkdirSync(outDir, { recursive: true }); }
writeFileSync(`${outDir}/entry.png`, png);
console.log(`wrote ${outDir}/entry.png ${png.length} bytes ${W}x${H}`);
