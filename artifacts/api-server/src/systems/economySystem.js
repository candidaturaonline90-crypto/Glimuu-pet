/**
 * Sistema de Economia
 * Gerencia moedas, gemas, loja e recompensas
 */

import { buscarPet, atualizarPet, adicionarMoedas, removerMoedas, adicionarGemas, adicionarItem, removerItem, adicionarCarta } from "../models/Pet.js";
import { verificarCooldown, definirCooldown } from "./cooldownSystem.js";
import { escolherAleatorio, rolaChance } from "../utils/helpers.js";
import { obterCartaAleatoria } from "./cardSystem.js";

// Catálogo da loja de itens
export const LOJA_ITENS = {
  comida_basica: {
    id: "comida_basica",
    nome: "Ração Básica",
    emoji: "🍖",
    tipo: "comida",
    descricao: "Alimentação simples que recupera 25 de fome.",
    efeito: { fome: 25 },
    preco_moedas: 10,
    preco_gemas: null,
  },
  agua_fresca: {
    id: "agua_fresca",
    nome: "Água Fresca",
    emoji: "💧",
    tipo: "bebida",
    descricao: "Água gelada que recupera 30 de sede.",
    efeito: { sede: 30 },
    preco_moedas: 8,
    preco_gemas: null,
  },
  pocao_cura: {
    id: "pocao_cura",
    nome: "Poção de Cura",
    emoji: "💊",
    tipo: "pocao",
    descricao: "Recupera 30 de saúde instantaneamente.",
    efeito: { saude: 30 },
    preco_moedas: 30,
    preco_gemas: null,
  },
  brinquedo: {
    id: "brinquedo",
    nome: "Brinquedo",
    emoji: "🎮",
    tipo: "brinquedo",
    descricao: "Aumenta a felicidade em 20.",
    efeito: { felicidade: 20 },
    preco_moedas: 25,
    preco_gemas: null,
  },
  sabonete: {
    id: "sabonete",
    nome: "Sabonete Mágico",
    emoji: "🧼",
    tipo: "higiene",
    descricao: "Limpa profundamente, aumenta higiene em 40.",
    efeito: { higiene: 40 },
    preco_moedas: 15,
    preco_gemas: null,
  },
  doce_especial: {
    id: "doce_especial",
    nome: "Doce Especial",
    emoji: "🍬",
    tipo: "comida",
    descricao: "Guloseima que dá fome e felicidade ao mesmo tempo.",
    efeito: { fome: 15, felicidade: 15 },
    preco_moedas: 20,
    preco_gemas: null,
  },
  pocao_sanidade: {
    id: "pocao_sanidade",
    nome: "Poção da Mente",
    emoji: "🧠",
    tipo: "pocao",
    descricao: "Restaura 30 de sanidade.",
    efeito: { sanidade: 30 },
    preco_moedas: 50,
    preco_gemas: null,
  },
  elixir_energia: {
    id: "elixir_energia",
    nome: "Elixir de Energia",
    emoji: "⚡",
    tipo: "pocao",
    descricao: "Recupera 40 de energia instantaneamente.",
    efeito: { energia: 40 },
    preco_moedas: 35,
    preco_gemas: null,
  },
  festa_completa: {
    id: "festa_completa",
    nome: "Kit Festa",
    emoji: "🎉",
    tipo: "especial",
    descricao: "Pacote completo! Recupera fome, sede e felicidade.",
    efeito: { fome: 30, sede: 30, felicidade: 35 },
    preco_moedas: null,
    preco_gemas: 2,
  },
  pocao_lendaria: {
    id: "pocao_lendaria",
    nome: "Poção Lendária",
    emoji: "🌟",
    tipo: "especial",
    descricao: "Restaura TODAS as stats em 30 cada. Extremamente raro.",
    efeito: { fome: 30, sede: 30, felicidade: 30, sanidade: 30, saude: 30, energia: 30, higiene: 30 },
    preco_moedas: null,
    preco_gemas: 5,
  },
  pacote_cartas: {
    id: "pacote_cartas",
    nome: "Pacote de Cartas",
    emoji: "🃏",
    tipo: "carta",
    descricao: "Abre um pacote e recebe uma carta aleatória.",
    efeito: { carta_aleatoria: true },
    preco_moedas: 200,
    preco_gemas: null,
  },
};

// Recompensas diárias
export const RECOMPENSAS_DIARIAS = [
  { moedas: 50, descricao: "Dia normal" },
  { moedas: 75, descricao: "Sorte leve" },
  { moedas: 100, descricao: "Bom dia!" },
  { moedas: 150, gemas: 1, descricao: "Dia especial!" },
  { moedas: 200, gemas: 2, descricao: "Dia de sorte!" },
  { moedas: 300, gemas: 3, descricao: "Grande prêmio!" },
  { moedas: 500, gemas: 5, carta: true, descricao: "🌟 Jackpot!" },
];

/**
 * Processa a recompensa diária de um usuário
 */
