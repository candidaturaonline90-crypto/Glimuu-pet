/**
 * Construtores de Embeds
 * Cria todos os embeds visuais do bot
 */

import { EmbedBuilder, AttachmentBuilder } from "discord.js";
import { blocoDeSats, barraXP, emojiStatus, nomeStatus, corEvolucao, emojiRaridade } from "./progressBar.js";
import { gerarCardPet } from "./canvasRenderer.js";
import { xpParaProximoNivel, calcularStatus, getInventario, getTodasCartas } from "../models/Pet.js";
import { nomeEvolucao, emojiEvolucao, formatarData } from "./helpers.js";
import { LOJA_ITENS } from "../systems/economySystem.js";
import { CARTAS_DATA } from "../systems/cardSystem.js";
import { infoPersonalidade } from "../systems/personalitySystem.js";
import { getAlertas } from "../systems/decaySystem.js";

/**
 * Cria o embed principal do painel do pet
 */
export async function embedPainelPet(pet, usuario) {
  const status = calcularStatus(pet);
  const xpNecessario = xpParaProximoNivel(pet.nivel);
  const corEmbed = corEvolucao(pet.caminho_evolucao, status);
  const emojiEvol = emojiEvolucao(pet.evolucao, pet.caminho_evolucao);
  const nomeEvol = nomeEvolucao(pet.evolucao, pet.caminho_evolucao);
  const personalidade = infoPersonalidade(pet.personalidade);
  const alertas = getAlertas(pet);

  // Tenta gerar card canvas
  let attachment = null;
  let imagemNome = null;
  try {
    const cardBuffer = await gerarCardPet(pet);
    if (cardBuffer) {
      attachment = new AttachmentBuilder(cardBuffer, { name: "pet-card.png" });
      imagemNome = "attachment://pet-card.png";
    }
  } catch {
    // sem imagem se canvas não disponível
  }

  const embed = new EmbedBuilder()
    .setColor(corEmbed)
    .setTitle(`${emojiEvol} ${pet.nome}`)
    .setAuthor({
      name: `Pet de ${usuario.displayName || usuario.username}`,
      iconURL: usuario.displayAvatarURL({ dynamic: true }),
    })
    .setDescription(
      [
        `${emojiStatus(status)} **Status:** ${nomeStatus(status)}`,
        `${personalidade.emoji} **Personalidade:** ${personalidade.nome}`,
        `✨ **Evolução:** ${nomeEvol}`,
        `⭐ **Nível ${pet.nivel}** — ${barraXP(pet.xp, xpNecessario)}`,
        "",
        alertas.length > 0 ? `> ⚠️ ${alertas.join("\n> ⚠️ ")}` : "",
      ].filter(l => l !== undefined).join("\n")
    )
    .addFields(
      {
        name: "📊 Atributos",
        value: blocoDeSats(pet),
        inline: false,
      },
      {
        name: "💰 Carteira",
        value: `🪙 **${pet.moedas}** Moedas  •  💎 **${pet.gemas}** Gemas`,
        inline: true,
      },
      {
        name: "📅 Info",
        value: `Criado em: ${formatarData(pet.criado_em)}`,
        inline: true,
      },
    )
    .setFooter({ text: "🐾 Use os botões abaixo para interagir com seu pet!" })
    .setTimestamp();

  if (imagemNome) embed.setImage(imagemNome);

  return { embed, attachment };
}

/**
 * Embed de resultado de ação (alimentar, beber, etc.)
 */
export function embedResultadoAcao(resultado, usuario) {
  const pet = resultado.pet;
  const status = calcularStatus(pet);
  const cor = resultado.sucesso ? corEvolucao(pet?.caminho_evolucao, status) : 0xFF4444;

  const embed = new EmbedBuilder()
    .setColor(cor)
    .setDescription(resultado.mensagem);

  // Extras: XP, level up, recompensa
  const extras = [];
  if (resultado.xpGanho) extras.push(`⭐ +${resultado.xpGanho} XP`);
  if (resultado.recompensa?.moedas) extras.push(`🪙 +${resultado.recompensa.moedas} Moedas`);
  if (resultado.recompensa?.gemas) extras.push(`💎 +${resultado.recompensa.gemas} Gemas`);

  if (extras.length > 0) {
    embed.addFields({ name: "📦 Recompensas", value: extras.join("  "), inline: false });
  }

  if (resultado.levelUp) {
    embed.addFields({
      name: "🎉 LEVEL UP!",
      value: `Seu pet alcançou o **Nível ${resultado.nivelNovo}**! Incrível!`,
      inline: false,
    });
  }

  if (resultado.evolucao) {
    embed.addFields({
      name: "✨ Evolução!",
      value: resultado.evolucao,
      inline: false,
    });
  }

  if (resultado.evento) {
    const e = resultado.evento;
    embed.addFields({
      name: `${e.evento.emoji} Evento: ${e.evento.nome}`,
      value: `${e.descricao}\n> ${e.resultado.descricao}`,
      inline: false,
    });
  }

  return embed;
}

