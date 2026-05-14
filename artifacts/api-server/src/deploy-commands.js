/**
 * Script para registrar os Slash Commands no Discord
 * Execute com: node src/deploy-commands.js
 */

import "dotenv/config";
import { REST, Routes } from "discord.js";
import { readdir } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const TOKEN = process.env.DISCORD_TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;
const GUILD_ID = process.env.GUILD_ID; // opcional: para deploy em servidor específico

if (!TOKEN || !CLIENT_ID) {
  console.error("❌ DISCORD_TOKEN e CLIENT_ID são obrigatórios no .env");
  process.exit(1);
}

async function carregarComandos() {
  const comandos = [];
  const pastaComandos = path.join(__dirname, "commands");

  const arquivos = (await readdir(pastaComandos)).filter(f => f.endsWith(".js"));

  for (const arquivo of arquivos) {
    const url = pathToFileURL(path.join(pastaComandos, arquivo)).href;
    const modulo = await import(url);
    if (modulo.data?.toJSON) {
      comandos.push(modulo.data.toJSON());
      console.log(`✅ Carregado: /${modulo.data.name}`);
    }
  }

  return comandos;
}

async function deployComandos() {
  console.log("\n🚀 Iniciando deploy dos Slash Commands...\n");

  const rest = new REST({ version: "10" }).setToken(TOKEN);
  const comandos = await carregarComandos();

  try {
    if (GUILD_ID) {
      // Deploy para servidor específico (mais rápido, para testes)
      await rest.put(
        Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID),
        { body: comandos }
      );
      console.log(`\n✅ ${comandos.length} comando(s) registrado(s) no servidor ${GUILD_ID}`);
    } else {
      // Deploy global (pode levar até 1 hora para aparecer)
      await rest.put(
        Routes.applicationCommands(CLIENT_ID),
        { body: comandos }
      );
      console.log(`\n✅ ${comandos.length} comando(s) registrado(s) globalmente!`);
      console.log("⏰ Comandos globais podem levar até 1 hora para aparecer.");
    }
  } catch (err) {
    console.error("❌ Erro ao fazer deploy dos comandos:", err);
    process.exit(1);
  }
}

deployComandos();
