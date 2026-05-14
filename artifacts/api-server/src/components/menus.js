/**
 * Construtores de Menus de Seleção
 * Cria os menus interativos para inventário e cartas
 */

import { ActionRowBuilder, StringSelectMenuBuilder } from "discord.js";
import { getInventario } from "../models/Pet.js";
import { getTodasCartas } from "../models/Pet.js";
import { LOJA_ITENS } from "../systems/economySystem.js";
import { CARTAS_DATA } from "../systems/cardSystem.js";
import { emojiRaridade } from "../utils/progressBar.js";

/**
 * Cria o menu de seleção do inventário
 * @param {string} userId
 * @param {Object} pet
 * @returns {ActionRowBuilder|null} linha do menu ou null se inventário vazio
 */
export function criarMenuInventario(userId, pet) {
  const inv = getInventario(pet);
  const itens = Object.entries(inv).filter(([, qtd]) => qtd > 0);

  if (itens.length === 0) return null;

  const opcoes = itens.slice(0, 25).map(([itemId, quantidade]) => {
    const item = LOJA_ITENS[itemId];
    if (!item) return null;

    // Monta descrição do efeito
    const efeitos = Object.entries(item.efeito || {})
      .map(([stat, val]) => `${val > 0 ? "+" : ""}${val} ${stat}`)
      .join(", ");

    return {
      label: `${item.nome} (x${quantidade})`,
      description: efeitos || item.descricao.slice(0, 80),
      value: itemId,
      emoji: item.emoji,
    };
  }).filter(Boolean);

  if (opcoes.length === 0) return null;

  const menu = new StringSelectMenuBuilder()
    .setCustomId(`pet:usar_item:${userId}`)
    .setPlaceholder("🎒 Selecione um item para usar...")
    .addOptions(opcoes);

  return new ActionRowBuilder().addComponents(menu);
}

/**
 * Cria o menu de seleção de cartas (equipar/desequipar)
 * @param {string} userId
 * @returns {ActionRowBuilder|null}
 */
export function criarMenuCartas(userId) {
  const cartas = getTodasCartas(userId);

  if (cartas.length === 0) return null;

  const opcoes = cartas.slice(0, 25).map((cartaRow) => {
    const carta = CARTAS_DATA[cartaRow.carta_id];
    if (!carta) return null;

    const rarEmoji = emojiRaridade(carta.raridade);
    const status = cartaRow.equipada ? "✅ Equipada" : "▪️ Na bolsa";

    return {
      label: carta.nome,
      description: `${carta.raridade} • ${status}`,
      value: String(cartaRow.id),
      emoji: carta.emoji,
    };
  }).filter(Boolean);

  if (opcoes.length === 0) return null;

  const menu = new StringSelectMenuBuilder()
    .setCustomId(`pet:toggle_carta:${userId}`)
    .setPlaceholder("🃏 Selecione uma carta para equipar/desequipar...")
    .addOptions(opcoes);

  return new ActionRowBuilder().addComponents(menu);
}

export default { criarMenuInventario, criarMenuCartas };
