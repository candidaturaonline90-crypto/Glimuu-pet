/**
 * Renderizador de Canvas
 * Gera imagens dinâmicas do pet card
 * Funciona sem canvas (fallback gracioso se módulo nativo não estiver disponível)
 */

import fs from "node:fs";
import path from "node:path";
import { obterSpritePath } from "./spriteManager.js";
import { calcularStatus } from "../models/Pet.js";

// Canvas é carregado dinamicamente para não travar se não estiver disponível
let _canvasModule = null;
async function getCanvas() {
  if (_canvasModule === null) {
    try {
      _canvasModule = await import("canvas");
    } catch {
      _canvasModule = false; // marca como não disponível
    }
  }
  return _canvasModule || null;
}

// Dimensões do card
const CARD_W = 520;
const CARD_H = 290;

// Paleta de cores por caminho de evolução
const PALETAS = {
  normal:    { bg1: "#1a3a2a", bg2: "#0d1f15", accent: "#7BC8A4", text: "#e8f5e9", bar: "#4CAF50", barBg: "#1b5e20", frame: "#2e7d32" },
  sombrio:   { bg1: "#1a1a2e", bg2: "#0d0d1a", accent: "#7986CB", text: "#e8eaf6", bar: "#5C6BC0", barBg: "#1a237e", frame: "#283593" },
  mistico:   { bg1: "#2e1a3a", bg2: "#1a0d25", accent: "#CE93D8", text: "#f3e5f5", bar: "#AB47BC", barBg: "#4a148c", frame: "#6a1b9a" },
  corrompido:{ bg1: "#2a0a0a", bg2: "#150505", accent: "#EF9A9A", text: "#ffebee", bar: "#E53935", barBg: "#7f0000", frame: "#b71c1c" },
};

/**
 * Gera o card do pet como Buffer PNG.
 * Retorna null se canvas não estiver disponível.
 * @param {Object} pet - dados do pet
 * @returns {Buffer|null}
 */
export async function gerarCardPet(pet) {
  const canvas = await getCanvas();
  if (!canvas) return null;

  const { createCanvas, loadImage } = canvas;

  const c = createCanvas(CARD_W, CARD_H);
  const ctx = c.getContext("2d");

  const status = calcularStatus(pet);
  const paleta = PALETAS[pet.caminho_evolucao] || PALETAS.normal;

  // === FUNDO COM GRADIENTE ===
  const gradBg = ctx.createLinearGradient(0, 0, CARD_W, CARD_H);
  gradBg.addColorStop(0, paleta.bg1);
  gradBg.addColorStop(1, paleta.bg2);
  ctx.fillStyle = gradBg;
  ctx.beginPath();
  roundedRect(ctx, 0, 0, CARD_W, CARD_H, 16);
  ctx.fill();

  // === BORDA ===
  ctx.strokeStyle = paleta.frame;
  ctx.lineWidth = 3;
  ctx.beginPath();
  roundedRect(ctx, 2, 2, CARD_W - 4, CARD_H - 4, 14);
  ctx.stroke();

  // === PAINEL ESQUERDO ===
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.beginPath();
  roundedRect(ctx, 12, 12, 170, CARD_H - 24, 10);
  ctx.fill();

  // === SPRITE DO PET ===
  try {
    const spritePath = obterSpritePath(pet, status);
    if (spritePath && fs.existsSync(spritePath)) {
      const sprite = await loadImage(spritePath);
      const spriteSize = 130;
      ctx.drawImage(sprite, 12 + (170 - spriteSize) / 2, (CARD_H - spriteSize) / 2, spriteSize, spriteSize);
    } else {
      desenharPlaceholderPet(ctx, paleta, status);
    }
  } catch {
    desenharPlaceholderPet(ctx, paleta, status);
  }

  // === INFO (DIREITA) ===
  const infoX = 195;

  ctx.fillStyle = paleta.accent;
  ctx.font = "bold 22px sans-serif";
  ctx.fillText(truncarTexto(ctx, pet.nome, 300), infoX, 42);

  ctx.fillStyle = paleta.text;
  ctx.font = "13px sans-serif";
  ctx.fillText(`Nível ${pet.nivel}  •  ${nomeEvolucaoSimples(pet.evolucao, pet.caminho_evolucao)}`, infoX, 64);

  ctx.fillStyle = paleta.accent;
  ctx.font = "12px sans-serif";
  ctx.fillText(`✦ ${capitalizar(pet.personalidade)}`, infoX, 82);

  ctx.fillStyle = paleta.frame;
  ctx.fillRect(infoX, 90, CARD_W - infoX - 15, 1);

  // === BARRAS DE STATS ===
  const stats = [
    { label: "🍖 Fome",  valor: pet.fome },
    { label: "💧 Sede",  valor: pet.sede },
    { label: "😊 Feliz", valor: pet.felicidade },
    { label: "🧠 Sanid", valor: pet.sanidade },
    { label: "❤️ Saúde", valor: pet.saude },
    { label: "⚡ Energ", valor: pet.energia },
  ];

  let barY = 105;
  for (const stat of stats) {
    const pct = Math.max(0, Math.min(1, stat.valor / 100));
    const barW = 210;
    const barH = 10;
    const barX = infoX + 55;

    ctx.fillStyle = paleta.text;
    ctx.font = "11px sans-serif";
    ctx.fillText(stat.label, infoX, barY + 9);

    ctx.fillStyle = paleta.barBg;
    ctx.beginPath();
    roundedRect(ctx, barX, barY, barW, barH, 5);
    ctx.fill();

    const barColor = pct > 0.6 ? paleta.bar : pct > 0.3 ? "#FFA726" : "#EF5350";
    ctx.fillStyle = barColor;
    if (pct > 0) {
      ctx.beginPath();
      roundedRect(ctx, barX, barY, barW * pct, barH, 5);
      ctx.fill();
    }

    ctx.fillStyle = paleta.text;
    ctx.font = "10px sans-serif";
    ctx.fillText(`${Math.round(stat.valor)}%`, barX + barW + 5, barY + 9);
    barY += 28;
  }

  // === XP BAR ===
  const { xpParaProximoNivel } = await import("../models/Pet.js");
  const xpNecessario = xpParaProximoNivel(pet.nivel);
  const xpPct = Math.min(1, pet.xp / xpNecessario);

  ctx.fillStyle = paleta.text;
  ctx.font = "11px sans-serif";
  ctx.fillText("⭐ XP", infoX, CARD_H - 35);

  ctx.fillStyle = "#1a237e";
  ctx.beginPath();
  roundedRect(ctx, infoX + 40, CARD_H - 47, 255, 12, 6);
  ctx.fill();

  if (xpPct > 0) {
    const xpGrad = ctx.createLinearGradient(infoX + 40, 0, infoX + 40 + 255, 0);
    xpGrad.addColorStop(0, "#1565C0");
    xpGrad.addColorStop(1, "#42A5F5");
    ctx.fillStyle = xpGrad;
    ctx.beginPath();
    roundedRect(ctx, infoX + 40, CARD_H - 47, 255 * xpPct, 12, 6);
    ctx.fill();
  }

  ctx.fillStyle = paleta.text;
  ctx.font = "10px sans-serif";
  ctx.fillText(`${pet.xp}/${xpNecessario}`, infoX + 40, CARD_H - 16);

  // === MOEDAS E GEMAS ===
  ctx.fillStyle = "#FFD700";
  ctx.font = "bold 12px sans-serif";
  ctx.fillText(`🪙 ${pet.moedas}`, 20, CARD_H - 30);
  ctx.fillStyle = "#B39DDB";
  ctx.fillText(`💎 ${pet.gemas}`, 20, CARD_H - 12);

  return c.toBuffer("image/png");
}

