/**
 * Sistema de Cartas
 * Define todas as cartas disponíveis e seus efeitos
 */

import { getDb } from "../database/database.js";
import { adicionarCarta, getTodasCartas } from "../models/Pet.js";
import { emojiRaridade } from "../utils/progressBar.js";

// Catálogo completo de cartas
export const CARTAS_DATA = {
  nucleo_chamas: {
    id: "nucleo_chamas",
    nome: "Núcleo de Chamas",
    raridade: "Épica",
    emoji: "🔥",
    descricao: "O coração arde com poder ígneo. Aumenta saúde e felicidade.",
    efeito: { saude: 15, felicidade: 10 },
    efeito_passivo: { energia: 0.5 },
    caminho_evolucao: "mistico",
    drop_chance: 5,
  },
  parasita: {
    id: "parasita",
    nome: "Parasita",
    raridade: "Rara",
    emoji: "🦠",
    descricao: "Drena energia mas acelera o ganho de XP drasticamente.",
    efeito: { sanidade: -10, xp_bonus: 50 },
    efeito_passivo: { sanidade: -0.3 },
    caminho_evolucao: "corrompido",
    drop_chance: 10,
  },
  bencao_sagrada: {
    id: "bencao_sagrada",
    nome: "Bênção Sagrada",
    raridade: "Lendária",
    emoji: "✨",
    descricao: "Luz divina que purifica e cura. Restaura saúde e sanidade.",
    efeito: { saude: 20, sanidade: 15 },
    efeito_passivo: { saude: 0.3 },
    caminho_evolucao: "mistico",
    drop_chance: 2,
  },
  olho_sombrio: {
    id: "olho_sombrio",
    nome: "Olho Sombrio",
    raridade: "Épica",
    emoji: "👁️",
    descricao: "Enxerga nas trevas. Reduz sanidade mas aumenta percepção.",
    efeito: { sanidade: -15 },
    efeito_passivo: { sanidade: -0.2 },
    caminho_evolucao: "sombrio",
    drop_chance: 5,
  },
  cristal_lunar: {
    id: "cristal_lunar",
    nome: "Cristal Lunar",
    raridade: "Mítica",
    emoji: "🌙",
    descricao: "Fragmento da lua. Concede poderes místicos e paz interior.",
    efeito: { sanidade: 25, felicidade: 20 },
    efeito_passivo: { felicidade: 0.5, sanidade: 0.3 },
    caminho_evolucao: "mistico",
    drop_chance: 0.5,
  },
  coracao_sombrio: {
    id: "coracao_sombrio",
    nome: "Coração Sombrio",
    raridade: "Lendária",
    emoji: "🖤",
    descricao: "Pulsando com energia das trevas. Poder imenso, custo alto.",
    efeito: { sanidade: -20, xp_bonus: 100 },
    efeito_passivo: { sanidade: -0.5 },
    caminho_evolucao: "corrompido",
    drop_chance: 2,
  },
  amuleto_vida: {
    id: "amuleto_vida",
    nome: "Amuleto da Vida",
    raridade: "Rara",
    emoji: "💚",
    descricao: "Mantém o portador vivo por mais tempo. Regenera saúde lentamente.",
    efeito: { saude: 25 },
    efeito_passivo: { saude: 0.2 },
    caminho_evolucao: "normal",
    drop_chance: 10,
  },
  espinho_venenoso: {
    id: "espinho_venenoso",
    nome: "Espinho Venenoso",
    raridade: "Comum",
    emoji: "🌿",
    descricao: "Toxina que enfraquece mas fortalece com o tempo.",
    efeito: { saude: -10, sanidade: -5 },
    efeito_passivo: {},
    caminho_evolucao: "corrompido",
    drop_chance: 20,
  },
  pena_anjo: {
    id: "pena_anjo",
    nome: "Pena de Anjo",
    raridade: "Épica",
    emoji: "🪶",
    descricao: "Leveza celestial que traz alegria e paz.",
    efeito: { felicidade: 25, sanidade: 10 },
    efeito_passivo: { felicidade: 0.4 },
    caminho_evolucao: "mistico",
    drop_chance: 5,
  },
  osso_antigo: {
    id: "osso_antigo",
    nome: "Osso Antigo",
    raridade: "Comum",
    emoji: "🦴",
    descricao: "Relíquia de tempos antigos. Aumenta resistência.",
    efeito: { saude: 10 },
    efeito_passivo: {},
    caminho_evolucao: "normal",
    drop_chance: 25,
  },
  gema_corrupta: {
    id: "gema_corrupta",
    nome: "Gema Corrompida",
    raridade: "Lendária",
    emoji: "💜",
    descricao: "Gema imbuída de corrupção. Poder devastador.",
    efeito: { sanidade: -30, xp_bonus: 150 },
    efeito_passivo: { sanidade: -0.8 },
    caminho_evolucao: "corrompido",
    drop_chance: 1,
  },
  flauta_sonhos: {
    id: "flauta_sonhos",
    nome: "Flauta dos Sonhos",
    raridade: "Mítica",
    emoji: "🎵",
    descricao: "Melodia mágica que restaura mente e espírito.",
    efeito: { sanidade: 30, felicidade: 25, energia: 20 },
    efeito_passivo: { energia: 0.5, sanidade: 0.2 },
    caminho_evolucao: "mistico",
    drop_chance: 0.3,
  },
};

