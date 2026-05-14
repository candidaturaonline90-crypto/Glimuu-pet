/**
 * Sistema Principal do Pet
 * Centraliza todas as ações e lógica principal do pet
 */

import { buscarPet, atualizarPet, clampStats, adicionarXP, getInventario, calcularStatus } from "../models/Pet.js";
import { getDb } from "../database/database.js";
import { aplicarDecaimento } from "./decaySystem.js";
import { verificarEvolucao, mensagemEvolucao } from "./evolutionSystem.js";
import { verificarCooldown, definirCooldown, mensagemCooldown } from "./cooldownSystem.js";
import { recompensaCuidado } from "./economySystem.js";
import { registrarAcao, aplicarBonusPersonalidade } from "./personalitySystem.js";
import { verificarEventoAleatorio } from "./randomEvents.js";
import { LOJA_ITENS } from "./economySystem.js";

// XP base por ação
const XP_BASE = {
  alimentar: 5,
  beber: 3,
  brincar: 10,
  dormir: 8,
  curar: 5,
  limpar: 4,
};

/**
 * Obtém o pet atualizado com decaimento aplicado
 * Retorna null se o usuário não tem pet
 */
export function obterPetAtualizado(userId) {
  // Aplica decaimento temporal e retorna pet atualizado
  return aplicarDecaimento(userId);
}

/**
 * Processa a ação de alimentar o pet
 */
export function alimentarPet(userId) {
  const resultado = verificarCooldown(userId, "alimentar");
  if (resultado.emCooldown) {
    return { sucesso: false, mensagem: mensagemCooldown("alimentar", resultado.tempoRestante) };
  }

  const pet = obterPetAtualizado(userId);
  if (!pet) return { sucesso: false, mensagem: "Você não tem um pet!" };
  if (pet.saude <= 0) return { sucesso: false, mensagem: "💀 Seu pet está morto e não pode ser alimentado..." };

  // Verifica se tem comida no inventário, caso contrário usa comida básica
  const inv = getInventario(pet);
  let itemUsado = null;
  let bonusFome = 20;

  // Tenta usar item de comida do inventário
  for (const [itemId, qtd] of Object.entries(inv)) {
    const item = LOJA_ITENS[itemId];
    if (item && item.tipo === "comida" && qtd > 0) {
      itemUsado = item;
      bonusFome = item.efeito.fome || 20;
      // Remove item do inventário
      const novoInv = { ...inv };
      novoInv[itemId] = qtd - 1;
      if (novoInv[itemId] <= 0) delete novoInv[itemId];
      atualizarPet(userId, { inventario: JSON.stringify(novoInv) });
      break;
    }
  }

  // Se pet já está saciado
  if (pet.fome >= 95) {
    return { sucesso: false, mensagem: "🍖 Seu pet já está bem alimentado! Não force a comida." };
  }

  const novaFome = Math.min(100, pet.fome + bonusFome);
  const novaFelicidade = Math.min(100, pet.felicidade + 5);

  atualizarPet(userId, {
    fome: novaFome,
    felicidade: novaFelicidade,
    ultima_interacao: Date.now()
  });

  // XP e recompensas
  const xpGanho = aplicarBonusPersonalidade(userId, "alimentar", XP_BASE.alimentar);
  const { levelUp, nivelNovo } = adicionarXP(userId, xpGanho);
  const recompensa = recompensaCuidado(userId, "alimentar");
  registrarAcao(userId, "alimentar");
  definirCooldown(userId, "alimentar");

  // Verifica evolução após ação
  const evolucaoInfo = verificarEvolucao(userId);

  // Evento aleatório
  const evento = verificarEventoAleatorio(userId);

  const petAtualizado = buscarPet(userId);
  const statusAtual = calcularStatus(petAtualizado);

  return {
    sucesso: true,
    acao: "alimentar",
    mensagem: itemUsado
      ? `🍖 Você alimentou **${pet.nome}** com **${itemUsado.nome}**! (+${bonusFome} Fome)`
      : `🍖 Você alimentou **${pet.nome}**! (+${bonusFome} Fome)`,
    xpGanho,
    levelUp,
    nivelNovo,
    recompensa,
    evolucao: mensagemEvolucao(evolucaoInfo),
    evento,
    statusAtual,
    pet: petAtualizado,
  };
}

/**
 * Processa a ação de dar água ao pet
 */