/**
 * Embed do inventário
 */
export function embedInventario(pet, usuario) {
  const inv = getInventario(pet);
  const itens = Object.entries(inv).filter(([, qtd]) => qtd > 0);

  const embed = new EmbedBuilder()
    .setColor(0xF57C00)
    .setTitle("🎒 Inventário")
    .setAuthor({
      name: `Pet de ${usuario.displayName || usuario.username}`,
      iconURL: usuario.displayAvatarURL({ dynamic: true }),
    });

  if (itens.length === 0) {
    embed.setDescription("Seu inventário está vazio!\nCompre itens na `/loja` para cuidar do seu pet. 🛒");
  } else {
    const linhas = itens.map(([itemId, qtd]) => {
      const item = LOJA_ITENS[itemId];
      if (!item) return `▪️ \`${itemId}\` x${qtd}`;
      return `${item.emoji} **${item.nome}** ×${qtd}\n> ${item.descricao}`;
    });

    embed.setDescription(linhas.join("\n\n"));
    embed.setFooter({ text: "Selecione um item no menu abaixo para usar!" });
  }

  embed.addFields({
    name: "💰 Carteira",
    value: `🪙 ${pet.moedas} Moedas  •  💎 ${pet.gemas} Gemas`,
    inline: false,
  });

  return embed;
}

/**
 * Embed de cartas
 */
export function embedCartas(userId, pet, usuario) {
  const cartas = getTodasCartas(userId);

  const embed = new EmbedBuilder()
    .setColor(0x7B1FA2)
    .setTitle("🃏 Coleção de Cartas")
    .setAuthor({
      name: `Pet de ${usuario.displayName || usuario.username}`,
      iconURL: usuario.displayAvatarURL({ dynamic: true }),
    });

  if (cartas.length === 0) {
    embed.setDescription(
      "Você não tem nenhuma carta!\n" +
      "• Compre um **Pacote de Cartas** na `/loja`\n" +
      "• Encontre cartas em **eventos aleatórios**\n" +
      "• Obtenha cartas ao cuidar bem do seu pet!"
    );
  } else {
    const equipadas = cartas.filter(c => c.equipada);
    const naBolsa = cartas.filter(c => !c.equipada);

    let desc = "";
    if (equipadas.length > 0) {
      desc += "**✅ Cartas Equipadas:**\n";
      desc += equipadas.map(c => {
        const carta = CARTAS_DATA[c.carta_id];
        if (!carta) return `▪️ Carta desconhecida`;
        return `${emojiRaridade(carta.raridade)} ${carta.emoji} **${carta.nome}** — *${carta.raridade}*`;
      }).join("\n");
      desc += "\n\n";
    }

    if (naBolsa.length > 0) {
      desc += "**📦 Na Bolsa:**\n";
      desc += naBolsa.map(c => {
        const carta = CARTAS_DATA[c.carta_id];
        if (!carta) return `▪️ Carta desconhecida`;
        return `${emojiRaridade(carta.raridade)} ${carta.emoji} **${carta.nome}** — *${carta.raridade}*`;
      }).join("\n");
    }

    embed.setDescription(desc.trim());
    embed.setFooter({ text: "Máx. 3 cartas equipadas. Selecione uma carta abaixo para equipar/desequipar." });
  }

  embed.addFields({
    name: "📊 Total de Cartas",
    value: `${cartas.length} cartas  •  ${cartas.filter(c => c.equipada).length}/3 equipadas`,
    inline: false,
  });

  return embed;
}

/**
 * Embed de erro padronizado
 */
export function embedErro(mensagem, titulo = "❌ Erro") {
  return new EmbedBuilder()
    .setColor(0xFF4444)
    .setTitle(titulo)
    .setDescription(mensagem);
}

/**
 * Embed de criação de pet (boas vindas)
 */
export function embedBoasVindas(pet, usuario) {
  return new EmbedBuilder()
    .setColor(0x7BC8A4)
    .setTitle("🥚 Um Novo Pet Nasceu!")
    .setDescription(
      `Bem-vindo ao mundo, **${pet.nome}**! 🎉\n\n` +
      `${usuario.username}, seu novo pet está pronto para ser cuidado!\n\n` +
      "**Como começar:**\n" +
      "• Use `/pet` para ver seu pet\n" +
      "• Alimente, cuide e brinque com ele\n" +
      "• Evolua-o com cartas e experiência\n" +
      "• Compre itens com `/loja`\n" +
      "• Colete a recompensa diária com `/diario`"
    )
    .addFields({
      name: "🌟 Dica",
      value: "Seu pet precisa de atenção regular! As stats decaem com o tempo. Cuide bem dele!",
      inline: false,
    })
    .setFooter({ text: "🐾 Que comecem as aventuras!" });
}

export default {
  embedPainelPet, embedResultadoAcao, embedInventario,
  embedCartas, embedErro, embedBoasVindas
};
