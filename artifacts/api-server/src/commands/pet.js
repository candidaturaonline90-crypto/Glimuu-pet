/**
 * Comando /pet — Abre o painel principal do pet
 */

import { SlashCommandBuilder } from "discord.js";
import { buscarPet, criarPet, calcularStatus } from "../models/Pet.js";
import { obterPetAtualizado } from "../systems/petSystem.js";
import { montarPainelPrincipal } from "../components/panels.js";
import { embedBoasVindas, embedErro } from "../utils/embeds.js";

export const data = new SlashCommandBuilder()
  .setName("pet")
  .setDescription("Abre o painel interativo do seu pet virtual.")
  .addStringOption(opt =>
    opt.setName("nome")
      .setDescription("Nome do seu pet (apenas na criação)")
      .setRequired(false)
      .setMaxLength(20)
  );

export async function execute(interaction) {
  await interaction.deferReply();

  try {
    const userId = interaction.user.id;
    const guildId = interaction.guildId || "dm";

    let pet = buscarPet(userId);

    // Cria pet se não existir
    if (!pet) {
      const nomeEscolhido = interaction.options.getString("nome")?.trim() || "Pou";
      // Filtragem básica do nome
      const nomeLimpo = nomeEscolhido.replace(/[^\w\sÀ-ÿ]/g, "").slice(0, 20) || "Pou";

      pet = criarPet(userId, guildId, nomeLimpo);

      // Mensagem de boas vindas
      const embedBV = embedBoasVindas(pet, interaction.user);
      await interaction.editReply({ embeds: [embedBV] });

      // Pausa breve antes do painel
      await new Promise(r => setTimeout(r, 1500));
    }

    // Aplica decaimento e obtém pet atualizado
    pet = obterPetAtualizado(userId);
    if (!pet) {
      return interaction.editReply({ embeds: [embedErro("Erro ao carregar seu pet. Tente novamente.")] });
    }

    // Monta e envia o painel principal
    const painel = await montarPainelPrincipal(pet, interaction.user);
    await interaction.editReply(painel);

  } catch (err) {
    console.error("[Cmd /pet] Erro:", err);
    const errMsg = { embeds: [embedErro("Ocorreu um erro ao abrir o painel do seu pet. Tente novamente.")] };
    if (interaction.deferred || interaction.replied) {
      await interaction.editReply(errMsg).catch(() => {});
    } else {
      await interaction.reply({ ...errMsg, ephemeral: true }).catch(() => {});
    }
  }
}

export default { data, execute };