export function coletarRecompensaDiaria(userId) {
  const { emCooldown, tempoRestante } = verificarCooldown(userId, "diario");
  if (emCooldown) {
    return { sucesso: false, tempoRestante };
  }

  const pet = buscarPet(userId);
  if (!pet) return { sucesso: false, erro: "Você não tem um pet!" };

  // Chance de recompensa: ponderada para menores serem mais comuns
  const roll = Math.random();
  let recompensa;
  if (roll < 0.40) recompensa = RECOMPENSAS_DIARIAS[0];
  else if (roll < 0.65) recompensa = RECOMPENSAS_DIARIAS[1];
  else if (roll < 0.80) recompensa = RECOMPENSAS_DIARIAS[2];
  else if (roll < 0.90) recompensa = RECOMPENSAS_DIARIAS[3];
  else if (roll < 0.96) recompensa = RECOMPENSAS_DIARIAS[4];
  else if (roll < 0.99) recompensa = RECOMPENSAS_DIARIAS[5];
  else recompensa = RECOMPENSAS_DIARIAS[6];

  // Aplica recompensa
  if (recompensa.moedas) adicionarMoedas(userId, recompensa.moedas);
  if (recompensa.gemas) adicionarGemas(userId, recompensa.gemas);
  if (recompensa.carta) adicionarItem(userId, "pacote_cartas", 1);

  // Também dá um bônus de felicidade pela recompensa diária
  const novaFelicidade = Math.min(100, pet.felicidade + 10);
  atualizarPet(userId, { felicidade: novaFelicidade });

  definirCooldown(userId, "diario");

  return { sucesso: true, recompensa };
}

/**
 * Processa uma compra na loja
 */
export function comprarItem(userId, itemId, quantidade = 1) {
  const item = LOJA_ITENS[itemId];
  if (!item) return { sucesso: false, erro: "Item não encontrado!" };

  const pet = buscarPet(userId);
  if (!pet) return { sucesso: false, erro: "Você não tem um pet!" };

  // Verifica e desconta a moeda
  if (item.preco_moedas !== null) {
    const custoTotal = item.preco_moedas * quantidade;
    if (pet.moedas < custoTotal) {
      return {
        sucesso: false,
        erro: `Moedas insuficientes! Você tem **${pet.moedas}** moedas, mas precisa de **${custoTotal}**.`
      };
    }
    removerMoedas(userId, custoTotal);
  } else if (item.preco_gemas !== null) {
    const custoTotal = item.preco_gemas * quantidade;
    if (pet.gemas < custoTotal) {
      return {
        sucesso: false,
        erro: `Gemas insuficientes! Você tem **${pet.gemas}** gemas, mas precisa de **${custoTotal}**.`
      };
    }
    atualizarPet(userId, { gemas: pet.gemas - custoTotal });
  }

  // Adiciona ao inventário
  adicionarItem(userId, itemId, quantidade);

  return { sucesso: true, item, quantidade };
}

/**
 * Usa um item do inventário no pet
 */
export function usarItem(userId, itemId) {
  const item = LOJA_ITENS[itemId];
  if (!item) return { sucesso: false, erro: "Item desconhecido!" };

  const pet = buscarPet(userId);
  if (!pet) return { sucesso: false, erro: "Você não tem um pet!" };

  if (!removerItem(userId, itemId, 1)) {
    return { sucesso: false, erro: `Você não tem **${item.nome}** no inventário!` };
  }

  // Aplica efeito do item
  const mudancas = {};
  for (const [stat, valor] of Object.entries(item.efeito)) {
    if (stat === "carta_aleatoria") {
      // Abrir pacote de cartas - usa imports estáticos
      const carta = obterCartaAleatoria();
      adicionarCarta(userId, carta.id);
      return { sucesso: true, item, carta };
    } else if (pet[stat] !== undefined) {
      mudancas[stat] = Math.min(100, (pet[stat] || 0) + valor);
    }
  }

  if (Object.keys(mudancas).length > 0) {
    atualizarPet(userId, { ...mudancas, ultima_interacao: Date.now() });
  }

  return { sucesso: true, item, mudancas };
}

/**
 * Recompensa por cuidar bem do pet
 */
export function recompensaCuidado(userId, acao) {
  const recompensas = {
    alimentar: { moedas: 3, xp: 5 },
    beber: { moedas: 2, xp: 3 },
    brincar: { moedas: 5, xp: 10 },
    dormir: { moedas: 4, xp: 8 },
    curar: { moedas: 3, xp: 5 },
    limpar: { moedas: 2, xp: 4 },
  };

  const r = recompensas[acao] || { moedas: 2, xp: 3 };

  // Bônus de chance de gema (1%)
  if (rolaChance(1)) r.gemas = 1;

  if (r.moedas) adicionarMoedas(userId, r.moedas);
  if (r.gemas) adicionarGemas(userId, r.gemas);

  return r;
}

export default {
  LOJA_ITENS, RECOMPENSAS_DIARIAS,
  coletarRecompensaDiaria, comprarItem, usarItem, recompensaCuidado
};