// Lista de cartas por raridade para drops
export const RARIDADES = {
  "Comum": ["espinho_venenoso", "osso_antigo"],
  "Rara": ["parasita", "amuleto_vida"],
  "Épica": ["nucleo_chamas", "olho_sombrio", "pena_anjo"],
  "Lendária": ["bencao_sagrada", "coracao_sombrio", "gema_corrupta"],
  "Mítica": ["cristal_lunar", "flauta_sonhos"],
};

/**
 * Obtém uma carta aleatória baseada em raridade ponderada
 */
export function obterCartaAleatoria() {
  const roll = Math.random() * 100;

  let raridade;
  if (roll < 1) raridade = "Mítica";
  else if (roll < 5) raridade = "Lendária";
  else if (roll < 15) raridade = "Épica";
  else if (roll < 35) raridade = "Rara";
  else raridade = "Comum";

  const cartasRaridade = RARIDADES[raridade];
  const cartaId = cartasRaridade[Math.floor(Math.random() * cartasRaridade.length)];
  return CARTAS_DATA[cartaId];
}

/**
 * Aplica os efeitos imediatos de uma carta ao pet
 * @param {Object} pet - dados do pet
 * @param {string} cartaId - ID da carta
 * @returns {Object} modificações a aplicar
 */
export function aplicarEfeitoCarta(pet, cartaId) {
  const carta = CARTAS_DATA[cartaId];
  if (!carta) return {};

  const mudancas = {};
  for (const [stat, valor] of Object.entries(carta.efeito || {})) {
    if (stat === "xp_bonus") {
      mudancas.xp = (pet.xp || 0) + valor;
    } else if (pet[stat] !== undefined) {
      mudancas[stat] = Math.max(0, Math.min(100, (pet[stat] || 0) + valor));
    }
  }

  return mudancas;
}

/**
 * Obtém efeitos passivos das cartas equipadas de um usuário
 * (chamado pelo sistema de decaimento)
 */
export function getEfeitosPassivos(userId) {
  const db = getDb();
  const cartas = db.prepare(
    "SELECT carta_id FROM cartas_jogador WHERE user_id = ? AND equipada = 1"
  ).all(userId);

  const efeitos = {};
  for (const row of cartas) {
    const carta = CARTAS_DATA[row.carta_id];
    if (carta?.efeito_passivo) {
      for (const [stat, valor] of Object.entries(carta.efeito_passivo)) {
        efeitos[stat] = (efeitos[stat] || 0) + valor;
      }
    }
  }

  return efeitos;
}

/**
 * Obtém o caminho de evolução recomendado pelas cartas equipadas
 */
export function getCaminhoEvolucaoCartas(userId) {
  const db = getDb();
  const cartas = db.prepare(
    "SELECT carta_id FROM cartas_jogador WHERE user_id = ? AND equipada = 1"
  ).all(userId);

  const contagem = { normal: 0, sombrio: 0, mistico: 0, corrompido: 0 };
  for (const row of cartas) {
    const carta = CARTAS_DATA[row.carta_id];
    if (carta?.caminho_evolucao) {
      contagem[carta.caminho_evolucao] = (contagem[carta.caminho_evolucao] || 0) + 1;
    }
  }

  // Retorna o caminho com mais cartas equipadas (se empatar, mantém o atual)
  const max = Math.max(...Object.values(contagem));
  if (max === 0) return null;

  return Object.keys(contagem).find(k => contagem[k] === max);
}

/**
 * Formata uma carta para exibição no Discord
 */
export function formatarCarta(carta, equipada = false) {
  const rarEmoji = emojiRaridade(carta.raridade);
  const status = equipada ? "✅ **[EQUIPADA]**" : "▪️ Na bolsa";
  return `${rarEmoji} ${carta.emoji} **${carta.nome}** (${carta.raridade})\n> ${carta.descricao}\n> ${status}`;
}

export default {
  CARTAS_DATA, RARIDADES, obterCartaAleatoria,
  aplicarEfeitoCarta, getEfeitosPassivos, getCaminhoEvolucaoCartas, formatarCarta
};