function desenharPlaceholderPet(ctx, paleta, status) {
  const cx = 97, cy = CARD_H / 2;
  ctx.fillStyle = paleta.accent;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 10, 45, 50, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy - 25, 32, 0, Math.PI * 2);
  ctx.fill();

  const olhoY = cy - 30;
  if (status === "morto") {
    ctx.strokeStyle = "#0d0d0d"; ctx.lineWidth = 2;
    [-10, 10].forEach(ox => {
      ctx.beginPath();
      ctx.moveTo(cx + ox - 4, olhoY - 4); ctx.lineTo(cx + ox + 4, olhoY + 4);
      ctx.moveTo(cx + ox + 4, olhoY - 4); ctx.lineTo(cx + ox - 4, olhoY + 4);
      ctx.stroke();
    });
  } else if (status === "dormindo") {
    ctx.strokeStyle = "#0d0d0d"; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 15, olhoY); ctx.lineTo(cx - 5, olhoY);
    ctx.moveTo(cx + 5, olhoY); ctx.lineTo(cx + 15, olhoY);
    ctx.stroke();
  } else {
    ctx.fillStyle = "#0d0d0d";
    ctx.beginPath();
    ctx.arc(cx - 10, olhoY, 5, 0, Math.PI * 2);
    ctx.arc(cx + 10, olhoY, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(cx - 8, olhoY - 1, 2, 0, Math.PI * 2);
    ctx.arc(cx + 12, olhoY - 1, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = "#0d0d0d"; ctx.lineWidth = 2;
  ctx.beginPath();
  if (["feliz", "animado", "normal"].includes(status)) {
    ctx.arc(cx, cy - 18, 10, 0.1, Math.PI - 0.1);
  } else if (["triste", "doente", "corrupto"].includes(status)) {
    ctx.arc(cx, cy - 8, 10, Math.PI + 0.1, -0.1);
  } else {
    ctx.moveTo(cx - 10, cy - 15); ctx.lineTo(cx + 10, cy - 15);
  }
  ctx.stroke();
}

function roundedRect(ctx, x, y, w, h, r) {
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function capitalizar(str) { return str ? str.charAt(0).toUpperCase() + str.slice(1) : ""; }
function truncarTexto(ctx, texto, maxWidth) {
  if (ctx.measureText(texto).width <= maxWidth) return texto;
  let t = texto;
  while (ctx.measureText(t + "...").width > maxWidth && t.length > 0) t = t.slice(0, -1);
  return t + "...";
}
function nomeEvolucaoSimples(evolucao, caminho) {
  const e = { ovo: "Ovo", filhote: "Filhote", jovem: "Jovem", adulto: "Adulto", anciao: "Ancião" };
  const c = { normal: "", sombrio: " Sombrio", mistico: " Místico", corrompido: " Corrompido" };
  return (e[evolucao] || "?") + (c[caminho] || "");
}

export default { gerarCardPet };
