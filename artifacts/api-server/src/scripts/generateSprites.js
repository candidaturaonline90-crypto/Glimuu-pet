/**
 * Gerador de Sprites Placeholder
 * Cria sprites pixel art simples via PNG puro (sem canvas nativo)
 * Execute com: pnpm run sprites
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import zlib from "node:zlib";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SPRITES_DIR = path.resolve(__dirname, "../../assets/sprites");

["egg", "emotions", "evolutions"].forEach(dir => {
  const p = path.join(SPRITES_DIR, dir);
  if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true });
});

const SIZE = 128;

// ============================================================
// Tiny pure-JS PNG encoder (no deps)
// ============================================================

function encodePNG(pixels, w, h) {
  // pixels: Uint8Array of RGBA values, length = w*h*4
  const SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  function chunk(type, data) {
    const typeBuf = Buffer.from(type, "ascii");
    const crcBuf = Buffer.alloc(4);
    const crc = crc32(Buffer.concat([typeBuf, data]));
    crcBuf.writeUInt32BE(crc >>> 0, 0);
    const lenBuf = Buffer.alloc(4);
    lenBuf.writeUInt32BE(data.length, 0);
    return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
  }

  // IHDR
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;  // bit depth
  ihdr[9] = 2;  // color type: RGB (we'll drop alpha for simplicity — embed as RGB)
  ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;

  // Build raw scanlines (filter byte 0 + RGB)
  const raw = Buffer.alloc(h * (1 + w * 3));
  for (let y = 0; y < h; y++) {
    raw[y * (1 + w * 3)] = 0; // filter=None
    for (let x = 0; x < w; x++) {
      const src = (y * w + x) * 4;
      const dst = y * (1 + w * 3) + 1 + x * 3;
      raw[dst]   = pixels[src];
      raw[dst+1] = pixels[src+1];
      raw[dst+2] = pixels[src+2];
    }
  }

  const compressed = zlib.deflateSync(raw, { level: 6 });
  const idat = chunk("IDAT", compressed);
  const iend = chunk("IEND", Buffer.alloc(0));

  return Buffer.concat([SIGNATURE, chunk("IHDR", ihdr), idat, iend]);
}

// CRC32 table
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

// ============================================================
// Drawing helpers — operate on a pixel buffer
// ============================================================

class Canvas {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.pixels = new Uint8Array(w * h * 4);
  }

  _set(x, y, r, g, b, a = 255) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4;
    const ao = a / 255;
    const ai = 1 - ao;
    this.pixels[i]   = Math.round(this.pixels[i]   * ai + r * ao);
    this.pixels[i+1] = Math.round(this.pixels[i+1] * ai + g * ao);
    this.pixels[i+2] = Math.round(this.pixels[i+2] * ai + b * ao);
    this.pixels[i+3] = Math.min(255, this.pixels[i+3] + a);
  }

  fill(r, g, b) {
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++)
        this._set(x, y, r, g, b);
  }

  fillRect(x1, y1, w, h, r, g, b, a = 255) {
    for (let y = y1; y < y1 + h; y++)
      for (let x = x1; x < x1 + w; x++)
        this._set(x, y, r, g, b, a);
  }

  circle(cx, cy, radius, r, g, b, a = 255) {
    for (let y = -radius; y <= radius; y++)
      for (let x = -radius; x <= radius; x++)
        if (x*x + y*y <= radius*radius)
          this._set(cx+x, cy+y, r, g, b, a);
  }

  ellipse(cx, cy, rx, ry, r, g, b, a = 255) {
    for (let y = -ry; y <= ry; y++)
      for (let x = -rx; x <= rx; x++)
        if ((x/rx)*(x/rx) + (y/ry)*(y/ry) <= 1)
          this._set(cx+x, cy+y, r, g, b, a);
  }

  strokeCircle(cx, cy, radius, r, g, b, thickness = 2) {
    for (let angle = 0; angle < 360; angle += 0.5) {
      const rad = angle * Math.PI / 180;
      for (let t = -thickness/2; t <= thickness/2; t++) {
        const rr = radius + t;
        this._set(Math.round(cx + rr * Math.cos(rad)), Math.round(cy + rr * Math.sin(rad)), r, g, b);
      }
    }
  }

  line(x1, y1, x2, y2, r, g, b, thickness = 2) {
    const dx = x2 - x1, dy = y2 - y1;
    const steps = Math.max(Math.abs(dx), Math.abs(dy));
    if (steps === 0) return;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = Math.round(x1 + dx * t);
      const py = Math.round(y1 + dy * t);
      for (let tx = -Math.floor(thickness/2); tx <= Math.floor(thickness/2); tx++)
        for (let ty = -Math.floor(thickness/2); ty <= Math.floor(thickness/2); ty++)
          this._set(px+tx, py+ty, r, g, b);
    }
  }

  // Radial gradient fill (approximate)
  radialGrad(cx, cy, r1, r2, col1, col2) {
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const d = Math.sqrt((x-cx)**2 + (y-cy)**2);
        const t = Math.max(0, Math.min(1, (d - r1) / (r2 - r1)));
        const r = Math.round(col1[0] * (1-t) + col2[0] * t);
        const g = Math.round(col1[1] * (1-t) + col2[1] * t);
        const b = Math.round(col1[2] * (1-t) + col2[2] * t);
        this._set(x, y, r, g, b);
      }
    }
  }

  toPNG() { return encodePNG(this.pixels, this.w, this.h); }
}

function hex(h) {
  const v = parseInt(h.replace("#",""), 16);
  return [(v>>16)&255, (v>>8)&255, v&255];
}

function save(c, categoria, nome) {
  const filePath = path.join(SPRITES_DIR, categoria, `${nome}.png`);
  fs.writeFileSync(filePath, c.toPNG());
  console.log(`  ✅ ${categoria}/${nome}.png`);
}

// ============================================================
// Shared pet body drawing
// ============================================================

function drawBody(c, cx, cy, bodyCol, glowCol) {
  // Glow aura
  c.circle(cx, cy-10, 38, ...hex(glowCol), 60);
  // Body (torso ellipse)
  c.ellipse(cx, cy+8, 26, 30, ...hex(bodyCol));
  // Head circle
  c.circle(cx, cy-14, 28, ...hex(bodyCol));
  // Ear left
  c.ellipse(cx-18, cy-36, 8, 12, ...hex(bodyCol));
  // Ear right
  c.ellipse(cx+18, cy-36, 8, 12, ...hex(bodyCol));
  // Highlight
  c.circle(cx-8, cy-22, 6, 255, 255, 255, 40);
}

function drawEyes(c, cx, cy, irisCol) {
  const [ir,ig,ib] = hex(irisCol);
  // Whites
  c.ellipse(cx-10, cy-14, 7, 7, 255, 255, 255);
  c.ellipse(cx+10, cy-14, 7, 7, 255, 255, 255);
  // Iris
  c.circle(cx-10, cy-14, 5, ir, ig, ib);
  c.circle(cx+10, cy-14, 5, ir, ig, ib);
  // Pupil
  c.circle(cx-9, cy-15, 2, 10, 10, 10);
  c.circle(cx+11, cy-15, 2, 10, 10, 10);
  // Shine
  c.circle(cx-7, cy-17, 1, 255, 255, 255);
  c.circle(cx+13, cy-17, 1, 255, 255, 255);
}

function drawSmile(c, cx, cy, col) {
  const [r,g,b] = hex(col);
  for (let i = 0; i < 12; i++) {
    const a = Math.PI * 0.1 + i * (Math.PI * 0.8 / 11);
    const px = cx + Math.round(10 * Math.cos(a));
    const py = (cy - 2) + Math.round(6 * Math.sin(a));
    c._set(px, py, r, g, b);
    c._set(px, py+1, r, g, b);
  }
}

function drawSad(c, cx, cy, col) {
  const [r,g,b] = hex(col);
  for (let i = 0; i < 12; i++) {
    const a = Math.PI * 1.1 + i * (Math.PI * 0.8 / 11);
    const px = cx + Math.round(10 * Math.cos(a));
    const py = (cy + 6) + Math.round(6 * Math.sin(a));
    c._set(px, py, r, g, b);
    c._set(px, py-1, r, g, b);
  }
}

function drawFlatMouth(c, cx, cy, col) {
  c.line(cx-8, cy+1, cx+8, cy+1, ...hex(col), 2);
}

function drawClosedEyes(c, cx, cy) {
  c.line(cx-15, cy-14, cx-5, cy-14, 20, 20, 20, 255, 2);
  c.line(cx+5, cy-14, cx+15, cy-14, 20, 20, 20, 255, 2);
}

function drawXEyes(c, cx, cy) {
  c.line(cx-14, cy-18, cx-6, cy-10, 20, 20, 20, 255, 2);
  c.line(cx-6, cy-18, cx-14, cy-10, 20, 20, 20, 255, 2);
  c.line(cx+6, cy-18, cx+14, cy-10, 20, 20, 20, 255, 2);
  c.line(cx+14, cy-18, cx+6, cy-10, 20, 20, 20, 255, 2);
}

// Stars in background
function drawStars(c, col, count) {
  const [r,g,b] = hex(col);
  const rng = mulberry32(42);
  for (let i = 0; i < count; i++) {
    const sx = Math.floor(rng() * SIZE);
    const sy = Math.floor(rng() * SIZE);
    const sz = rng() > 0.7 ? 2 : 1;
    c.circle(sx, sy, sz, r, g, b, Math.floor(100 + rng() * 155));
  }
}

function mulberry32(seed) {
  return function() {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

// ============================================================
// === OVOs ===
// ============================================================

function gerarOvoNormal() {
  const c = new Canvas(SIZE, SIZE);
  c.radialGrad(SIZE/2, SIZE/2, 10, SIZE/2, hex("#2C3E50"), hex("#1a2634"));
  // Egg shape
  c.ellipse(SIZE/2, SIZE/2+8, 28, 36, ...hex("#E8D5B7"));
  c.ellipse(SIZE/2, SIZE/2-4, 24, 28, ...hex("#EDE0C8"));
  // Spots
  c.circle(SIZE/2-10, SIZE/2+4, 4, ...hex("#C4A882"), 120);
  c.circle(SIZE/2+8, SIZE/2+10, 3, ...hex("#C4A882"), 120);
  // Shine
  c.circle(SIZE/2-8, SIZE/2-10, 5, 255, 255, 255, 80);
  save(c, "egg", "normal");
}

function gerarOvoRachado() {
  const c = new Canvas(SIZE, SIZE);
  c.radialGrad(SIZE/2, SIZE/2, 10, SIZE/2, hex("#2C3E50"), hex("#1a2634"));
  c.ellipse(SIZE/2, SIZE/2+8, 28, 36, ...hex("#C4A882"));
  c.ellipse(SIZE/2, SIZE/2-4, 24, 28, ...hex("#D4B896"));
  // Crack lines
  c.line(SIZE/2, SIZE/2-20, SIZE/2-8, SIZE/2, ...hex("#8B6914"), 2);
  c.line(SIZE/2-8, SIZE/2, SIZE/2+4, SIZE/2+12, ...hex("#8B6914"), 2);
  c.line(SIZE/2, SIZE/2-20, SIZE/2+6, SIZE/2-8, ...hex("#8B6914"), 2);
  c.circle(SIZE/2-8, SIZE/2, 5, 255, 255, 255, 30);
  save(c, "egg", "cracked");
}

function gerarOvoBrilhante() {
  const c = new Canvas(SIZE, SIZE);
  c.radialGrad(SIZE/2, SIZE/2, 5, SIZE/2, hex("#1A237E"), hex("#0d1257"));
  drawStars(c, "#7986CB", 15);
  // Glow
  c.circle(SIZE/2, SIZE/2+4, 38, ...hex("#FF8F00"), 60);
  c.ellipse(SIZE/2, SIZE/2+8, 28, 36, ...hex("#FFD700"));
  c.ellipse(SIZE/2, SIZE/2-4, 24, 28, ...hex("#FFEE58"));
  // Sparkles
  for (const [sx, sy] of [[SIZE/2-20, SIZE/2-20],[SIZE/2+22, SIZE/2-15],[SIZE/2-15, SIZE/2+25]]) {
    c.circle(sx, sy, 3, 255, 255, 200, 200);
    c.line(sx-6, sy, sx+6, sy, 255, 255, 200, 120);
    c.line(sx, sy-6, sx, sy+6, 255, 255, 200, 120);
  }
  c.circle(SIZE/2-8, SIZE/2-10, 6, 255, 255, 255, 100);
  save(c, "egg", "glowing");
}

// ============================================================
// === EMOÇÕES ===
// ============================================================

function emocaoBase(bg1, bg2) {
  const c = new Canvas(SIZE, SIZE);
  c.radialGrad(SIZE/2, SIZE/2, 10, SIZE/2, hex(bg1), hex(bg2));
  return c;
}

const CX = SIZE/2, CY = SIZE/2 + 2;

function gerarEmocaoHappy() {
  const c = emocaoBase("#1B5E20", "#0a2e10");
  drawBody(c, CX, CY, "#7BC8A4", "#A5D6A7");
  drawEyes(c, CX, CY, "#2C3E50");
  drawSmile(c, CX, CY+4, "#2C3E50");
  // Cheeks
  c.circle(CX-20, CY-5, 7, 255, 120, 120, 80);
  c.circle(CX+20, CY-5, 7, 255, 120, 120, 80);
  save(c, "emotions", "happy");
}

function gerarEmocaoSad() {
  const c = emocaoBase("#263238", "#141f23");
  drawBody(c, CX, CY, "#90A4AE", "#B0BEC5");
  drawEyes(c, CX, CY, "#1565C0");
  drawSad(c, CX, CY+4, "#37474F");
  // Tears
  c.ellipse(CX-10, CY-4, 2, 4, ...hex("#64B5F6"), 180);
  c.ellipse(CX+10, CY-4, 2, 4, ...hex("#64B5F6"), 180);
  save(c, "emotions", "sad");
}

function gerarEmocaoAngry() {
  const c = emocaoBase("#3E2723", "#1c0f0a");
  drawBody(c, CX, CY, "#EF5350", "#FF8A80");
  // Angry brows
  c.line(CX-16, CY-24, CX-5, CY-18, 80, 0, 0, 255, 3);
  c.line(CX+5, CY-18, CX+16, CY-24, 80, 0, 0, 255, 3);
  drawEyes(c, CX, CY, "#7F0000");
  drawFlatMouth(c, CX, CY+4, "#7F0000");
  // Steam
  for (const sx of [CX-15, CX, CX+15]) {
    c.line(sx, CY-48, sx-3, CY-58, ...hex("#FF8A80"), 2);
  }
  save(c, "emotions", "angry");
}

function gerarEmocaoSleepy() {
  const c = emocaoBase("#1A237E", "#0d1257");
  drawStars(c, "#7986CB", 10);
  drawBody(c, CX, CY, "#B39DDB", "#D1C4E9");
  drawClosedEyes(c, CX, CY);
  drawFlatMouth(c, CX, CY+4, "#4527A0");
  // Z bubbles
  c.circle(CX+26, CY-30, 5, ...hex("#9575CD"), 180);
  c.circle(CX+34, CY-42, 7, ...hex("#9575CD"), 160);
  c.circle(CX+42, CY-56, 9, ...hex("#9575CD"), 140);
  save(c, "emotions", "sleepy");
}

function gerarEmocaoSick() {
  const c = emocaoBase("#1B5E20", "#0a2e10");
  drawBody(c, CX, CY, "#A5D6A7", "#C8E6C9");
  drawEyes(c, CX, CY, "#33691E");
  drawSad(c, CX, CY+4, "#1B5E20");
  // Green sick circles
  c.circle(CX-22, CY-8, 8, ...hex("#69F0AE"), 100);
  c.circle(CX+22, CY-8, 8, ...hex("#69F0AE"), 100);
  // Swirl dots on cheek
  c.circle(CX-18, CY-6, 3, ...hex("#00C853"), 160);
  c.circle(CX+18, CY-6, 3, ...hex("#00C853"), 160);
  save(c, "emotions", "sick");
}

function gerarEmocaoHungry() {
  const c = emocaoBase("#3E2723", "#1c0f0a");
  drawBody(c, CX, CY, "#FFCC80", "#FFE0B2");
  drawEyes(c, CX, CY, "#E65100");
  // Open mouth with drool
  c.ellipse(CX, CY+6, 10, 8, 40, 10, 10);
  c.ellipse(CX, CY+10, 7, 5, 200, 50, 50);
  c.line(CX+4, CY+14, CX+4, CY+22, ...hex("#81D4FA"), 3);
  // Fork & knife icons
  c.line(CX-30, CY+15, CX-30, CY+35, ...hex("#FFD54F"), 3);
  c.line(CX+30, CY+15, CX+30, CY+35, ...hex("#FFD54F"), 3);
  save(c, "emotions", "hungry");
}

function gerarEmocaoThirsty() {
  const c = emocaoBase("#0D47A1", "#071c40");
  drawBody(c, CX, CY, "#81D4FA", "#E1F5FE");
  drawEyes(c, CX, CY, "#01579B");
  // Dry cracked mouth
  c.line(CX-8, CY+3, CX+8, CY+3, 50, 80, 120, 255, 2);
  c.line(CX-3, CY+3, CX-5, CY+7, 50, 80, 120, 255, 2);
  c.line(CX+3, CY+3, CX+5, CY+7, 50, 80, 120, 255, 2);
  // Water drop
  c.circle(CX+28, CY-15, 8, ...hex("#29B6F6"), 200);
  c.ellipse(CX+28, CY-26, 4, 7, ...hex("#29B6F6"), 200);
  save(c, "emotions", "thirsty");
}

function gerarEmocaoCorrupted() {
  const c = emocaoBase("#0D0D1A", "#050510");
  drawStars(c, "#CE93D8", 8);
  // Purple aura
  c.circle(CX, CY-10, 44, ...hex("#7B1FA2"), 80);
  drawBody(c, CX, CY, "#CE93D8", "#E040FB");
  drawEyes(c, CX, CY, "#6A1B9A");
  // Spiral pupils
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    c._set(CX-10 + Math.round(3*Math.cos(a)), CY-14 + Math.round(3*Math.sin(a)), 60, 0, 80);
    c._set(CX+10 + Math.round(3*Math.cos(a)), CY-14 + Math.round(3*Math.sin(a)), 60, 0, 80);
  }
  drawFlatMouth(c, CX, CY+4, "#6A1B9A");
  // Corruption dots
  for (const [px, py] of [[CX-25,CY-5],[CX+25,CY-5],[CX-20,CY+20],[CX+20,CY+20]]) {
    c.circle(px, py, 4, ...hex("#E040FB"), 160);
  }
  save(c, "emotions", "corrupted");
}

function gerarEmocaoExcited() {
  const c = emocaoBase("#1B5E20", "#0a2e10");
  // Sparkles bg
  for (const [px, py] of [[15,15],[110,20],[20,100],[105,95],[60,10]]) {
    c.circle(px, py, 3, ...hex("#FFD54F"), 180);
    c.line(px-6, py, px+6, py, ...hex("#FFD54F"), 1);
    c.line(px, py-6, px, py+6, ...hex("#FFD54F"), 1);
  }
  drawBody(c, CX, CY, "#FFD54F", "#FFECB3");
  drawEyes(c, CX, CY, "#E65100");
  // Big smile
  drawSmile(c, CX, CY+2, "#E65100");
  // Action lines
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    const r1 = 44, r2 = 54;
    c.line(CX + r1*Math.cos(a), CY-10 + r1*Math.sin(a), CX + r2*Math.cos(a), CY-10 + r2*Math.sin(a), ...hex("#FFD54F"), 2);
  }
  save(c, "emotions", "excited");
}

function gerarEmocaoDead() {
  const c = emocaoBase("#1A1A1A", "#0d0d0d");
  drawBody(c, CX, CY, "#757575", "#9E9E9E");
  drawXEyes(c, CX, CY);
  drawFlatMouth(c, CX, CY+4, "#424242");
  // Skull above head
  c.circle(CX, CY-55, 10, ...hex("#E0E0E0"), 180);
  c.fillRect(CX-6, CY-50, 12, 6, ...hex("#E0E0E0"), 180);
  c.circle(CX-4, CY-53, 2, 20, 20, 20);
  c.circle(CX+4, CY-53, 2, 20, 20, 20);
  save(c, "emotions", "dead");
}

// ============================================================
// === EVOLUÇÕES ===
// ============================================================

function gerarEvolucaoNormal() {
  const c = new Canvas(SIZE, SIZE);
  c.radialGrad(SIZE/2, SIZE/2, 10, SIZE/2, hex("#1B5E20"), hex("#0a2e10"));
  drawStars(c, "#A5D6A7", 8);
  drawBody(c, CX, CY, "#7BC8A4", "#A5D6A7");
  // Crown
  c.fillRect(CX-14, CY-48, 28, 10, ...hex("#FFD700"));
  c.fillRect(CX-14, CY-56, 6, 10, ...hex("#FFD700"));
  c.fillRect(CX-3, CY-58, 6, 12, ...hex("#FFD700"));
  c.fillRect(CX+8, CY-56, 6, 10, ...hex("#FFD700"));
  c.circle(CX, CY-52, 3, ...hex("#FF6F00"));
  drawEyes(c, CX, CY, "#1B5E20");
  drawSmile(c, CX, CY+4, "#1B5E20");
  // Leaf ornaments
  c.ellipse(CX-35, CY+5, 10, 6, ...hex("#4CAF50"), 200);
  c.ellipse(CX+35, CY+5, 10, 6, ...hex("#4CAF50"), 200);
  save(c, "evolutions", "normal");
}

function gerarEvolucaoSombrio() {
  const c = new Canvas(SIZE, SIZE);
  c.fill(...hex("#0D0D1A"));
  drawStars(c, "#546E7A", 12);
  // Dark fog
  c.circle(CX, CY, 48, ...hex("#37474F"), 60);
  drawBody(c, CX, CY, "#546E7A", "#78909C");
  // Hood/cloak
  c.ellipse(CX, CY-30, 35, 20, ...hex("#263238"), 200);
  c.fillRect(CX-30, CY-30, 60, 25, ...hex("#263238"), 200);
  drawEyes(c, CX, CY, "#B0BEC5");
  // Glowing eyes override
  c.circle(CX-10, CY-14, 5, ...hex("#78909C"), 255);
  c.circle(CX+10, CY-14, 5, ...hex("#78909C"), 255);
  c.circle(CX-9, CY-15, 2, 200, 230, 240);
  c.circle(CX+11, CY-15, 2, 200, 230, 240);
  drawFlatMouth(c, CX, CY+4, "#78909C");
  // Shadow tendrils
  for (let i = 0; i < 5; i++) {
    const a = Math.PI + i * Math.PI / 5;
    c.line(CX + 35*Math.cos(a), CY+8 + 35*Math.sin(a), CX + 50*Math.cos(a), CY+8 + 50*Math.sin(a), ...hex("#546E7A"), 2);
  }
  save(c, "evolutions", "sombrio");
}

function gerarEvolucaoMistico() {
  const c = new Canvas(SIZE, SIZE);
  c.radialGrad(SIZE/2, SIZE/2, 5, SIZE/2, hex("#1A0D25"), hex("#060010"));
  drawStars(c, "#EA80FC", 14);
  // Mystic aura
  c.circle(CX, CY-10, 45, ...hex("#AB47BC"), 80);
  c.strokeCircle(CX, CY-10, 42, ...hex("#EA80FC"), 2);
  drawBody(c, CX, CY, "#AB47BC", "#CE93D8");
  // Third eye
  c.ellipse(CX, CY-32, 6, 4, ...hex("#FFD700"), 220);
  c.circle(CX, CY-32, 3, 100, 0, 150);
  c.circle(CX+1, CY-33, 1, 255, 255, 200);
  // Star on forehead
  drawEyes(c, CX, CY, "#4A148C");
  drawSmile(c, CX, CY+4, "#4A148C");
  // Orbiting stars
  for (let i = 0; i < 3; i++) {
    const a = i * 2 * Math.PI / 3;
    const px = CX + 48 * Math.cos(a);
    const py = (CY-10) + 48 * Math.sin(a);
    c.circle(px, py, 4, ...hex("#FFD700"), 200);
    c.line(px-5, py, px+5, py, ...hex("#FFD700"), 1);
    c.line(px, py-5, px, py+5, ...hex("#FFD700"), 1);
  }
  save(c, "evolutions", "mistico");
}

function gerarEvolucaoCorrempido() {
  const c = new Canvas(SIZE, SIZE);
  c.fill(...hex("#150505"));
  // Corruption cracks
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    c.line(CX, CY, CX + 60*Math.cos(a), CY + 60*Math.sin(a), ...hex("#7F0000"), 2);
  }
  c.circle(CX, CY-10, 46, ...hex("#B71C1C"), 70);
  drawBody(c, CX, CY, "#C62828", "#EF9A9A");
  // Horns
  c.ellipse(CX-18, CY-54, 5, 12, ...hex("#7F0000"));
  c.ellipse(CX+18, CY-54, 5, 12, ...hex("#7F0000"));
  // Red glowing eyes
  c.circle(CX-10, CY-14, 7, ...hex("#FF1744"));
  c.circle(CX+10, CY-14, 7, ...hex("#FF1744"));
  c.circle(CX-10, CY-14, 4, 255, 100, 100);
  c.circle(CX+10, CY-14, 4, 255, 100, 100);
  c.circle(CX-9, CY-15, 2, 255, 255, 255, 180);
  c.circle(CX+11, CY-15, 2, 255, 255, 255, 180);
  // Evil grin
  c.line(CX-10, CY+3, CX+10, CY+3, 80, 0, 0, 255, 2);
  c.line(CX-10, CY+3, CX-13, CY-1, 80, 0, 0, 255, 2);
  c.line(CX+10, CY+3, CX+13, CY-1, 80, 0, 0, 255, 2);
  // Black wings outline
  for (let i = 0; i < 10; i++) {
    const a = Math.PI * 0.6 + i * Math.PI * 0.5 / 9;
    const r = 45 + (i % 3) * 8;
    c._set(CX - r * Math.cos(a), CY-10 + r * Math.sin(a), 60, 0, 0);
    c._set(CX + r * Math.cos(a), CY-10 + r * Math.sin(a), 60, 0, 0);
  }
  save(c, "evolutions", "corrompido");
}

// ============================================================
// === FUNÇÃO PRINCIPAL ===
// ============================================================

export async function gerarTodosSprites() {
  console.log("\n🎨 Gerando sprites...\n");

  console.log("🥚 Ovos:");
  gerarOvoNormal();
  gerarOvoRachado();
  gerarOvoBrilhante();

  console.log("\n😊 Emoções:");
  gerarEmocaoHappy();
  gerarEmocaoSad();
  gerarEmocaoAngry();
  gerarEmocaoSleepy();
  gerarEmocaoSick();
  gerarEmocaoHungry();
  gerarEmocaoThirsty();
  gerarEmocaoCorrupted();
  gerarEmocaoExcited();
  gerarEmocaoDead();

  console.log("\n✨ Evoluções:");
  gerarEvolucaoNormal();
  gerarEvolucaoSombrio();
  gerarEvolucaoMistico();
  gerarEvolucaoCorrempido();

  console.log("\n✅ Todos os sprites gerados com sucesso!\n");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  gerarTodosSprites().catch(console.error);
}
