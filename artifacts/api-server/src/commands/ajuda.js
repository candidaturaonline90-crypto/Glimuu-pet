/**
 * Comando /ajuda — Exibe o guia completo do bot
 */

import { SlashCommandBuilder, EmbedBuilder } from "discord.js";

export const data = new SlashCommandBuilder()
  .setName("ajuda")
  .setDescription("Exibe o guia completo do PetBot!");

export async function execute(interaction) {
  const embed = new EmbedBuilder()
    .setColor(0x7BC8A4)
    .setTitle("🐾 Guia do PetBot")
    .setDescription(
      "Bem-vindo ao **PetBot** — o jogo de pet virtual do Discord!\n" +
      "Cuide do seu pet, evolua-o e colete cartas raras!"
    )
    .addFields(
      {
        name: "📋 Comandos",
        value: [
          "`/pet` — Abre o painel interativo do seu pet",
          "`/ranking` — Vê o ranking dos melhores pets",
          "`/loja` — Compra itens e pacotes de cartas",
          "`/diario` — Coleta sua recompensa diária",
          "`/ajuda` — Este guia",
        ].join("\n"),
        inline: false,
      },
      {
        name: "🎮 Como Jogar",
        value: [
          "1. Use `/pet` para criar e ver seu pet",
          "2. Use os botões para cuidar dele",
          "3. As stats diminuem com o tempo!",
          "4. Cuide bem para evoluir e ganhar cartas",
          "5. Colecione cartas raras para modificar a evolução",
        ].join("\n"),
        inline: false,
      },
      {
        name: "📊 Atributos do Pet",
        value: [
          "🍖 **Fome** — Alimente regularmente",
          "💧 **Sede** — Dê água com frequência",
          "😊 **Felicidade** — Brinque com seu pet",
          "🧠 **Sanidade** — Cuide do bem-estar mental",
          "❤️ **Saúde** — Use poções quando ficar doente",
          "⚡ **Energia** — Deixe descansar quando precisar",
          "🧼 **Higiene** — Limpe regularmente",
        ].join("\n"),
        inline: false,
      },
      {
        name: "✨ Evoluções",
        value: [
          "🥚 **Ovo** (Nível 1-4) — O início da jornada",
          "🐣 **Filhote** (Nível 5-14) — Primeiros passos",
          "🐥 **Jovem** (Nível 15-29) — Crescendo!",
          "✨ **Adulto** (Nível 30-49) — Forma completa",
          "👑 **Ancião** (Nível 50+) — Poder máximo",
          "",
          "**Caminhos de Evolução:**",
          "🌟 Normal • 🌑 Sombrio • 💫 Místico • ☠️ Corrompido",
        ].join("\n"),
        inline: false,
      },
      {
        name: "🃏 Sistema de Cartas",
        value: [
          "Cartas modificam o pet e desbloqueiam evoluções especiais!",
          "",
          "**Raridades:**",
          "⬜ Comum • 🔵 Rara • 🟣 Épica • 🟡 Lendária • 🌟 Mítica",
          "",
          "Compre **Pacotes de Cartas** na `/loja` ou encontre em eventos!",
        ].join("\n"),
        inline: false,
      },
      {
        name: "😊 Personalidades",
        value: [
          "Seu pet desenvolve personalidade baseada em como você o trata:",
          "🥺 Carente • 😤 Agressivo • 🥰 Fofo • 🌑 Sombrio",
          "🎉 Brincalhão • 😴 Preguiçoso • ⚔️ Corajoso • 🔮 Místico",
        ].join("\n"),
        inline: false,
      },
      {
        name: "⚠️ Dicas Importantes",
        value: [
          "• As stats **diminuem com o tempo** mesmo offline!",
          "• **Sede** cai mais rápido que fome",
          "• Sanidade crítica pode levar à evolução corrompida",
          "• Coleta a `/diario` todos os dias para bônus!",
          "• Eventos aleatórios acontecem ao interagir com o bot",
        ].join("\n"),
        inline: false,
      },
    )
    .setFooter({ text: "🐾 Bom jogo! Cuide bem do seu pet!" })
    .setTimestamp();

  await interaction.reply({ embeds: [embed] });
}

export default { data, execute };
