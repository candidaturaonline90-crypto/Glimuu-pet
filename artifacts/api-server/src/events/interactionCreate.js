/**
 * Evento: Criação de Interação
 * Centraliza o tratamento de todos os Slash Commands, Botões e Menus
 */

import { Events, InteractionType } from "discord.js";
import { buscarPet, equiparCarta } from "../models/Pet.js";
import {
  alimentarPet, darAguaPet, brincarComPet, dormirPet,
  curarPet, limparPet, usarItemInventario, obterPetAtualizado
} from "../systems/petSystem.js";
import { montarPainelPrincipal, montarPainelInventario, montarPainelCartas } from "../components/panels.js";
import { embedResultadoAcao, embedErro } from "../utils/embeds.js";
import { extrairUserId, extrairExtra, verificarDono } from "../utils/helpers.js";
import { CARTAS_DATA } from "../systems/cardSystem.js";

export const name = Events.InteractionCreate;

export async function execute(interaction) {
  // === SLASH COMMANDS ===
  if (interaction.isChatInputCommand()) {
    const comando = interaction.client.commands.get(interaction.commandName);

    if (!comando) {
      console.error(`[InteractionCreate] Comando desconhecido: ${interaction.commandName}`);
      return;
    }

    try {
      await comando.execute(interaction);
    } catch (err) {
      console.error(`[InteractionCreate] Erro no comando /${interaction.commandName}:`, err);
      const errMsg = { embeds: [embedErro("Ocorreu um erro ao executar este comando.")], ephemeral: true };
      if (interaction.replied || interaction.deferred) {
        await interaction.followUp(errMsg).catch(() => {});
      } else {
        await interaction.reply(errMsg).catch(() => {});
      }
    }
    return;
  }

  // === BOTÕES ===
  if (interaction.isButton()) {
    await tratarBotao(interaction);
    return;
  }

  // === MENUS DE SELEÇÃO ===
  if (interaction.isStringSelectMenu()) {
    await tratarMenu(interaction);
    return;
  }
}

/**
 * Trata interações de botão
 */
async function tratarBotao(interaction) {
  const customId = interaction.customId;
  const partes = customId.split(":");
  const acao = partes[0] + ":" + partes[1]; // ex: "pet:alimentar"
  const userId = partes[2];

  // Verifica se o usuário é dono do painel
  if (!verificarDono(interaction, userId)) {
    return interaction.reply({
      embeds: [embedErro("❌ Este painel não é seu! Use `/pet` para abrir o seu.")],
      ephemeral: true,
    });
  }

  await interaction.deferUpdate();

  try {
    let resultado = null;
    let novoPainel = null;

    switch (acao) {
      case "pet:alimentar":
        resultado = alimentarPet(userId);
        break;

      case "pet:beber":
        resultado = darAguaPet(userId);
        break;

      case "pet:brincar":
        resultado = brincarComPet(userId);
        break;

      case "pet:dormir":
        resultado = dormirPet(userId);
        break;

      case "pet:curar":
        resultado = curarPet(userId);
        break;

      case "pet:limpar":
        resultado = limparPet(userId);
        break;

      case "pet:inventario": {
        const pet = obterPetAtualizado(userId);
        if (!pet) {
          await interaction.editReply({ embeds: [embedErro("Erro ao carregar pet.")], components: [] });
          return;
        }
        novoPainel = montarPainelInventario(pet, interaction.user);
        break;
      }

      case "pet:cartas": {
        const pet = obterPetAtualizado(userId);
        if (!pet) {
          await interaction.editReply({ embeds: [embedErro("Erro ao carregar pet.")], components: [] });
          return;
        }
        novoPainel = montarPainelCartas(userId, pet, interaction.user);
        break;
      }

      case "pet:voltar": {
        const pet = obterPetAtualizado(userId);
        if (!pet) {
          await interaction.editReply({ embeds: [embedErro("Erro ao carregar pet.")], components: [] });
          return;
        }
        novoPainel = await montarPainelPrincipal(pet, interaction.user);
        break;
      }

      default:
        console.warn(`[Botão] Ação desconhecida: ${acao}`);
        return;
    }

    // Se foi uma ação no pet, mostra resultado e atualiza painel
    if (resultado !== null) {
      const embedResultado = embedResultadoAcao(resultado, interaction.user);

      // Mostra o resultado brevemente via followUp efêmero
      await interaction.followUp({
        embeds: [embedResultado],
        ephemeral: true,
      }).catch(() => {});

      // Atualiza o painel principal
      if (resultado.sucesso) {
        const petFinal = resultado.pet || obterPetAtualizado(userId);
        if (petFinal) {
          novoPainel = await montarPainelPrincipal(petFinal, interaction.user);
        }
      }
    }

    // Atualiza a mensagem do painel
    if (novoPainel) {
      await interaction.editReply({
        embeds: novoPainel.embeds,
        components: novoPainel.components,
        files: novoPainel.files || [],
      });
    }

  } catch (err) {
    console.error(`[Botão] Erro ao processar ${acao}:`, err);
    await interaction.followUp({
      embeds: [embedErro("Ocorreu um erro ao processar esta ação.")],
      ephemeral: true,
    }).catch(() => {});
  }
}

