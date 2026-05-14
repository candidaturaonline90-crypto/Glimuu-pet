/**
 * Gerador de Sprites Placeholder
 * Cria sprites pixel art simples usando Canvas
 * Execute com: pnpm run sprites
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Canvas importado dinamicamente para gracioso fallback
let createCanvas;
try {
  const mod = await import("canvas");
  createCanvas = mod.createCanvas;
} catch {
  createCanvas = null;
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SPRITES_DIR = path.resolve(__dirname, "../../assets/sprites");

// Garante que os diretórios existem
["egg", "emotions", "evolutions"].forEach(dir => {
  const fullPath = path.join(SPRITES_DIR, dir);
  if (!fs.existsSync(fullPath)) fs.mkdirSync(fullPath, { recursive: true });
});

const SIZE = 128;

// === PALETAS DE CORES ===
const CORES = {
  // Ovos
  egg_normal:    { corpo: "#E8D5B7", detalhe: "#C4A882", fundo: "#2C3E50", brilho: "#FFF8E1" },
  egg_cracked:   { corpo: "#C4A882", detalhe: "#8B6914", fundo: "#2C3E50", brilho: "#FFE57F" },
  egg_glowing:   { corpo: "#FFD700", detalhe: "#FF8F00", fundo: "#1A237E", brilho: "#FFFF8D" },

  // Emoções
  happy:      { corpo: "#7BC8A4", olho: "#2C3E50", boca: "#2C3E50", fundo: "#1B5E20", extra: "#A5D6A7" },
  sad:        { corpo: "#90A4AE", olho: "#1565C0", boca: "#37474F", fundo: "#263238", extra: "#B0BEC5" },
  angry:      { corpo: "#EF5350", olho: "#B71C1C", boca: "#7F0000", fundo: "#3E2723", extra: "#FF8A80" },
  sleepy:     { corpo: "#B39DDB", olho: "#4527A0", boca: "#4527A0", fundo: "#1A237E", extra: "#D1C4E9" },
  sick:       { corpo: "#A5D6A7", olho: "#33691E", boca: "#1B5E20", fundo: "#1B5E20", extra: "#69F0AE" },
  hungry:     { corpo: "#FFCC80", olho: "#E65100", boca: "#BF360C", fundo: "#3E2723", extra: "#FFE0B2" },
  thirsty:    { corpo: "#81D4FA", olho: "#01579B", boca: "#0277BD", fundo: "#0D47A1", extra: "#E1F5FE" },
  corrupted:  { corpo: "#CE93D8", olho: "#6A1B9A", boca: "#4A148C", fundo: "#0D0D1A", extra: "#E040FB" },
  excited:    { corpo: "#FFD54F", olho: "#E65100", boca: "#BF360C", fundo: "#1B5E20", extra: "#FFECB3" },
  dead:       { corpo: "#757575", olho: "#212121", boca: "#424242", fundo: "#1A1A1A", extra: "#9E9E9E" },

  // Evoluções
  evo_normal:    { corpo: "#7BC8A4", acento: "#4CAF50", fundo: "#1B5E20", brilho: "#A5D6A7", extra: "#00C853" },
  evo_sombrio:   { corpo: "#546E7A", acento: "#37474F", fundo: "#0D0D1A", brilho: "#78909C", extra: "#263238" },
  evo_mistico:   { corpo: "#AB47BC", acento: "#7B1FA2", fundo: "#1A0D25", brilho: "#CE93D8", extra: "#EA80FC" },
  evo_corrompido:{ corpo: "#C62828", acento: "#7F0000", fundo: "#150505", brilho: "#EF9A9A", extra: "#FF1744" },
};

// === FUNÇÕES DE DESENHO ===

function criarCanvas() {
  const canvas = createCanvas(SIZE, SIZE);
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, SIZE, SIZE);
  return { canvas, ctx };
}

function salvarPNG(canvas, categoria, nome) {
  const filePath = path.join(SPRITES_DIR, categoria, `${nome}.png`);
  const buffer = canvas.toBuffer("image/png");
  fs.writeFileSync(filePath, buffer);
  console.log(`  ✅ ${categoria}/${nome}.png`);
}

// Fundo com gradiente radial
function desenharFundo(ctx, cor1, cor2) {
  const grad = ctx.createRadialGradient(SIZE / 2, SIZE / 2, 5, SIZE / 2, SIZE / 2, SIZE / 2);
  grad.addColorStop(0, cor1);
  grad.addColorStop(1, cor2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, SIZE, SIZE);
}

// Oval com brilho
function desenharOvo(ctx, cx, cy, rx, ry, corCorpo, corBrilho) {
  // Sombra
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.beginPath();
  ctx.ellipse(cx + 3, cy + 5, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // Corpo do ovo
  ctx.fillStyle = corCorpo;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // Brilho
  ctx.fillStyle = corBrilho;
  ctx.beginPath();
  ctx.ellipse(cx - rx * 0.25, cy - ry * 0.3, rx * 0.25, ry * 0.2, -0.5, 0, Math.PI * 2);
  ctx.fill();
}

// Corpo redondo do pet
function desenharCorpoPet(ctx, cx, cy, cor, corAcento) {
  // Sombra
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.beginPath();
  ctx.ellipse(cx + 2, cy + 4, 30, 22, 0, 0, Math.PI * 2);
  ctx.fill();

  // Corpo
  ctx.fillStyle = cor;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 10, 30, 22, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cabeça
  ctx.fillStyle = cor;
  ctx.beginPath();
  ctx.arc(cx, cy - 14, 26, 0, Math.PI * 2);
  ctx.fill();

  // Orelhas
  ctx.fillStyle = corAcento || cor;
  ctx.beginPath();
  ctx.ellipse(cx - 20, cy - 36, 8, 11, -0.3, 0, Math.PI * 2);
  ctx.ellipse(cx + 20, cy - 36, 8, 11, 0.3, 0, Math.PI * 2);
  ctx.fill();

  // Brilho no topo da cabeça
  ctx.fillStyle = "rgba(255,255,255,0.25)";
  ctx.beginPath();
  ctx.arc(cx - 8, cy - 22, 8, 0, Math.PI * 2);
  ctx.fill();
}

// Olhos normais
function desenharOlhos(ctx, cx, cy, corOlho, tamanho = 5) {
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.arc(cx - 9, cy - 14, tamanho + 1, 0, Math.PI * 2);
  ctx.arc(cx + 9, cy - 14, tamanho + 1, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = corOlho;
  ctx.beginPath();
  ctx.arc(cx - 9, cy - 14, tamanho, 0, Math.PI * 2);
  ctx.arc(cx + 9, cy - 14, tamanho, 0, Math.PI * 2);
  ctx.fill();

  // Reflexo
  ctx.fillStyle = "rgba(255,255,255,0.7)";
  ctx.beginPath();
  ctx.arc(cx - 7, cy - 16, 2, 0, Math.PI * 2);
  ctx.arc(cx + 11, cy - 16, 2, 0, Math.PI * 2);
  ctx.fill();
}

// Olhos em X (morto)
function desenharOlhosX(ctx, cx, cy) {
  ctx.strokeStyle = "#212121";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";

  [-9, 9].forEach(ox => {
    ctx.beginPath();
    ctx.moveTo(cx + ox - 4, cy - 18);
    ctx.lineTo(cx + ox + 4, cy - 10);
    ctx.moveTo(cx + ox + 4, cy - 18);
    ctx.lineTo(cx + ox - 4, cy - 10);
    ctx.stroke();
  });
}

// Olhos fechados (dormindo)
function desenharOlhosFechados(ctx, cx, cy) {
  ctx.strokeStyle = "#37474F";
  ctx.lineWidth = 2.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx - 14, cy - 14);
  ctx.lineTo(cx - 4, cy - 14);
  ctx.moveTo(cx + 4, cy - 14);
  ctx.lineTo(cx + 14, cy - 14);
  ctx.stroke();

  // Zzz
  ctx.fillStyle = "rgba(255,255,255,0.6)";
  ctx.font = "bold 10px sans-serif";
  ctx.fillText("z", cx + 20, cy - 20);
  ctx.font = "bold 12px sans-serif";
  ctx.fillText("Z", cx + 26, cy - 28);
}

// Boca sorrindo
function desenharBocaSorrindo(ctx, cx, cy) {
  ctx.strokeStyle = "#2C3E50";
  ctx.lineWidth = 2.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(cx, cy - 5, 8, 0.1, Math.PI - 0.1);
  ctx.stroke();
}

// Boca triste
function desenharBocaTriste(ctx, cx, cy) {
  ctx.strokeStyle = "#37474F";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy + 2, 8, Math.PI + 0.1, -0.1);
  ctx.stroke();
}

// Boca reta (neutra)
function desenharBocaNeutra(ctx, cx, cy) {
  ctx.strokeStyle = "#37474F";
  ctx.lineWidth = 2.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx - 8, cy - 3);
  ctx.lineTo(cx + 8, cy - 3);
  ctx.stroke();
}

// Boca aberta (gritando/animado)
function desenharBocaAberta(ctx, cx, cy, corInterna = "#1a1a1a") {
  ctx.fillStyle = corInterna;
  ctx.beginPath();
  ctx.arc(cx, cy - 3, 9, 0, Math.PI);
  ctx.fill();

  // Dentinhos
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(cx - 7, cy - 4, 4, 4);
  ctx.fillRect(cx - 1, cy - 4, 4, 4);
  ctx.fillRect(cx + 5, cy - 4, 3, 4);
}

// Bochechas coradas
function desenharBochechas(ctx, cx, cy, cor = "#FF8A80") {
  ctx.fillStyle = cor;
  ctx.globalAlpha = 0.4;
  ctx.beginPath();
  ctx.ellipse(cx - 20, cy - 9, 8, 5, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + 20, cy - 9, 8, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1.0;
}

// Partículas/estrelas ao redor
function desenharEstrelas(ctx, cor = "#FFD700", quantidade = 5) {
  ctx.fillStyle = cor;
  for (let i = 0; i < quantidade; i++) {
    const angulo = (i / quantidade) * Math.PI * 2;
    const dist = 50 + Math.random() * 10;
    const x = SIZE / 2 + Math.cos(angulo) * dist;
    const y = SIZE / 2 + Math.sin(angulo) * dist;
    ctx.beginPath();
    ctx.arc(x, y, 2 + Math.random() * 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Aura/brilho ao redor do pet
function desenharAura(ctx, cx, cy, cor, raio = 35) {
  const grad = ctx.createRadialGradient(cx, cy, raio * 0.5, cx, cy, raio * 1.8);
  grad.addColorStop(0, cor + "40");
  grad.addColorStop(1, cor + "00");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, raio * 1.8, 0, Math.PI * 2);
  ctx.fill();
}

// Fumaça/corrupcao no fundo
function desenharCorrupcao(ctx) {
  ctx.fillStyle = "rgba(138,0,0,0.15)";
  for (let i = 0; i < 8; i++) {
    const x = Math.random() * SIZE;
    const y = Math.random() * SIZE;
    ctx.beginPath();
    ctx.arc(x, y, 5 + Math.random() * 10, 0, Math.PI * 2);
    ctx.fill();
  }
}

// === GERADORES ESPECÍFICOS ===

function gerarOvoNormal() {
  const { canvas, ctx } = criarCanvas();
  const c = CORES.egg_normal;
  desenharFundo(ctx, "#2C3E50", "#1A252F");
  desenharOvo(ctx, SIZE / 2, SIZE / 2 + 5, 32, 40, c.corpo, c.brilho);
  // Pintas decorativas
  ctx.fillStyle = c.detalhe + "80";
  ctx.beginPath();
  ctx.ellipse(SIZE / 2 + 12, SIZE / 2 - 5, 5, 7, 0.5, 0, Math.PI * 2);
  ctx.ellipse(SIZE / 2 - 15, SIZE / 2 + 5, 4, 6, -0.3, 0, Math.PI * 2);
  ctx.fill();
  salvarPNG(canvas, "egg", "normal");
}

function gerarOvoRachado() {
  const { canvas, ctx } = criarCanvas();
  const c = CORES.egg_cracked;
  desenharFundo(ctx, "#2C3E50", "#1A252F");
  desenharOvo(ctx, SIZE / 2, SIZE / 2 + 5, 32, 40, c.corpo, c.brilho);
  // Rachaduras
  ctx.strokeStyle = "#5D4037";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(SIZE / 2 - 2, SIZE / 2 - 10);
  ctx.lineTo(SIZE / 2 + 6, SIZE / 2);
  ctx.lineTo(SIZE / 2 - 3, SIZE / 2 + 8);
  ctx.moveTo(SIZE / 2 + 10, SIZE / 2 - 5);
  ctx.lineTo(SIZE / 2 + 18, SIZE / 2 + 3);
  ctx.stroke();
  // Brilho por dentro
  ctx.fillStyle = "rgba(255,235,59,0.3)";
  ctx.beginPath();
  ctx.arc(SIZE / 2 + 2, SIZE / 2 - 2, 8, 0, Math.PI * 2);
  ctx.fill();
  salvarPNG(canvas, "egg", "cracked");
}

function gerarOvoBrilhante() {
  const { canvas, ctx } = criarCanvas();
  const c = CORES.egg_glowing;
  desenharFundo(ctx, "#1A237E", "#0D0D3A");
  // Aura
  desenharAura(ctx, SIZE / 2, SIZE / 2 + 5, "#FFD700", 40);
  desenharOvo(ctx, SIZE / 2, SIZE / 2 + 5, 32, 40, c.corpo, c.brilho);
  desenharEstrelas(ctx, "#FFFF8D", 8);
  salvarPNG(canvas, "egg", "glowing");
}

function gerarEmocaoHappy() {
  const { canvas, ctx } = criarCanvas();
  const c = CORES.happy;
  const cx = SIZE / 2, cy = SIZE / 2 + 8;
  desenharFundo(ctx, "#1B5E20", "#0A2E10");
  desenharCorpoPet(ctx, cx, cy, c.corpo, c.extra);
  desenharBochechas(ctx, cx, cy, "#FF8A80");
  desenharOlhos(ctx, cx, cy, c.olho);
  desenharBocaSorrindo(ctx, cx, cy);
  salvarPNG(canvas, "emotions", "happy");
}

function gerarEmocaoSad() {
  const { canvas, ctx } = criarCanvas();
  const c = CORES.sad;
  const cx = SIZE / 2, cy = SIZE / 2 + 8;
  desenharFundo(ctx, "#263238", "#0D1A20");
  desenharCorpoPet(ctx, cx, cy, c.corpo, c.extra);
  desenharOlhos(ctx, cx, cy, c.olho);
  desenharBocaTriste(ctx, cx, cy);
  // Lágrima
  ctx.fillStyle = "#64B5F6";
  ctx.beginPath();
  ctx.arc(cx - 9, cy - 5, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - 9, cy - 5);
  ctx.lineTo(cx - 9, cy + 2);
  ctx.arc(cx - 9, cy + 2, 2, 0, Math.PI * 2);
  ctx.fill();
  salvarPNG(canvas, "emotions", "sad");
}

function gerarEmocaoAngry() {
  const { canvas, ctx } = criarCanvas();
  const c = CORES.angry;
  const cx = SIZE / 2, cy = SIZE / 2 + 8;
  desenharFundo(ctx, "#3E2723", "#1B0000");
  desenharCorpoPet(ctx, cx, cy, c.corpo, c.extra);
  desenharOlhos(ctx, cx, cy, c.olho, 5);
  // Sobrancelhas raivosas
  ctx.strokeStyle = "#7F0000";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx - 14, cy - 21);
  ctx.lineTo(cx - 4, cy - 18);
  ctx.moveTo(cx + 4, cy - 18);
  ctx.lineTo(cx + 14, cy - 21);
  ctx.stroke();
  desenharBocaAberta(ctx, cx, cy, "#7F0000");
  salvarPNG(canvas, "emotions", "angry");
}

function gerarEmocaoSleepy() {
  const { canvas, ctx } = criarCanvas();
  const c = CORES.sleepy;
  const cx = SIZE / 2, cy = SIZE / 2 + 8;
  desenharFundo(ctx, "#1A237E", "#0A0A3A");
  desenharCorpoPet(ctx, cx, cy, c.corpo, c.extra);
  desenharOlhosFechados(ctx, cx, cy);
  desenharBocaNeutra(ctx, cx, cy);
  salvarPNG(canvas, "emotions", "sleepy");
}

function gerarEmocaoSick() {
  const { canvas, ctx } = criarCanvas();
  const c = CORES.sick;
  const cx = SIZE / 2, cy = SIZE / 2 + 8;
  desenharFundo(ctx, "#1B5E20", "#0A2010");
  desenharCorpoPet(ctx, cx, cy, c.corpo, c.extra);
  desenharOlhos(ctx, cx, cy, c.olho, 4);
  desenharBocaTriste(ctx, cx, cy);
  // Símbolos de doença
  ctx.fillStyle = "#FFEE58";
  ctx.font = "14px sans-serif";
  ctx.fillText("🤢", cx - 7, cy - 28);
  salvarPNG(canvas, "emotions", "sick");
}

function gerarEmocaoHungry() {
  const { canvas, ctx } = criarCanvas();
  const c = CORES.hungry;
  const cx = SIZE / 2, cy = SIZE / 2 + 8;
  desenharFundo(ctx, "#3E2723", "#1B0000");
  desenharCorpoPet(ctx, cx, cy, c.corpo, c.extra);
  desenharOlhos(ctx, cx, cy, c.olho, 5);
  desenharBocaAberta(ctx, cx, cy, "#BF360C");
  // Barriga roncando
  ctx.strokeStyle = "rgba(0,0,0,0.3)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy + 20, 10, 0, Math.PI);
  ctx.stroke();
  salvarPNG(canvas, "emotions", "hungry");
}

function gerarEmocaoThirsty() {
  const { canvas, ctx } = criarCanvas();
  const c = CORES.thirsty;
  const cx = SIZE / 2, cy = SIZE / 2 + 8;
  desenharFundo(ctx, "#0D47A1", "#05165A");
  desenharCorpoPet(ctx, cx, cy, c.corpo, c.extra);
  desenharOlhos(ctx, cx, cy, c.olho, 4);
  desenharBocaAberta(ctx, cx, cy, "#01579B");
  // Suor
  ctx.fillStyle = "#64B5F6";
  ctx.beginPath();
  ctx.arc(cx + 22, cy - 28, 4, 0, Math.PI * 2);
  ctx.fill();
  salvarPNG(canvas, "emotions", "thirsty");
}

function gerarEmocaoCorrupted() {
  const { canvas, ctx } = criarCanvas();
  const c = CORES.corrupted;
  const cx = SIZE / 2, cy = SIZE / 2 + 8;
  desenharFundo(ctx, "#0D0D1A", "#050508");
  desenharCorrupcao(ctx);
  desenharAura(ctx, cx, cy, "#6A1B9A", 35);
  desenharCorpoPet(ctx, cx, cy, c.corpo, c.extra);
  // Olhos roxos/ameaçadores
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.arc(cx - 9, cy - 14, 6, 0, Math.PI * 2);
  ctx.arc(cx + 9, cy - 14, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#6A1B9A";
  ctx.beginPath();
  ctx.arc(cx - 9, cy - 14, 5, 0, Math.PI * 2);
  ctx.arc(cx + 9, cy - 14, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#E040FB";
  ctx.beginPath();
  ctx.arc(cx - 9, cy - 14, 2, 0, Math.PI * 2);
  ctx.arc(cx + 9, cy - 14, 2, 0, Math.PI * 2);
  ctx.fill();
  desenharBocaAberta(ctx, cx, cy, "#4A148C");
  salvarPNG(canvas, "emotions", "corrupted");
}

function gerarEmocaoExcited() {
  const { canvas, ctx } = criarCanvas();
  const c = CORES.excited;
  const cx = SIZE / 2, cy = SIZE / 2 + 8;
  desenharFundo(ctx, "#1B5E20", "#003300");
  desenharEstrelas(ctx, "#FFD700", 8);
  desenharCorpoPet(ctx, cx, cy, c.corpo, c.extra);
  desenharBochechas(ctx, cx, cy, "#FF8A80");
  desenharOlhos(ctx, cx, cy, c.olho, 6);
  desenharBocaAberta(ctx, cx, cy, "#BF360C");
  salvarPNG(canvas, "emotions", "excited");
}

function gerarEmocaoDead() {
  const { canvas, ctx } = criarCanvas();
  const c = CORES.dead;
  const cx = SIZE / 2, cy = SIZE / 2 + 8;
  desenharFundo(ctx, "#1A1A1A", "#000000");
  desenharCorpoPet(ctx, cx, cy, c.corpo, c.extra);
  desenharOlhosX(ctx, cx, cy);
  desenharBocaTriste(ctx, cx, cy);
  // Cruz
  ctx.strokeStyle = "#424242";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 4, cy - 32);
  ctx.lineTo(cx + 4, cy - 32);
  ctx.moveTo(cx, cy - 36);
  ctx.lineTo(cx, cy - 28);
  ctx.stroke();
  salvarPNG(canvas, "emotions", "dead");
}

// === EVOLUÇÕES ===

function gerarEvolucaoNormal() {
  const { canvas, ctx } = criarCanvas();
  const c = CORES.evo_normal;
  const cx = SIZE / 2, cy = SIZE / 2 + 5;
  desenharFundo(ctx, "#1B5E20", "#0A2E10");
  desenharEstrelas(ctx, "#A5D6A7", 6);
  desenharAura(ctx, cx, cy, "#4CAF50", 38);
  desenharCorpoPet(ctx, cx, cy, c.corpo, c.brilho);
  // Coroa simples
  ctx.fillStyle = "#FFD700";
  ctx.beginPath();
  ctx.moveTo(cx - 12, cy - 44);
  ctx.lineTo(cx - 12, cy - 52);
  ctx.lineTo(cx - 6, cy - 48);
  ctx.lineTo(cx, cy - 54);
  ctx.lineTo(cx + 6, cy - 48);
  ctx.lineTo(cx + 12, cy - 52);
  ctx.lineTo(cx + 12, cy - 44);
  ctx.closePath();
  ctx.fill();
  desenharBochechas(ctx, cx, cy, "#FF8A80");
  desenharOlhos(ctx, cx, cy, "#1B5E20", 5);
  desenharBocaSorrindo(ctx, cx, cy);
  salvarPNG(canvas, "evolutions", "normal");
}

function gerarEvolucaoSombrio() {
  const { canvas, ctx } = criarCanvas();
  const c = CORES.evo_sombrio;
  const cx = SIZE / 2, cy = SIZE / 2 + 5;
  desenharFundo(ctx, "#0D0D1A", "#000000");
  desenharAura(ctx, cx, cy, "#37474F", 38);
  desenharCorpoPet(ctx, cx, cy, c.corpo, c.brilho);
  // Chifres sombrios
  ctx.fillStyle = "#263238";
  ctx.beginPath();
  ctx.moveTo(cx - 18, cy - 40);
  ctx.lineTo(cx - 12, cy - 55);
  ctx.lineTo(cx - 6, cy - 42);
  ctx.closePath();
  ctx.moveTo(cx + 6, cy - 42);
  ctx.lineTo(cx + 12, cy - 55);
  ctx.lineTo(cx + 18, cy - 40);
  ctx.closePath();
  ctx.fill();
  // Olhos brilhantes azuis
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.arc(cx - 9, cy - 14, 6, 0, Math.PI * 2);
  ctx.arc(cx + 9, cy - 14, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#42A5F5";
  ctx.beginPath();
  ctx.arc(cx - 9, cy - 14, 5, 0, Math.PI * 2);
  ctx.arc(cx + 9, cy - 14, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.arc(cx - 7, cy - 16, 2, 0, Math.PI * 2);
  ctx.arc(cx + 11, cy - 16, 2, 0, Math.PI * 2);
  ctx.fill();
  desenharBocaNeutra(ctx, cx, cy);
  salvarPNG(canvas, "evolutions", "sombrio");
}

function gerarEvolucaoMistico() {
  const { canvas, ctx } = criarCanvas();
  const c = CORES.evo_mistico;
  const cx = SIZE / 2, cy = SIZE / 2 + 5;
  desenharFundo(ctx, "#1A0D25", "#060010");
  desenharEstrelas(ctx, "#EA80FC", 10);
  desenharAura(ctx, cx, cy, "#AB47BC", 40);
  desenharCorpoPet(ctx, cx, cy, c.corpo, c.brilho);
  // Aura extra
  ctx.strokeStyle = "#EA80FC";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.arc(cx, cy - 14, 30, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // Estrela na testa
  ctx.fillStyle = "#FFD700";
  ctx.font = "bold 12px sans-serif";
  ctx.fillText("★", cx - 5, cy - 30);
  desenharOlhos(ctx, cx, cy, "#4A148C", 5);
  desenharBocaSorrindo(ctx, cx, cy);
  salvarPNG(canvas, "evolutions", "mistico");
}

function gerarEvolucaoCorrempido() {
  const { canvas, ctx } = criarCanvas();
  const c = CORES.evo_corrompido;
  const cx = SIZE / 2, cy = SIZE / 2 + 5;
  desenharFundo(ctx, "#150505", "#000000");
  desenharCorrupcao(ctx);
  desenharAura(ctx, cx, cy, "#B71C1C", 40);
  desenharCorpoPet(ctx, cx, cy, c.corpo, c.brilho);
  // Chifres corrompidos
  ctx.fillStyle = "#7F0000";
  ctx.beginPath();
  ctx.moveTo(cx - 15, cy - 42);
  ctx.lineTo(cx - 8, cy - 60);
  ctx.lineTo(cx - 2, cy - 40);
  ctx.closePath();
  ctx.moveTo(cx + 2, cy - 40);
  ctx.lineTo(cx + 8, cy - 60);
  ctx.lineTo(cx + 15, cy - 42);
  ctx.closePath();
  ctx.fill();
  // Olhos vermelhos
  ctx.fillStyle = "#FF1744";
  ctx.beginPath();
  ctx.arc(cx - 9, cy - 14, 6, 0, Math.PI * 2);
  ctx.arc(cx + 9, cy - 14, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#FFCDD2";
  ctx.beginPath();
  ctx.arc(cx - 7, cy - 16, 2, 0, Math.PI * 2);
  ctx.arc(cx + 11, cy - 16, 2, 0, Math.PI * 2);
  ctx.fill();
  desenharBocaAberta(ctx, cx, cy, "#7F0000");
  salvarPNG(canvas, "evolutions", "corrompido");
}

// === FUNÇÃO PRINCIPAL ===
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

// Execução direta
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  gerarTodosSprites().catch(console.error);
}
