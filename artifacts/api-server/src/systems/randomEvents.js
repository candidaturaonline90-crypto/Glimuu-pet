/**
 * Sistema de Eventos Aleatórios
 * Gera eventos que afetam o pet baseados em tempo e aleatoriedade
 */

import { getDb } from "../database/database.js";
import { buscarPet, atualizarPet, adicionarMoedas, adicionarGemas, adicionarItem, adicionarCarta } from "../models/Pet.js";
import { escolherAleatorio, rolaChance } from "../utils/helpers.js";
import { obterCartaAleatoria } from "./cardSystem.js";

// Tempo mínimo entre eventos (4 horas)
const INTERVALO_MINIMO_EVENTO = 4 * 60 * 60 * 1000;

// Definição de todos os eventos possíveis
const EVENTOS = [
  {
    id: "tesouro",
    nome: "Tesouro Encontrado!",
    emoji: "💰",
    chance: 15,
    descricao: (pet) => `**${pet.nome}** encontrou um baú escondido enquanto explorava! 🎉`,
    efeito: (userId) => {
      const moedas = 50 + Math.floor(Math.random() * 100);
      adicionarMoedas(userId, moedas);
      return { moedas, descricao: `+${moedas} 🪙 Moedas` };
    },
  },
  {
    id: "doenca",
    nome: "Pet Adoeceu!",
    emoji: "🤒",
    chance: 12,
    descricao: (pet) => `**${pet.nome}** ficou doente! A saúde dele está caindo...`,
    efeito: (userId) => {
      const pet = buscarPet(userId);
      const dano = 15 + Math.floor(Math.random() * 20);
      atualizarPet(userId, {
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
    efeito: (userId) => {
      const pet = buscarPet(userId);
      atualizarPet(userId, {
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
    efeito: (userId) => {
      const carta = obterCartaAleatoria();
      adicionarCarta(userId, carta.id);
      return { carta, descricao: `Carta obtida: ${carta.emoji} **${carta.nome}** (${carta.raridade})` };
    },
  },
  {
    id: "corrupcao",
    nome: "Onda de Corrupção!",
    emoji: "☠️",
    chance: 7,
    descricao: (pet) => `Uma sombra passou por **${pet.nome}**... Algo está corrompendo sua mente.`,
    efeito: (userId) => {
      const pet = buscarPet(userId);
      atualizarPet(userId, {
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
    efeito: (userId) => {
      const gemas = 1 + Math.floor(Math.random() * 3);
      adicionarGemas(userId, gemas);
      return { gemas, descricao: `+${gemas} 💎 Gemas` };
    },
  },
  {
    id: "comerciante_raro",
    nome: "Comerciante Raro!",
    emoji: "🛒",
    chance: 5,
    descricao: (pet) => `Um comerciante misterioso apareceu! Deixou um item especial para **${pet.nome}**.`,
    efeito: (userId) => {
      const itens = ["pocao_cura", "pocao_sanidade", "brinquedo", "doce_especial"];
      const item = escolherAleatorio(itens);
      adicionarItem(userId, item, 1);
      return { item, descricao: `Item recebido! Verifique seu inventário 🎁` };
    },
  },
  {
    id: "energia_extra",
    nome: "Descanso Mágico!",
    emoji: "✨",
    chance: 12,
    descricao: (pet) => `**${pet.nome}** teve um sonho especial e acordou com energia renovada!`,
    efeito: (userId) => {
      const pet = buscarPet(userId);
      atualizarPet(userId, {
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
    efeito: (userId) => {
      const pet = buscarPet(userId);
      atualizarPet(userId, {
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
    efeito: (userId) => {
      const pet = buscarPet(userId);
      atualizarPet(userId, {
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
    efeito: (userId) => {
      const pet = buscarPet(userId);
      const moedas = 20 + Math.floor(Math.random() * 30);
      adicionarMoedas(userId, moedas);
      atualizarPet(userId, {
        felicidade: Math.min(100, pet.felicidade + 20),
        ultima_interacao: Date.now()
      });
      return { descricao: `+20 😊 Felicidade, +${moedas} 🪙 Moedas` };
    },
  },
];

/**
 * Verifica e dispara um evento aleatório para o usuário
 * Retorna null se não ocorrer evento, ou o evento que ocorreu
 */
export function verificarEventoAleatorio(userId) {
  const pet = buscarPet(userId);
  if (!pet || pet.saude <= 0) return null;

  // Verifica intervalo mínimo entre eventos
  const ultimoEvento = pet.ultimo_evento || 0;
  const agora = Date.now();

  if (agora - ultimoEvento < INTERVALO_MINIMO_EVENTO) return null;

  // 30% de chance de ocorrer algum evento
  if (!rolaChance(30)) return null;

  // Seleciona evento baseado em chance ponderada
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

  // Aplica efeito do evento
  const resultado = eventoEscolhido.efeito(userId);

  // Registra evento no banco
  const db = getDb();
  db.prepare(
    "INSERT INTO eventos (user_id, tipo, descricao, ocorreu_em) VALUES (?, ?, ?, ?)"
  ).run(userId, eventoEscolhido.id, resultado.descricao, agora);

  // Atualiza timestamp do último evento
  atualizarPet(userId, { ultimo_evento: agora });

  return {
    evento: eventoEscolhido,
    descricao: eventoEscolhido.descricao(pet),
    resultado,
    urgente: resultado.urgente || false,
  };
}

/**
 * Busca histórico de eventos de um usuário
 */
export function getHistoricoEventos(userId, limite = 5) {
  const db = getDb();
  return db.prepare(
    "SELECT * FROM eventos WHERE user_id = ? ORDER BY ocorreu_em DESC LIMIT ?"
  ).all(userId, limite);
}

export default { verificarEventoAleatorio, getHistoricoEventos };
