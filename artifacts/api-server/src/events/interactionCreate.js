/**
 * Evento: Criação de Interação
 * Centraliza o tratamento de todos os Slash Commands, Botões e Menus
 */

import { Events } from "discord.js";
import { equiparCarta } from "../models/Pet.js";
import {
  alimentarPet, darAguaPet, brincarComPet, dormirPet,
  curarPet, limparPet, usarItemInventario, obterPetAtualizado
} from "../systems/petSystem.js";
import { montarPainelPrincipal, montarPainelInventario, montarPainelCartas } from "../components/panels.js";
import { embedResultadoAcao, embedErro } from "../utils/embeds.js";
import { verificarDono } from "../utils/helpers.js";
import { CARTAS_DATA } from "../systems/cardSystem.js";
import { queryOne as dbQueryOne } from "../database/database.js";

export const name = Events.InteractionCreate;

export async function execute(interaction) {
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

  if (interaction.isButton()) {
    await tratarBotao(interaction);
    return;
  }

  if (interaction.isStringSelectMenu()) {
    await tratarMenu(interaction);
    return;
  }
}

async function tratarBotao(interaction) {
  const customId = interaction.customId;
  const partes = customId.split(":");
  const acao = partes[0] + ":" + partes[1];
  const userId = partes[2];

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
        resultado = await alimentarPet(userId);
        break;

      case "pet:beber":
        resultado = await darAguaPet(userId);
        break;

      case "pet:brincar":
        resultado = await brincarComPet(userId);
        break;

      case "pet:dormir":
        resultado = await dormirPet(userId);
        break;

      case "pet:curar":
        resultado = await curarPet(userId);
        break;

      case "pet:limpar":
        resultado = await limparPet(userId);
        break;

      case "pet:inventario": {
        const pet = await obterPetAtualizado(userId);
        if (!pet) {
          await interaction.editReply({ embeds: [embedErro("Erro ao carregar pet.")], components: [] });
          return;
        }
        novoPainel = montarPainelInventario(pet, interaction.user);
        break;
      }

      case "pet:cartas": {
        const pet = await obterPetAtualizado(userId);
        if (!pet) {
          await interaction.editReply({ embeds: [embedErro("Erro ao carregar pet.")], components: [] });
          return;
        }
        novoPainel = await montarPainelCartas(userId, pet, interaction.user);
        break;
      }

      case "pet:voltar": {
        const pet = await obterPetAtualizado(userId);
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

    if (resultado !== null) {
      const embedResultado = embedResultadoAcao(resultado, interaction.user);

      await interaction.followUp({
        embeds: [embedResultado],
        ephemeral: true,
      }).catch(() => {});

      if (resultado.sucesso) {
        const petFinal = resultado.pet || await obterPetAtualizado(userId);
        if (petFinal) {
          novoPainel = await montarPainelPrincipal(petFinal, interaction.user);
        }
      }
    }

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

async function tratarMenu(interaction) {
  const customId = interaction.customId;
  const partes = customId.split(":");
  const acao = partes[0] + ":" + partes[1];
  const userId = partes[2];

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
          const pet = await obterPetAtualizado(userId);
          if (pet) {
            const painel = montarPainelInventario(pet, interaction.user);
            await interaction.editReply(painel);
          }
        }
        break;
      }

      case "pet:toggle_carta": {
        const cartaDbId = parseInt(interaction.values[0]);

        const cartaRow = await dbQueryOne(
          "SELECT * FROM cartas_jogador WHERE id = $1 AND user_id = $2",
          [cartaDbId, userId]
        );

        if (!cartaRow) {
          await interaction.followUp({ embeds: [embedErro("Carta não encontrada!")], ephemeral: true });
          return;
        }

        const novoEstado = !cartaRow.equipada;
        const resultado = await equiparCarta(userId, cartaDbId, novoEstado);

        if (resultado.erro) {
          await interaction.followUp({ embeds: [embedErro(resultado.erro)], ephemeral: true }).catch(() => {});
        } else {
          const carta = CARTAS_DATA[cartaRow.carta_id];
          const acaoStr = novoEstado ? "equipada" : "desequipada";
          await interaction.followUp({
            embeds: [
              {
                color: novoEstado ? 0x7B1FA2 : 0x607D8B,
                description: `${carta?.emoji || "🃏"} **${carta?.nome || "Carta"}** foi ${acaoStr}!`,
              }
            ],
            ephemeral: true,
          }).catch(() => {});
        }

        const pet = await obterPetAtualizado(userId);
        if (pet) {
          const painel = await montarPainelCartas(userId, pet, interaction.user);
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
