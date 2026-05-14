/**
 * Comando /ranking — Exibe o ranking dos melhores pets
 */

import { SlashCommandBuilder, EmbedBuilder } from "discord.js";
import { getRanking } from "../models/Pet.js";
import { nomeEvolucao, emojiEvolucao } from "../utils/helpers.js";

export const data = new SlashCommandBuilder()
  .setName("ranking")
  .setDescription("Veja o ranking dos pets mais poderosos do servidor!");

export async function execute(interaction) {
  await interaction.deferReply();

  try {
    const ranking = await getRanking(10);

    const embed = new EmbedBuilder()
      .setColor(0xFFD700)
      .setTitle("🏆 Ranking dos Melhores Pets")
      .setDescription("Os pets mais poderosos do universo virtual!")
      .setTimestamp();

    if (ranking.length === 0) {
      embed.setDescription("Nenhum pet registrado ainda! Use `/pet` para criar o seu.");
      return interaction.editReply({ embeds: [embed] });
    }

    const medalhas = ["🥇", "🥈", "🥉", "4️⃣", "5️⃣", "6️⃣", "7️⃣", "8️⃣", "9️⃣", "🔟"];

    const linhas = await Promise.all(ranking.map(async (row, i) => {
      const medalha = medalhas[i] || `${i + 1}.`;
      const emojiEvol = emojiEvolucao(row.evolucao, row.caminho_evolucao);
      const nomeEvol = nomeEvolucao(row.evolucao, row.caminho_evolucao);

      let nomeUsuario = `<@${row.user_id}>`;
      try {
        const usuario = await interaction.client.users.fetch(row.user_id).catch(() => null);
        if (usuario) nomeUsuario = usuario.username;
      } catch { /* continua com @mention */ }

      return `${medalha} **${row.nome}** ${emojiEvol}\n> Dono: ${nomeUsuario} • Nível **${row.nivel}** • ${nomeEvol} • ${row.xp} XP`;
    }));

    embed.setDescription(linhas.join("\n\n"));
    embed.setFooter({ text: "Ranking baseado em nível e XP total" });

    await interaction.editReply({ embeds: [embed] });

  } catch (err) {
    console.error("[Cmd /ranking] Erro:", err);
    await interaction.editReply({
      embeds: [
        new EmbedBuilder()
          .setColor(0xFF4444)
          .setDescription("❌ Erro ao carregar o ranking. Tente novamente.")
      ]
    });
  }
}

export default { data, execute };
