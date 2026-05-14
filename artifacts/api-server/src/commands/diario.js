/**
 * Comando /diario — Coleta a recompensa diária
 */

import { SlashCommandBuilder, EmbedBuilder } from "discord.js";
import { coletarRecompensaDiaria } from "../systems/economySystem.js";
import { buscarPet } from "../models/Pet.js";
import { formatarTempoCooldown } from "../utils/helpers.js";

export const data = new SlashCommandBuilder()
  .setName("diario")
  .setDescription("Coleta sua recompensa diária! Disponível a cada 22 horas.");

export async function execute(interaction) {
  await interaction.deferReply({ ephemeral: true });

  try {
    const userId = interaction.user.id;
    const pet = buscarPet(userId);

    if (!pet) {
      return interaction.editReply({
        embeds: [
          new EmbedBuilder()
            .setColor(0xFF4444)
            .setDescription("❌ Você não tem um pet ainda! Use `/pet` para criar um.")
        ]
      });
    }

    const resultado = coletarRecompensaDiaria(userId);

    if (!resultado.sucesso) {
      if (resultado.tempoRestante) {
        const tempo = formatarTempoCooldown(resultado.tempoRestante);
        return interaction.editReply({
          embeds: [
            new EmbedBuilder()
              .setColor(0xFF8C00)
              .setTitle("⏰ Recompensa Diária")
              .setDescription(`Você já coletou hoje! Volte em **${tempo}**.`)
              .setFooter({ text: "Colete todos os dias para bônus acumulados!" })
          ]
        });
      }
      return interaction.editReply({
        embeds: [
          new EmbedBuilder()
            .setColor(0xFF4444)
            .setDescription(`❌ ${resultado.erro}`)
        ]
      });
    }

    // Recompensa coletada com sucesso!
    const r = resultado.recompensa;
    const itens = [];
    if (r.moedas) itens.push(`🪙 **+${r.moedas}** Moedas`);
    if (r.gemas) itens.push(`💎 **+${r.gemas}** Gemas`);
    if (r.carta) itens.push(`🃏 **Pacote de Cartas** adicionado ao inventário!`);

    const embed = new EmbedBuilder()
      .setColor(0xFFD700)
      .setTitle("🎁 Recompensa Diária Coletada!")
      .setDescription(
        `${r.descricao}\n\n` +
        `**${pet.nome}** ficou feliz com sua visita!\n\n` +
        `**Você recebeu:**\n${itens.join("\n")}`
      )
      .addFields({
        name: "💰 Saldo Atual",
        value: `Ver em \`/pet\``,
        inline: false,
      })
      .setFooter({ text: "Volte amanhã para mais recompensas! 🐾" })
      .setTimestamp();

    await interaction.editReply({ embeds: [embed] });

  } catch (err) {
    console.error("[Cmd /diario] Erro:", err);
    await interaction.editReply({
      embeds: [
        new EmbedBuilder()
          .setColor(0xFF4444)
          .setDescription("❌ Erro ao coletar recompensa. Tente novamente.")
      ]
    });
  }
}

export default { data, execute };
