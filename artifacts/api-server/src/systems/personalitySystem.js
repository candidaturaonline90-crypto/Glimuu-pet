/**
 * Sistema de Personalidade
 * Pets desenvolvem personalidades baseadas em como são tratados
 */

import { buscarPet, atualizarPet } from "../models/Pet.js";

export const PERSONALIDADES = {
  carente: {
    id: "carente",
    nome: "Carente",
    emoji: "🥺",
    descricao: "Precisa de atenção constante. Fica triste rapidamente quando ignorado.",
    bonus: { felicidade_ganho_bonus: 1.2, felicidade_decaimento_extra: 1 },
    condicao: "Brincar muito com o pet enquanto outras stats estão baixas.",
  },
  agressivo: {
    id: "agressivo",
    nome: "Agressivo",
    emoji: "😤",
    descricao: "Difícil de agradar mas ganha mais XP por atividades.",
    bonus: { xp_bonus: 1.3, felicidade_ganho_penalty: 0.8 },
    condicao: "Sanidade baixa por muito tempo.",
  },
  fofo: {
    id: "fofo",
    nome: "Fofo",
    emoji: "🥰",
    descricao: "Muito sociável e amigável. Fica feliz com qualquer coisa.",
    bonus: { felicidade_ganho_bonus: 1.4, fome_decaimento_bonus: 0.9 },
    condicao: "Alta felicidade mantida por muito tempo.",
  },
  sombrio: {
    id: "sombrio",
    nome: "Sombrio",
    emoji: "🌑",
    descricao: "Prefere a escuridão e o silêncio. Ganha bônus de cartas sombrias.",
    bonus: { sanidade_decaimento_penalty: 0.7, xp_sombrio_bonus: 1.5 },
    condicao: "Sanidade baixa por longos períodos.",
  },
  brincalhao: {
    id: "brincalhao",
    nome: "Brincalhão",
    emoji: "🎉",
    descricao: "Adora se divertir! Ganha mais felicidade ao brincar.",
    bonus: { xp_brincar_bonus: 1.5, felicidade_brincar_bonus: 1.3 },
    condicao: "Brincar muito frequentemente.",
  },
  preguicoso: {
    id: "preguicoso",
    nome: "Preguiçoso",
    emoji: "😴",
    descricao: "Passa muito tempo dormindo. Recupera energia mais rápido.",
    bonus: { energia_sono_bonus: 1.4, energia_decaimento_penalty: 0.7 },
    condicao: "Dormir muito frequentemente.",
  },
  corajoso: {
    id: "corajoso",
    nome: "Corajoso",
    emoji: "⚔️",
    descricao: "Destemido e forte. Resistente a doenças.",
    bonus: { saude_decaimento_penalty: 0.7, xp_bonus: 1.1 },
    condicao: "Saúde mantida alta por muito tempo.",
  },
  mistico: {
    id: "mistico",
    nome: "Místico",
    emoji: "🔮",
    descricao: "Conectado ao sobrenatural. Cartas místicas são mais poderosas.",
    bonus: { carta_mistico_bonus: 1.6, sanidade_ganho_bonus: 1.2 },
    condicao: "Alta sanidade com cartas místicas equipadas.",
  },
  neutro: {
    id: "neutro",
    nome: "Neutro",
    emoji: "😐",
    descricao: "Personalidade equilibrada. Sem bônus especiais.",
    bonus: {},
    condicao: "Estado padrão.",
  },
};

const contadorAcoes = new Map();

function getContador(userId) {
  if (!contadorAcoes.has(userId)) {
    contadorAcoes.set(userId, {
      brincar: 0,
      dormir: 0,
      alimentar: 0,
      curar: 0,
      interacoes_total: 0,
      ignorado_horas: 0,
    });
  }
  return contadorAcoes.get(userId);
}

export async function registrarAcao(userId, acao) {
  const contador = getContador(userId);
  if (contador[acao] !== undefined) contador[acao]++;
  contador.interacoes_total++;

  if (contador.interacoes_total % 20 === 0) {
    await atualizarPersonalidade(userId);
  }
}

export async function atualizarPersonalidade(userId) {
  const pet = await buscarPet(userId);
  if (!pet) return;

  const contador = getContador(userId);
  const novaPersonalidade = calcularPersonalidade(pet, contador);

  if (novaPersonalidade !== pet.personalidade) {
    await atualizarPet(userId, { personalidade: novaPersonalidade });
    return { anterior: pet.personalidade, nova: novaPersonalidade };
  }

  return null;
}

function calcularPersonalidade(pet, contador) {
  if (pet.sanidade < 20) return "sombrio";
  if (pet.sanidade > 80 && pet.felicidade > 80) return "mistico";
  if (pet.saude > 85) return "corajoso";
  if (contador.brincar > 50) return "brincalhao";
  if (contador.dormir > 30) return "preguicoso";
  if (pet.felicidade > 75) return "fofo";
  if (contador.brincar > 20 && pet.fome < 40) return "carente";
  if (pet.sanidade < 40 && contador.interacoes_total > 30) return "agressivo";
  return "neutro";
}

export async function aplicarBonusPersonalidade(userId, tipo, valor) {
  const pet = await buscarPet(userId);
  if (!pet) return valor;

  const personalidade = PERSONALIDADES[pet.personalidade];
  if (!personalidade) return valor;

  const bonus = personalidade.bonus;

  if (tipo === "brincar") {
    if (bonus.felicidade_brincar_bonus) valor *= bonus.felicidade_brincar_bonus;
    if (bonus.xp_brincar_bonus) valor *= bonus.xp_brincar_bonus;
  }

  if (tipo === "felicidade_ganho" && bonus.felicidade_ganho_bonus) {
    valor *= bonus.felicidade_ganho_bonus;
  }

  if (tipo === "xp" && bonus.xp_bonus) {
    valor *= bonus.xp_bonus;
  }

  if (tipo === "sono" && bonus.energia_sono_bonus) {
    valor *= bonus.energia_sono_bonus;
  }

  return Math.round(valor);
}

export function infoPersonalidade(personalidadeId) {
  return PERSONALIDADES[personalidadeId] || PERSONALIDADES.neutro;
}

export default {
  PERSONALIDADES, registrarAcao, atualizarPersonalidade,
  aplicarBonusPersonalidade, infoPersonalidade
};
