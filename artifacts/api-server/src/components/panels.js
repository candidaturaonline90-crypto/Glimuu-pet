/**
 * Montador de Painéis Completos
 * Combina embeds + botões + menus em resposta completa
 */

import { criarBotoesPainel, criarBotoesInventario, criarBotoesCartas } from "./buttons.js";
import { criarMenuInventario, criarMenuCartas } from "./menus.js";
import { embedPainelPet, embedInventario, embedCartas, embedErro } from "../utils/embeds.js";
import { calcularStatus } from "../models/Pet.js";

export async function montarPainelPrincipal(pet, usuario) {
  try {
    const status = calcularStatus(pet);
    const { embed, attachment } = await embedPainelPet(pet, usuario);
    const botoes = criarBotoesPainel(usuario.id, pet);

    const payload = {
      embeds: [embed],
      components: botoes,
    };

    if (attachment) {
      payload.files = [attachment];
    }

    return payload;
  } catch (err) {
    console.error("[Painel] Erro ao montar painel principal:", err);
    return {
      embeds: [embedErro("Ocorreu um erro ao carregar o painel do pet. Tente novamente.")],
      components: [],
    };
  }
}

export function montarPainelInventario(pet, usuario) {
  const embed = embedInventario(pet, usuario);
  const menuInventario = criarMenuInventario(usuario.id, pet);
  const botoesVolta = criarBotoesInventario(usuario.id);

  const components = [];
  if (menuInventario) components.push(menuInventario);
  components.push(botoesVolta);

  return {
    embeds: [embed],
    components,
  };
}

export async function montarPainelCartas(userId, pet, usuario) {
  const embed = await embedCartas(userId, pet, usuario);
  const menuCartas = criarMenuCartas(userId);
  const botoesVolta = criarBotoesCartas(userId);

  const components = [];
  if (menuCartas) components.push(menuCartas);
  components.push(botoesVolta);

  return {
    embeds: [embed],
    components,
  };
}

export default { montarPainelPrincipal, montarPainelInventario, montarPainelCartas };
