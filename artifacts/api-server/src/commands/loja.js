/**
 * Comando /loja — Loja de itens e cartas
 */

import { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder } from "discord.js";
import { LOJA_ITENS, comprarItem } from "../systems/economySystem.js";
import { buscarPet } from "../models/Pet.js";
import { emojiRaridade } from "../utils/progressBar.js";

export const data = new SlashCommandBuilder()
  .setName("loja")
  .setDescription("Abre a loja de itens para seu pet.")
  .addSubcommand(sub =>
    sub.setName("ver")
      .setDescription("Vê os itens disponíveis na loja")
  )
  .addSubcommand(sub =>
    sub.setName("comprar")
      .setDescription("Compra um item da loja")
      .addStringOption(opt =>
        opt.setName("item")
          .setDescription("ID do item para comprar")
          .setRequired(true)
          .addChoices(
            ...Object.values(LOJA_ITENS).map(item => ({
              name: `${item.emoji} ${item.nome} — ${item.preco_moedas ? `${item.preco_moedas}🪙` : `${item.preco_gemas}💎`}`,
              value: item.id,
            })).slice(0, 25)
          )
      )
      .addIntegerOption(opt =>
        opt.setName("quantidade")
          .setDescription("Quantidade a comprar (padrão: 1)")
          .setMinValue(1)
          .setMaxValue(10)
          .setRequired(false)
      )
  );

export async function execute(interaction) {
  await interaction.deferReply({ ephemeral: false });

  try {
    const userId = interaction.user.id;
    const pet = buscarPet(userId);

    if (!pet) {
      return interaction.editReply({
        embeds: [
          new EmbedBuilder()
            .setColor(0xFF4444)
            .setDescription("❌ Você precisa de um pet para usar a loja! Use `/pet` primeiro.")
        ],
        ephemeral: true,
      });
    }

    const subcommand = interaction.options.getSubcommand();

    if (subcommand === "ver") {
      await mostrarLoja(interaction, pet);
    } else if (subcommand === "comprar") {
      await processarCompra(interaction, pet, userId);
    }

  } catch (err) {
    console.error("[Cmd /loja] Erro:", err);
    await interaction.editReply({
      embeds: [
        new EmbedBuilder()
          .setColor(0xFF4444)
          .setDescription("❌ Erro ao acessar a loja. Tente novamente.")
      ]
    });
  }
}

async function mostrarLoja(interaction, pet) {
  // Separa itens por tipo
  const itensBasicos = Object.values(LOJA_ITENS).filter(i => i.preco_moedas !== null && i.tipo !== "especial" && i.tipo !== "carta");
  const itensEspeciais = Object.values(LOJA_ITENS).filter(i => i.preco_gemas !== null || i.tipo === "especial");
  const itensCartas = Object.values(LOJA_ITENS).filter(i => i.tipo === "carta");

  const formatarItem = (item) => {
    const preco = item.preco_moedas !== null
      ? `🪙 ${item.preco_moedas} moedas`
      : `💎 ${item.preco_gemas} gemas`;
    return `${item.emoji} **${item.nome}** — ${preco}\n> *${item.descricao}*`;
  };

  const embed = new EmbedBuilder()
    .setColor(0xF57C00)
    .setTitle("🛒 Loja do PetBot")
    .setDescription(
      `Bem-vindo à loja!\n💰 Suas moedas: **${pet.moedas}** 🪙  •  Suas gemas: **${pet.gemas}** 💎\n\n` +
      `Use \`/loja comprar\` para comprar um item!`
    )
    .addFields(
      {
        name: "🍖 Itens Básicos",
        value: itensBasicos.map(formatarItem).join("\n\n") || "Nenhum item disponível",
        inline: false,
      },
      {
        name: "🌟 Itens Especiais (Gemas)",
        value: itensEspeciais.map(formatarItem).join("\n\n") || "Nenhum item disponível",
        inline: false,
      },
      {
        name: "🃏 Cartas e Pacotes",
        value: itensCartas.map(formatarItem).join("\n\n") || "Nenhum item disponível",
        inline: false,
      },
    )
    .setFooter({ text: "Dica: Pacotes de cartas têm chances de cartas raras!" })
    .setTimestamp();

  await interaction.editReply({ embeds: [embed] });
}

async function processarCompra(interaction, pet, userId) {
  const itemId = interaction.options.getString("item");
  const quantidade = interaction.options.getInteger("quantidade") || 1;

  const resultado = comprarItem(userId, itemId, quantidade);

  if (!resultado.sucesso) {
    return interaction.editReply({
      embeds: [
        new EmbedBuilder()
          .setColor(0xFF4444)
          .setTitle("❌ Compra Falhou")
          .setDescription(resultado.erro)
      ]
    });
  }

  const { item } = resultado;
  const petAtualizado = buscarPet(userId);

  const embed = new EmbedBuilder()
    .setColor(0x4CAF50)
    .setTitle("✅ Compra Realizada!")
    .setDescription(
      `${item.emoji} **${item.nome}** ×${quantidade} adicionado ao inventário!\n\n` +
      `*${item.descricao}*`
    )
    .addFields({
      name: "💰 Saldo Restante",
      value: `🪙 ${petAtualizado?.moedas || pet.moedas} Moedas  •  💎 ${petAtualizado?.gemas || pet.gemas} Gemas`,
      inline: false,
    })
    .setFooter({ text: "Use o item em /pet → Inventário" })
    .setTimestamp();

  await interaction.editReply({ embeds: [embed] });
}

export default { data, execute };