export function darAguaPet(userId) {
  const resultado = verificarCooldown(userId, "beber");
  if (resultado.emCooldown) {
    return { sucesso: false, mensagem: mensagemCooldown("beber", resultado.tempoRestante) };
  }

  const pet = obterPetAtualizado(userId);
  if (!pet) return { sucesso: false, mensagem: "Você não tem um pet!" };
  if (pet.saude <= 0) return { sucesso: false, mensagem: "💀 Seu pet está morto..." };

  if (pet.sede >= 95) {
    return { sucesso: false, mensagem: "💧 Seu pet já está hidratado! Não force mais água." };
  }

  atualizarPet(userId, {
    sede: Math.min(100, pet.sede + 30),
    felicidade: Math.min(100, pet.felicidade + 3),
    ultima_interacao: Date.now()
  });

  const xpGanho = XP_BASE.beber;
  adicionarXP(userId, xpGanho);
  const recompensa = recompensaCuidado(userId, "beber");
  registrarAcao(userId, "beber");
  definirCooldown(userId, "beber");

  const evolucaoInfo = verificarEvolucao(userId);
  const evento = verificarEventoAleatorio(userId);
  const petAtualizado = buscarPet(userId);

  return {
    sucesso: true,
    acao: "beber",
    mensagem: `💧 Você deu água para **${pet.nome}**! (+30 Sede)`,
    xpGanho,
    recompensa,
    evolucao: mensagemEvolucao(evolucaoInfo),
    evento,
    pet: petAtualizado,
  };
}

/**
 * Processa a ação de brincar com o pet
 */
export function brincarComPet(userId) {
  const resultado = verificarCooldown(userId, "brincar");
  if (resultado.emCooldown) {
    return { sucesso: false, mensagem: mensagemCooldown("brincar", resultado.tempoRestante) };
  }

  const pet = obterPetAtualizado(userId);
  if (!pet) return { sucesso: false, mensagem: "Você não tem um pet!" };
  if (pet.saude <= 0) return { sucesso: false, mensagem: "💀 Seu pet está morto..." };
  if (pet.dormindo) return { sucesso: false, mensagem: "😴 Seu pet está dormindo! Deixe ele descansar." };

  if (pet.energia < 15) {
    return { sucesso: false, mensagem: "😪 Seu pet está muito cansado para brincar! Deixe ele descansar primeiro." };
  }

  const bonusFelicidade = aplicarBonusPersonalidade(userId, "brincar", 20);
  const xpBase = XP_BASE.brincar;
  const xpGanho = aplicarBonusPersonalidade(userId, "brincar", xpBase);

  atualizarPet(userId, clampStats({
    felicidade: pet.felicidade + bonusFelicidade,
    energia: pet.energia - 15,
    fome: pet.fome - 5,  // brincar dá fome
    higiene: pet.higiene - 3,
    ultima_interacao: Date.now()
  }));

  const { levelUp, nivelNovo } = adicionarXP(userId, xpGanho);
  const recompensa = recompensaCuidado(userId, "brincar");
  registrarAcao(userId, "brincar");
  definirCooldown(userId, "brincar");

  const evolucaoInfo = verificarEvolucao(userId);
  const evento = verificarEventoAleatorio(userId);
  const petAtualizado = buscarPet(userId);

  return {
    sucesso: true,
    acao: "brincar",
    mensagem: `🎮 Você brincou com **${pet.nome}**! (+${bonusFelicidade} Felicidade)`,
    xpGanho,
    levelUp,
    nivelNovo,
    recompensa,
    evolucao: mensagemEvolucao(evolucaoInfo),
    evento,
    pet: petAtualizado,
  };
}

/**
 * Processa a ação de colocar o pet para dormir
 */
export function dormirPet(userId) {
  const resultado = verificarCooldown(userId, "dormir");
  if (resultado.emCooldown) {
    return { sucesso: false, mensagem: mensagemCooldown("dormir", resultado.tempoRestante) };
  }

  const pet = obterPetAtualizado(userId);
  if (!pet) return { sucesso: false, mensagem: "Você não tem um pet!" };
  if (pet.saude <= 0) return { sucesso: false, mensagem: "💀 Seu pet está morto..." };

  if (pet.dormindo) {
    // Acorda o pet
    const horasDormiu = (Date.now() - (pet.hora_dormir || Date.now())) / (1000 * 60 * 60);
    const energiaRecuperada = Math.min(pet.energia + horasDormiu * 25, 100);

    atualizarPet(userId, {
      dormindo: 0,
      hora_dormir: null,
      energia: energiaRecuperada,
      ultima_interacao: Date.now()
    });

    const xpGanho = XP_BASE.dormir;
    adicionarXP(userId, xpGanho);
    registrarAcao(userId, "dormir");

    const petAtualizado = buscarPet(userId);
    return {
      sucesso: true,
      acao: "acordar",
      mensagem: `☀️ **${pet.nome}** acordou descansado! (+${Math.round(energiaRecuperada - pet.energia)} Energia)`,
      xpGanho,
      pet: petAtualizado,
    };
  }

  // Coloca para dormir
  atualizarPet(userId, {
    dormindo: 1,
    hora_dormir: Date.now(),
    ultima_interacao: Date.now()
  });

  definirCooldown(userId, "dormir");

  const petAtualizado = buscarPet(userId);
  return {
    sucesso: true,
    acao: "dormir",
    mensagem: `😴 **${pet.nome}** foi dormir! Deixe ele descansar e volte mais tarde para acordar.`,
    pet: petAtualizado,
  };
}

