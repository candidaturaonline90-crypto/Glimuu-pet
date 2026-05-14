/**
 * Construtores de Botões
 * Cria os botões interativos do painel do pet
 */

import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from "discord.js";
import { verificarTodosCooldowns } from "../systems/cooldownSystem.js";

/**
 * Cria as linhas de botões do painel principal do pet
 * @param {string} userId - ID do dono do pet (para validação)
 * @param {Object} pet - dados do pet (para desabilitar botões)
 * @returns {ActionRowBuilder[]} array de linhas de botões
 */
export function criarBotoesPainel(userId, pet) {
  const cooldowns = verificarTodosCooldowns(userId);
  const morto = pet.saude <= 0;
  const dormindo = pet.dormindo === 1;

  // Linha 1: Cuidados básicos
  const linha1 = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`pet:alimentar:${userId}`)
      .setLabel("Alimentar")
      .setEmoji("🍖")
      .setStyle(ButtonStyle.Success)
      .setDisabled(morto || cooldowns.alimentar.emCooldown || pet.fome >= 95),

    new ButtonBuilder()
      .setCustomId(`pet:beber:${userId}`)
      .setLabel("Dar Água")
      .setEmoji("💧")
      .setStyle(ButtonStyle.Primary)
      .setDisabled(morto || cooldowns.beber.emCooldown || pet.sede >= 95),

    new ButtonBuilder()
      .setCustomId(`pet:brincar:${userId}`)
      .setLabel("Brincar")
      .setEmoji("🎮")
      .setStyle(ButtonStyle.Success)
      .setDisabled(morto || dormindo || cooldowns.brincar.emCooldown || pet.energia < 15),

    new ButtonBuilder()
      .setCustomId(`pet:dormir:${userId}`)
      .setLabel(dormindo ? "Acordar" : "Dormir")
      .setEmoji(dormindo ? "☀️" : "😴")
      .setStyle(dormindo ? ButtonStyle.Primary : ButtonStyle.Secondary)
      .setDisabled(morto || cooldowns.dormir.emCooldown),
  );

  // Linha 2: Cuidados e itens
  const linha2 = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`pet:curar:${userId}`)
      .setLabel("Curar")
      .setEmoji("💊")
      .setStyle(pet.saude < 50 ? ButtonStyle.Danger : ButtonStyle.Secondary)
      .setDisabled(morto || cooldowns.curar.emCooldown || pet.saude >= 95),

    new ButtonBuilder()
      .setCustomId(`pet:limpar:${userId}`)
      .setLabel("Limpar")
      .setEmoji("🧼")
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(morto || cooldowns.limpar.emCooldown || pet.higiene >= 95),

    new ButtonBuilder()
      .setCustomId(`pet:inventario:${userId}`)
      .setLabel("Inventário")
      .setEmoji("🎁")
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(false),

    new ButtonBuilder()
      .setCustomId(`pet:cartas:${userId}`)
      .setLabel("Cartas")
      .setEmoji("🃏")
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(false),
  );

  return [linha1, linha2];
}

/**
 * Botões da tela de inventário
 */
export function criarBotoesInventario(userId) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`pet:voltar:${userId}`)
      .setLabel("← Voltar")
      .setEmoji("🔙")
      .setStyle(ButtonStyle.Secondary),
  );
}

/**
 * Botões da tela de cartas
 */
export function criarBotoesCartas(userId) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`pet:voltar:${userId}`)
      .setLabel("← Voltar")
      .setEmoji("🔙")
      .setStyle(ButtonStyle.Secondary),
  );
}

/**
 * Botão de voltar simples
 */
export function botaoVoltar(userId) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`pet:voltar:${userId}`)
      .setLabel("← Voltar ao Pet")
      .setEmoji("🐾")
      .setStyle(ButtonStyle.Primary),
  );
}

export default { criarBotoesPainel, criarBotoesInventario, criarBotoesCartas, botaoVoltar };
