/**
 * Evento: Bot Pronto
 * Executado quando o bot se conecta ao Discord com sucesso
 */

import { Events, ActivityType } from "discord.js";
import { verificarSprites } from "../utils/spriteManager.js";

// Atividades que o bot alterna (status)
const ATIVIDADES = [
  { name: "com seu Pou 🐾", type: ActivityType.Playing },
  { name: "pets evoluindo ✨", type: ActivityType.Watching },
  { name: "/pet para começar!", type: ActivityType.Playing },
  { name: "cartas raras 🃏", type: ActivityType.Collecting },
  { name: "pets dormindo 😴", type: ActivityType.Watching },
];

let atividadeAtual = 0;

export const name = Events.ClientReady;
export const once = true;

export async function execute(client) {
  console.log(`\n✅ [Bot] Logado como ${client.user.tag}`);
  console.log(`📊 [Bot] Servindo ${client.guilds.cache.size} servidor(es)`);

  // Verifica sprites
  const { completo, faltando } = verificarSprites();
  if (!completo) {
    console.log(`⚠️  [Sprites] ${faltando.length} sprites faltando. Execute: pnpm run sprites`);
  } else {
    console.log("✅ [Sprites] Todos os sprites encontrados!");
  }

  // Define atividade inicial
  atualizarAtividade(client);

  // Alterna atividade a cada 5 minutos
  setInterval(() => atualizarAtividade(client), 5 * 60 * 1000);

  console.log("🐾 [Bot] PetBot está online e pronto para jogar!\n");
}

function atualizarAtividade(client) {
  const atividade = ATIVIDADES[atividadeAtual % ATIVIDADES.length];
  client.user.setPresence({
    activities: [atividade],
    status: "online",
  });
  atividadeAtual++;
}

export default { name, once, execute };
