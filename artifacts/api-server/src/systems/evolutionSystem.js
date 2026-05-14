/**
 * Sistema de Evolução
 * Controla a evolução dos pets baseada em nível, personalidade e cartas
 */

import { buscarPet, atualizarPet } from "../models/Pet.js";
import { getCaminhoEvolucaoCartas } from "./cardSystem.js";
import { nomeEvolucao, emojiEvolucao } from "../utils/helpers.js";

// Estágios de evolução e nível mínimo para cada um
export const ESTAGIOS_EVOLUCAO = {
  ovo: { nivelMin: 1, nivelMax: 4, nome: "Ovo" },
  filhote: { nivelMin: 5, nivelMax: 14, nome: "Filhote" },
  jovem: { nivelMin: 15, nivelMax: 29, nome: "Jovem" },
  adulto: { nivelMin: 30, nivelMax: 49, nome: "Adulto" },
  anciao: { nivelMin: 50, nivelMax: 100, nome: "Ancião" },
};

// Caminhos de evolução e seus requisitos
export const CAMINHOS_EVOLUCAO = {
  normal: {
    nome: "Normal",
    emoji: "🌟",
    descricao: "Caminho equilibrado e estável.",
    cor: 0x7BC8A4,
  },
  sombrio: {
    nome: "Sombrio",
    emoji: "🌑",
    descricao: "Poder das trevas. Baixa sanidade ou cartas sombrias.",
    cor: 0x2C2F33,
    requisito: (pet) => pet.sanidade < 40 || false,
  },
  mistico: {
    nome: "Místico",
    emoji: "💫",
    descricao: "Magia antiga e sabedoria. Alta felicidade e cartas místicas.",
    cor: 0x9B59B6,
    requisito: (pet) => pet.felicidade > 70 && pet.sanidade > 60,
  },
  corrompido: {
    nome: "Corrompido",
    emoji: "☠️",
    descricao: "Corrupção total. Sanidade crítica e cartas das trevas.",
    cor: 0x8B0000,
    requisito: (pet) => pet.sanidade < 20,
  },
};

/**
 * Determina o estágio de evolução baseado no nível
 */
export function calcularEstagioEvolucao(nivel) {
  if (nivel >= 50) return "anciao";
  if (nivel >= 30) return "adulto";
  if (nivel >= 15) return "jovem";
  if (nivel >= 5) return "filhote";
  return "ovo";
}

/**
 * Determina o caminho de evolução baseado nas stats e cartas
 */
export function calcularCaminhoEvolucao(pet, userId) {
  // Corrupção total tem prioridade máxima
  if (pet.sanidade < 15) return "corrompido";

  // Cartas podem influenciar o caminho
  const caminhoCartas = getCaminhoEvolucaoCartas(userId);
  if (caminhoCartas && caminhoCartas !== "normal") {
    // Verifica se os requisitos do caminho das cartas são satisfeitos
    const caminho = CAMINHOS_EVOLUCAO[caminhoCartas];
    if (!caminho.requisito || caminho.requisito(pet)) {
      return caminhoCartas;
    }
  }

  // Caminho sombrio: sanidade baixa
  if (pet.sanidade < 40) return "sombrio";

  // Caminho místico: felicidade e sanidade altas
  if (pet.felicidade > 70 && pet.sanidade > 60) return "mistico";

  return "normal";
}

/**
 * Verifica se o pet deve evoluir e aplica a evolução
 * @returns {Object|null} info da evolução ou null se não houve
 */
export function verificarEvolucao(userId) {
  const pet = buscarPet(userId);
  if (!pet) return null;

  const estagioAtual = pet.evolucao;
  const caminhoAtual = pet.caminho_evolucao;

  const novoEstagio = calcularEstagioEvolucao(pet.nivel);
  const novoCaminho = calcularCaminhoEvolucao(pet, userId);

  const evolucaoMudou = novoEstagio !== estagioAtual;
  const caminhoMudou = novoCaminho !== caminhoAtual;

  if (!evolucaoMudou && !caminhoMudou) return null;

  // Aplica a evolução
  atualizarPet(userId, {
    evolucao: novoEstagio,
    caminho_evolucao: novoCaminho,
  });

  return {
    estagioAnterior: estagioAtual,
    estagioNovo: novoEstagio,
    caminhoAnterior: caminhoAtual,
    caminhoNovo: novoCaminho,
    evolucaoMudou,
    caminhoMudou,
  };
}

/**
 * Gera mensagem de evolução para exibir ao usuário
 */
export function mensagemEvolucao(info) {
  if (!info) return null;

  const linhas = [];

  if (info.evolucaoMudou) {
    const antes = nomeEvolucao(info.estagioAnterior, info.caminhoAnterior);
    const depois = nomeEvolucao(info.estagioNovo, info.caminhoNovo);
    const emoji = emojiEvolucao(info.estagioNovo, info.caminhoNovo);
    linhas.push(`✨ **EVOLUÇÃO!** ${emoji} ${antes} → **${depois}**!`);
  }

  if (info.caminhoMudou && !info.evolucaoMudou) {
    const caminho = CAMINHOS_EVOLUCAO[info.caminhoNovo];
    linhas.push(`${caminho.emoji} **Caminho alterado!** Seu pet seguiu o caminho **${caminho.nome}**!`);
    linhas.push(`> ${caminho.descricao}`);
  }

  return linhas.join("\n");
}

/**
 * Retorna info completa de evolução para exibição
 */
export function infoEvolucao(evolucao, caminhoEvolucao) {
  const estagio = ESTAGIOS_EVOLUCAO[evolucao] || ESTAGIOS_EVOLUCAO.ovo;
  const caminho = CAMINHOS_EVOLUCAO[caminhoEvolucao] || CAMINHOS_EVOLUCAO.normal;

  return {
    estagio,
    caminho,
    nome: nomeEvolucao(evolucao, caminhoEvolucao),
    emoji: emojiEvolucao(evolucao, caminhoEvolucao),
    cor: caminho.cor,
  };
}

export default {
  ESTAGIOS_EVOLUCAO, CAMINHOS_EVOLUCAO,
  calcularEstagioEvolucao, calcularCaminhoEvolucao,
  verificarEvolucao, mensagemEvolucao, infoEvolucao
};
