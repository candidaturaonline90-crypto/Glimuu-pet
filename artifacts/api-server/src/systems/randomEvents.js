/**
 * Sistema de Eventos Aleatórios
 * Gera eventos que afetam o pet baseados em tempo e aleatoriedade
 */

import { run } from "../database/database.js";
import { buscarPet, atualizarPet, adicionarMoedas, adicionarGemas, adicionarItem, adicionarCarta } from "../models/Pet.js";
import { escolherAleatorio, rolaChance } from "../utils/helpers.js";
import { obterCartaAleatoria } from "./cardSystem.js";

const INTERVALO_MINIMO_EVENTO = 4 * 60 * 60 * 1000;

const EVENTOS = [
  {
    id: "tesouro",
    nome: "Tesouro Encontrado!",
    emoji: "💰",
    chance: 15,
    descricao: (pet) => `**${pet.nome}** encontrou um baú escondido enquanto explorava! 🎉`,
    efeito: async (userId) => {
      const moedas = 50 + Math.floor(Math.random() * 100);
      await adicionarMoedas(userId, moedas);
      return { moedas, descricao: `+${moedas} 🪙 Moedas` };
    },
  },
  {
    id: "doenca",
    nome: "Pet Adoeceu!",
    emoji: "🤒",
    chance: 12,
    descricao: (pet) => `**${pet.nome}** ficou doente! A saúde dele está caindo...`,
    efeito: async (userId) => {
      const pet = await buscarPet(userId);
      const dano = 15 + Math.floor(Math.random() * 20);
      await atualizarPet(userId, {
        saude: Math.max(0, pet.saude - dano),
        ultima_interacao: Date.now()
      });
      return { descricao: `-${dano} ❤️ Saúde`, urgente: true };
    },
  },
  {
    id: "tristeza",
    nome: "Pet Ficou Triste",
    emoji: "😢",
    chance: 10,
    descricao: (pet) => `**${pet.nome}** está com saudades de você... A felicidade dele caiu.`,
    efeito: async (userId) => {
      const pet = await buscarPet(userId);
      await atualizarPet(userId, {
        felicidade: Math.max(0, pet.felicidade - 20),
        ultima_interacao: Date.now()
      });
      return { descricao: `-20 😊 Felicidade`, urgente: true };
    },
  },
  {
    id: "encontro_misterioso",
    nome: "Encontro Misterioso!",
    emoji: "🌌",
    chance: 8,
    descricao: (pet) => `Uma figura misteriosa apareceu para **${pet.nome}** e deixou um presente!`,
    efeito: async (userId) => {
      const carta = obterCartaAleatoria();
      await adicionarCarta(userId, carta.id);
      return { carta, descricao: `Carta obtida: ${carta.emoji} **${carta.nome}** (${carta.raridade})` };
    },
  },
  {
    id: "corrupcao",
    nome: "Onda de Corrupção!",
    emoji: "☠️",
    chance: 7,
    descricao: (pet) => `Uma sombra passou por **${pet.nome}**... Algo está corrompendo sua mente.`,
    efeito: async (userId) => {
      const pet = await buscarPet(userId);
      await atualizarPet(userId, {
        sanidade: Math.max(0, pet.sanidade - 20),
        ultima_interacao: Date.now()
      });
      return { descricao: `-20 🧠 Sanidade`, urgente: true };
    },
  },
  {
    id: "gema_encontrada",
    nome: "Gema Encontrada!",
    emoji: "💎",
    chance: 6,
    descricao: (pet) => `**${pet.nome}** encontrou uma gema brilhante enquanto brincava! ✨`,
    efeito: async (userId) => {
      const gemas = 1 + Math.floor(Math.random() * 3);
      await adicionarGemas(userId, gemas);
      return { gemas, descricao: `+${gemas} 💎 Gemas` };
    },
  },
  {
    id: "comerciante_raro",
    nome: "Comerciante Raro!",
    emoji: "🛒",
    chance: 5,
    descricao: (pet) => `Um comerciante misterioso apareceu! Deixou um item especial para **${pet.nome}**.`,
    efeito: async (userId) => {
      const itens = ["pocao_cura", "pocao_sanidade", "brinquedo", "doce_especial"];
      const item = escolherAleatorio(itens);
      await adicionarItem(userId, item, 1);
      return { item, descricao: `Item recebido! Verifique seu inventário 🎁` };
    },
  },
  {
    id: "energia_extra",
    nome: "Descanso Mágico!",
    emoji: "✨",
    chance: 12,
    descricao: (pet) => `**${pet.nome}** teve um sonho especial e acordou com energia renovada!`,
    efeito: async (userId) => {
      const pet = await buscarPet(userId);
      await atualizarPet(userId, {
        energia: Math.min(100, pet.energia + 30),
        felicidade: Math.min(100, pet.felicidade + 10),
        ultima_interacao: Date.now()
      });
      return { descricao: `+30 ⚡ Energia, +10 😊 Felicidade` };
    },
  },
  {
    id: "evolucao_proxima",
    nome: "Poder Crescendo!",
    emoji: "🌟",
    chance: 5,
    descricao: (pet) => `**${pet.nome}** está sentindo uma força enorme crescendo dentro de si!`,
    efeito: async (userId) => {
      const pet = await buscarPet(userId);
      await atualizarPet(userId, {
        xp: pet.xp + 100,
        ultima_interacao: Date.now()
      });
      return { descricao: `+100 ⭐ XP Bônus` };
    },
  },
  {
    id: "acidente",
    nome: "Acidente!",
    emoji: "💥",
    chance: 8,
    descricao: (pet) => `Ops! **${pet.nome}** teve um acidente e ficou um pouco machucado...`,
    efeito: async (userId) => {
      const pet = await buscarPet(userId);
      await atualizarPet(userId, {
        saude: Math.max(1, pet.saude - 10),
        higiene: Math.max(0, pet.higiene - 15),
        ultima_interacao: Date.now()
      });
      return { descricao: `-10 ❤️ Saúde, -15 🧼 Higiene` };
    },
  },
  {
    id: "amigo_visita",
    nome: "Visita de Amigo!",
    emoji: "👫",
    chance: 7,
    descricao: (pet) => `Um amigo veio visitar **${pet.nome}**! Que alegria!`,
    efeito: async (userId) => {
      const pet = await buscarPet(userId);
      const moedas = 20 + Math.floor(Math.random() * 30);
      await adicionarMoedas(userId, moedas);
      await atualizarPet(userId, {
        felicidade: Math.min(100, pet.felicidade + 20),
        ultima_interacao: Date.now()
      });
      return { descricao: `+20 😊 Felicidade, +${moedas} 🪙 Moedas` };
    },
  },
];