/**
 * Trata interações de menus de seleção
 */
async function tratarMenu(interaction) {
  const customId = interaction.customId;
  const partes = customId.split(":");
  const acao = partes[0] + ":" + partes[1];
  const userId = partes[2];

  // Verifica propriedade
  if (!verificarDono(interaction, userId)) {
    return interaction.reply({
      embeds: [embedErro("❌ Este menu não é seu!")],
      ephemeral: true,
    });
  }

  await interaction.deferUpdate();

  try {
    switch (acao) {
      case "pet:usar_item": {
        const itemId = interaction.values[0];
        const resultado = await usarItemInventario(userId, itemId);

        await interaction.followUp({
          embeds: [embedResultadoAcao(resultado, interaction.user)],
          ephemeral: true,
        }).catch(() => {});

        if (resultado.sucesso) {
          const pet = obterPetAtualizado(userId);
          if (pet) {
            const painel = montarPainelInventario(pet, interaction.user);
            await interaction.editReply(painel);
          }
        }
        break;
      }

      case "pet:toggle_carta": {
        const cartaDbId = parseInt(interaction.values[0]);

        // Obtém estado atual da carta
        const { getDb } = await import("../database/database.js");
        const db = getDb();
        const cartaRow = db.prepare("SELECT * FROM cartas_jogador WHERE id = ? AND user_id = ?").get(cartaDbId, userId);

        if (!cartaRow) {
          await interaction.followUp({ embeds: [embedErro("Carta não encontrada!")], ephemeral: true });
          return;
        }

        const novoEstado = !cartaRow.equipada;
        const resultado = equiparCarta(userId, cartaDbId, novoEstado);

        if (resultado.erro) {
          await interaction.followUp({ embeds: [embedErro(resultado.erro)], ephemeral: true }).catch(() => {});
        } else {
          const carta = CARTAS_DATA[cartaRow.carta_id];
          const acao = novoEstado ? "equipada" : "desequipada";
          await interaction.followUp({
            embeds: [
              {
                color: novoEstado ? 0x7B1FA2 : 0x607D8B,
                description: `${carta?.emoji || "🃏"} **${carta?.nome || "Carta"}** foi ${acao}!`,
              }
            ],
            ephemeral: true,
          }).catch(() => {});
        }

        // Atualiza painel de cartas
        const pet = obterPetAtualizado(userId);
        if (pet) {
          const painel = montarPainelCartas(userId, pet, interaction.user);
          await interaction.editReply(painel);
        }
        break;
      }

      default:
        console.warn(`[Menu] Ação desconhecida: ${acao}`);
    }

  } catch (err) {
    console.error(`[Menu] Erro ao processar ${acao}:`, err);
    await interaction.followUp({
      embeds: [embedErro("Ocorreu um erro ao processar o menu.")],
      ephemeral: true,
    }).catch(() => {});
  }
}

export default { name, execute };
