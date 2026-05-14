/**
 * Sistema Principal do Pet
 * Centraliza todas as ações e lógica principal do pet
 */

import { buscarPet, atualizarPet, clampStats, adicionarXP, getInventario, calcularStatus } from "../models/Pet.js";
import { aplicarDecaimento } from "./decaySystem.js";
import { verificarEvolucao, mensagemEvolucao } from "./evolutionSystem.js";
import { verificarCooldown, definirCooldown, mensagemCooldown } from "./cooldownSystem.js";
import { recompensaCuidado, usarItem, LOJA_ITENS } from "./economySystem.js";
import { registrarAcao, aplicarBonusPersonalidade } from "./personalitySystem.js";
import { verificarEventoAleatorio } from "./randomEvents.js";

const XP_BASE = {
  alimentar: 5,
  beber: 3,
  brincar: 10,
  dormir: 8,
  curar: 5,
  limpar: 4,
};

export async function obterPetAtualizado(userId) {
  return aplicarDecaimento(userId);
}

export async function alimentarPet(userId) {
  const resultado = await verificarCooldown(userId, "alimentar");
  if (resultado.emCooldown) {
    return { sucesso: false, mensagem: mensagemCooldown("alimentar", resultado.tempoRestante) };
  }

  const pet = await obterPetAtualizado(userId);
  if (!pet) return { sucesso: false, mensagem: "Você não tem um pet!" };
  if (pet.saude <= 0) return { sucesso: false, mensagem: "💀 Seu pet está morto e não pode ser alimentado..." };

  const inv = getInventario(pet);
  let itemUsado = null;
  let bonusFome = 20;

  for (const [itemId, qtd] of Object.entries(inv)) {
    const item = LOJA_ITENS[itemId];
    if (item && item.tipo === "comida" && qtd > 0) {
      itemUsado = item;
      bonusFome = item.efeito.fome || 20;
      const novoInv = { ...inv };
      novoInv[itemId] = qtd - 1;
      if (novoInv[itemId] <= 0) delete novoInv[itemId];
      await atualizarPet(userId, { inventario: JSON.stringify(novoInv) });
      break;
    }
  }

  if (pet.fome >= 95) {
    return { sucesso: false, mensagem: "🍖 Seu pet já está bem alimentado! Não force a comida." };
  }

  const novaFome = Math.min(100, pet.fome + bonusFome);
  const novaFelicidade = Math.min(100, pet.felicidade + 5);

  await atualizarPet(userId, {
    fome: novaFome,
    felicidade: novaFelicidade,
    ultima_interacao: Date.now()
  });

  const xpGanho = await aplicarBonusPersonalidade(userId, "alimentar", XP_BASE.alimentar);
  const { levelUp, nivelNovo } = await adicionarXP(userId, xpGanho);
  const recompensa = await recompensaCuidado(userId, "alimentar");
  await registrarAcao(userId, "alimentar");
  await definirCooldown(userId, "alimentar");

  const evolucaoInfo = await verificarEvolucao(userId);
  const evento = await verificarEventoAleatorio(userId);

  const petAtualizado = await buscarPet(userId);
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

export async function darAguaPet(userId) {
  const resultado = await verificarCooldown(userId, "beber");
  if (resultado.emCooldown) {
    return { sucesso: false, mensagem: mensagemCooldown("beber", resultado.tempoRestante) };
  }

  const pet = await obterPetAtualizado(userId);
  if (!pet) return { sucesso: false, mensagem: "Você não tem um pet!" };
  if (pet.saude <= 0) return { sucesso: false, mensagem: "💀 Seu pet está morto..." };

  if (pet.sede >= 95) {
    return { sucesso: false, mensagem: "💧 Seu pet já está hidratado! Não force mais água." };
  }

  await atualizarPet(userId, {
    sede: Math.min(100, pet.sede + 30),
    felicidade: Math.min(100, pet.felicidade + 3),
    ultima_interacao: Date.now()
  });

  const xpGanho = XP_BASE.beber;
  await adicionarXP(userId, xpGanho);
  const recompensa = await recompensaCuidado(userId, "beber");
  await registrarAcao(userId, "beber");
  await definirCooldown(userId, "beber");

  const evolucaoInfo = await verificarEvolucao(userId);
  const evento = await verificarEventoAleatorio(userId);
  const petAtualizado = await buscarPet(userId);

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

export async function brincarComPet(userId) {
  const resultado = await verificarCooldown(userId, "brincar");
  if (resultado.emCooldown) {
    return { sucesso: false, mensagem: mensagemCooldown("brincar", resultado.tempoRestante) };
  }

  const pet = await obterPetAtualizado(userId);
  if (!pet) return { sucesso: false, mensagem: "Você não tem um pet!" };
  if (pet.saude <= 0) return { sucesso: false, mensagem: "💀 Seu pet está morto..." };
  if (pet.dormindo) return { sucesso: false, mensagem: "😴 Seu pet está dormindo! Deixe ele descansar." };

  if (pet.energia < 15) {
    return { sucesso: false, mensagem: "😪 Seu pet está muito cansado para brincar! Deixe ele descansar primeiro." };
  }

  const bonusFelicidade = await aplicarBonusPersonalidade(userId, "brincar", 20);
  const xpBase = XP_BASE.brincar;
  const xpGanho = await aplicarBonusPersonalidade(userId, "brincar", xpBase);

  await atualizarPet(userId, clampStats({
    felicidade: pet.felicidade + bonusFelicidade,
    energia: pet.energia - 15,
    fome: pet.fome - 5,
    higiene: pet.higiene - 3,
    ultima_interacao: Date.now()
  }));

  const { levelUp, nivelNovo } = await adicionarXP(userId, xpGanho);
  const recompensa = await recompensaCuidado(userId, "brincar");
  await registrarAcao(userId, "brincar");
  await definirCooldown(userId, "brincar");

  const evolucaoInfo = await verificarEvolucao(userId);
  const evento = await verificarEventoAleatorio(userId);
  const petAtualizado = await buscarPet(userId);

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

export async function dormirPet(userId) {
  const resultado = await verificarCooldown(userId, "dormir");
  if (resultado.emCooldown) {
    return { sucesso: false, mensagem: mensagemCooldown("dormir", resultado.tempoRestante) };
  }

  const pet = await obterPetAtualizado(userId);
  if (!pet) return { sucesso: false, mensagem: "Você não tem um pet!" };
  if (pet.saude <= 0) return { sucesso: false, mensagem: "💀 Seu pet está morto..." };

  if (pet.dormindo) {
    const horasDormiu = (Date.now() - (Number(pet.hora_dormir) || Date.now())) / (1000 * 60 * 60);
    const energiaRecuperada = Math.min(pet.energia + horasDormiu * 25, 100);

    await atualizarPet(userId, {
      dormindo: 0,
      hora_dormir: null,
      energia: energiaRecuperada,
      ultima_interacao: Date.now()
    });

    const xpGanho = XP_BASE.dormir;
    await adicionarXP(userId, xpGanho);
    await registrarAcao(userId, "dormir");

    const petAtualizado = await buscarPet(userId);
    return {
      sucesso: true,
      acao: "acordar",
      mensagem: `☀️ **${pet.nome}** acordou descansado! (+${Math.round(energiaRecuperada - pet.energia)} Energia)`,
      xpGanho,
      pet: petAtualizado,
    };
  }

  await atualizarPet(userId, {
    dormindo: 1,
    hora_dormir: Date.now(),
    ultima_interacao: Date.now()
  });

  await definirCooldown(userId, "dormir");

  const petAtualizado = await buscarPet(userId);
  return {
    sucesso: true,
    acao: "dormir",
    mensagem: `😴 **${pet.nome}** foi dormir! Deixe ele descansar e volte mais tarde para acordar.`,
    pet: petAtualizado,
  };
}

export async function curarPet(userId) {
  const resultado = await verificarCooldown(userId, "curar");
  if (resultado.emCooldown) {
    return { sucesso: false, mensagem: mensagemCooldown("curar", resultado.tempoRestante) };
  }

  const pet = await obterPetAtualizado(userId);
  if (!pet) return { sucesso: false, mensagem: "Você não tem um pet!" };
  if (pet.saude <= 0) return { sucesso: false, mensagem: "💀 Seu pet está morto. Use um item de ressurreição." };

  if (pet.saude >= 95) {
    return { sucesso: false, mensagem: "💊 Seu pet já está com saúde plena!" };
  }

  const inv = getInventario(pet);
  if (!inv.pocao_cura || inv.pocao_cura <= 0) {
    return {
      sucesso: false,
      mensagem: "💊 Você não tem **Poção de Cura** no inventário! Compre uma na `/loja`.",
    };
  }

  const novoInv = { ...inv };
  novoInv.pocao_cura -= 1;
  if (novoInv.pocao_cura <= 0) delete novoInv.pocao_cura;

  await atualizarPet(userId, clampStats({
    saude: pet.saude + 30,
    inventario: JSON.stringify(novoInv),
    ultima_interacao: Date.now()
  }));

  const xpGanho = XP_BASE.curar;
  await adicionarXP(userId, xpGanho);
  const recompensa = await recompensaCuidado(userId, "curar");
  await definirCooldown(userId, "curar");

  const evolucaoInfo = await verificarEvolucao(userId);
  const petAtualizado = await buscarPet(userId);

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

export async function limparPet(userId) {
  const resultado = await verificarCooldown(userId, "limpar");
  if (resultado.emCooldown) {
    return { sucesso: false, mensagem: mensagemCooldown("limpar", resultado.tempoRestante) };
  }

  const pet = await obterPetAtualizado(userId);
  if (!pet) return { sucesso: false, mensagem: "Você não tem um pet!" };
  if (pet.saude <= 0) return { sucesso: false, mensagem: "💀 Seu pet está morto..." };

  if (pet.higiene >= 95) {
    return { sucesso: false, mensagem: "🧼 Seu pet já está limpo!" };
  }

  await atualizarPet(userId, clampStats({
    higiene: pet.higiene + 35,
    felicidade: pet.felicidade + 5,
    ultima_interacao: Date.now()
  }));

  const xpGanho = XP_BASE.limpar;
  await adicionarXP(userId, xpGanho);
  const recompensa = await recompensaCuidado(userId, "limpar");
  await definirCooldown(userId, "limpar");

  const evolucaoInfo = await verificarEvolucao(userId);
  const petAtualizado = await buscarPet(userId);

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

export async function usarItemInventario(userId, itemId) {
  const pet = await obterPetAtualizado(userId);
  if (!pet) return { sucesso: false, mensagem: "Você não tem um pet!" };
  if (pet.saude <= 0) return { sucesso: false, mensagem: "💀 Seu pet está morto..." };

  const resultado = await usarItem(userId, itemId);

  if (!resultado.sucesso) {
    return { sucesso: false, mensagem: resultado.erro };
  }

  const evolucaoInfo = await verificarEvolucao(userId);
  const petAtualizado = await buscarPet(userId);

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