export async function verificarEventoAleatorio(userId) {
  const pet = await buscarPet(userId);
  if (!pet || pet.saude <= 0) return null;

  const ultimoEvento = Number(pet.ultimo_evento) || 0;
  const agora = Date.now();

  if (agora - ultimoEvento < INTERVALO_MINIMO_EVENTO) return null;
  if (!rolaChance(30)) return null;

  const totalChances = EVENTOS.reduce((sum, e) => sum + e.chance, 0);
  let roll = Math.random() * totalChances;

  let eventoEscolhido = null;
  for (const evento of EVENTOS) {
    roll -= evento.chance;
    if (roll <= 0) {
      eventoEscolhido = evento;
      break;
    }
  }

  if (!eventoEscolhido) eventoEscolhido = EVENTOS[0];

  const resultado = await eventoEscolhido.efeito(userId);

  await run(
    "INSERT INTO eventos (user_id, tipo, descricao, ocorreu_em) VALUES ($1, $2, $3, $4)",
    [userId, eventoEscolhido.id, resultado.descricao, agora]
  );

  await atualizarPet(userId, { ultimo_evento: agora });

  return {
    evento: eventoEscolhido,
    descricao: eventoEscolhido.descricao(pet),
    resultado,
    urgente: resultado.urgente || false,
  };
}

export async function getHistoricoEventos(userId, limite = 5) {
  const { query } = await import("../database/database.js");
  return query(
    "SELECT * FROM eventos WHERE user_id = $1 ORDER BY ocorreu_em DESC LIMIT $2",
    [userId, limite]
  );
}

export default { verificarEventoAleatorio, getHistoricoEventos };