/**
 * Processa a ação de curar o pet
 */
export function curarPet(userId) {
  const resultado = verificarCooldown(userId, "curar");
  if (resultado.emCooldown) {
    return { sucesso: false, mensagem: mensagemCooldown("curar", resultado.tempoRestante) };
  }

  const pet = obterPetAtualizado(userId);
  if (!pet) return { sucesso: false, mensagem: "Você não tem um pet!" };
  if (pet.saude <= 0) return { sucesso: false, mensagem: "💀 Seu pet está morto. Use um item de ressurreição." };

  if (pet.saude >= 95) {
    return { sucesso: false, mensagem: "💊 Seu pet já está com saúde plena!" };
  }

  // Verifica poção de cura no inventário
  const inv = getInventario(pet);
  if (!inv.pocao_cura || inv.pocao_cura <= 0) {
    return {
      sucesso: false,
      mensagem: "💊 Você não tem **Poção de Cura** no inventário! Compre uma na `/loja`.",
    };
  }

  // Remove poção e aplica cura
  const novoInv = { ...inv };
  novoInv.pocao_cura -= 1;
  if (novoInv.pocao_cura <= 0) delete novoInv.pocao_cura;

  atualizarPet(userId, clampStats({
    saude: pet.saude + 30,
    inventario: JSON.stringify(novoInv),
    ultima_interacao: Date.now()
  }));

  const xpGanho = XP_BASE.curar;
  adicionarXP(userId, xpGanho);
  const recompensa = recompensaCuidado(userId, "curar");
  definirCooldown(userId, "curar");

  const evolucaoInfo = verificarEvolucao(userId);
  const petAtualizado = buscarPet(userId);

  return {
    sucesso: true,
    acao: "curar",
    mensagem: `💊 Você curou **${pet.nome}**! (+30 Saúde) [Poção usada]`,
    xpGanho,
    recompensa,
    evolucao: mensagemEvolucao(evolucaoInfo),
    pet: petAtualizado,
  };
}

/**
 * Processa a ação de limpar o pet
 */
export function limparPet(userId) {
  const resultado = verificarCooldown(userId, "limpar");
  if (resultado.emCooldown) {
    return { sucesso: false, mensagem: mensagemCooldown("limpar", resultado.tempoRestante) };
  }

  const pet = obterPetAtualizado(userId);
  if (!pet) return { sucesso: false, mensagem: "Você não tem um pet!" };
  if (pet.saude <= 0) return { sucesso: false, mensagem: "💀 Seu pet está morto..." };

  if (pet.higiene >= 95) {
    return { sucesso: false, mensagem: "🧼 Seu pet já está limpo!" };
  }

  atualizarPet(userId, clampStats({
    higiene: pet.higiene + 35,
    felicidade: pet.felicidade + 5,
    ultima_interacao: Date.now()
  }));

  const xpGanho = XP_BASE.limpar;
  adicionarXP(userId, xpGanho);
  const recompensa = recompensaCuidado(userId, "limpar");
  definirCooldown(userId, "limpar");

  const evolucaoInfo = verificarEvolucao(userId);
  const petAtualizado = buscarPet(userId);

  return {
    sucesso: true,
    acao: "limpar",
    mensagem: `🧼 Você limpou **${pet.nome}**! (+35 Higiene)`,
    xpGanho,
    recompensa,
    evolucao: mensagemEvolucao(evolucaoInfo),
    pet: petAtualizado,
  };
}

/**
 * Usa um item do inventário
 */
export async function usarItemInventario(userId, itemId) {
  const pet = obterPetAtualizado(userId);
  if (!pet) return { sucesso: false, mensagem: "Você não tem um pet!" };
  if (pet.saude <= 0) return { sucesso: false, mensagem: "💀 Seu pet está morto..." };

  const { usarItem } = await import("./economySystem.js");
  const resultado = await usarItem(userId, itemId);

  if (!resultado.sucesso) {
    return { sucesso: false, mensagem: resultado.erro };
  }

  const evolucaoInfo = verificarEvolucao(userId);
  const petAtualizado = buscarPet(userId);

  let descricaoMudancas = "";
  if (resultado.mudancas) {
    descricaoMudancas = Object.entries(resultado.mudancas)
      .map(([stat, val]) => `+${Math.round(val - (pet[stat] || 0))} ${stat}`)
      .join(", ");
  }

  return {
    sucesso: true,
    mensagem: resultado.carta
      ? `🃏 Pacote aberto! Você ganhou: ${resultado.carta.emoji} **${resultado.carta.nome}** (${resultado.carta.raridade})`
      : `${resultado.item.emoji} Você usou **${resultado.item.nome}**! ${descricaoMudancas}`,
    evolucao: mensagemEvolucao(evolucaoInfo),
    pet: petAtualizado,
  };
}

export default {
  obterPetAtualizado, alimentarPet, darAguaPet, brincarComPet,
  dormirPet, curarPet, limparPet, usarItemInventario
};
