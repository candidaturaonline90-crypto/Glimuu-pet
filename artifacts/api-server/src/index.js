/**
 * PetBot — Bot de Pet Virtual para Discord
 * Ponto de entrada principal do bot
 */

import "dotenv/config";
import { Client, GatewayIntentBits, Collection } from "discord.js";
import { createServer } from "node:http";
import { readdir } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const TOKEN = process.env.DISCORD_TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;
const PORT = process.env.PORT || 8080;

// === SERVIDOR HTTP (Health Check) — iniciado ANTES do login Discord ===
let botReady = false;
const servidor = createServer((req, res) => {
  if (req.url === "/api/healthz" || req.url === "/healthz") {
    const status = {
      status: "ok",
      bot: botReady ? "online" : TOKEN ? "connecting" : "awaiting_credentials",
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    };
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(status));
  } else {
    res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("🐾 PetBot — Bot de Pet Virtual para Discord");
  }
});

servidor.listen(PORT, () => {
  console.log(`🌐 [Health] Servidor rodando na porta ${PORT}`);
});

servidor.on("error", (err) => {
  console.warn(`[Health] Aviso: ${err.message}`);
});

// === HANDLER DE ERROS ===
process.on("unhandledRejection", (err) => {
  console.error("[Erro] Promise rejeitada não tratada:", err);
});

process.on("uncaughtException", (err) => {
  console.error("[Erro] Exceção não capturada:", err);
});

// === SE NÃO HÁ TOKEN, MANTER PROCESSO VIVO AGUARDANDO ===
if (!TOKEN) {
  console.warn("⚠️  [PetBot] DISCORD_TOKEN não configurado.");
  console.warn("   Configure o segredo DISCORD_TOKEN e reinicie o bot.");
  console.log("   Servidor de health check rodando. Aguardando configuração...\n");
  // Processo permanece vivo via servidor HTTP
} else {
  // === CRIAÇÃO DO CLIENT DISCORD ===
  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.MessageContent,
    ],
  });

  client.commands = new Collection();

  async function carregarComandos() {
    const pastaComandos = path.join(__dirname, "commands");
    try {
      const arquivos = (await readdir(pastaComandos)).filter(f => f.endsWith(".js"));
      for (const arquivo of arquivos) {
        const url = pathToFileURL(path.join(pastaComandos, arquivo)).href;
        const modulo = await import(url);
        if (modulo.data && modulo.execute) {
          client.commands.set(modulo.data.name, modulo);
          console.log(`📋 [Comando] Carregado: /${modulo.data.name}`);
        }
      }
      console.log(`✅ [Comandos] ${client.commands.size} comando(s) carregado(s)!\n`);
    } catch (err) {
      console.error("[Comandos] Erro ao carregar:", err);
    }
  }

  async function carregarEventos() {
    const pastaEventos = path.join(__dirname, "events");
    try {
      const arquivos = (await readdir(pastaEventos)).filter(f => f.endsWith(".js"));
      for (const arquivo of arquivos) {
        const url = pathToFileURL(path.join(pastaEventos, arquivo)).href;
        const evento = await import(url);
        if (evento.once) {
          client.once(evento.name, (...args) => evento.execute(...args, client));
        } else {
          client.on(evento.name, (...args) => evento.execute(...args, client));
        }
        console.log(`⚡ [Evento] Carregado: ${evento.name}`);
      }
    } catch (err) {
      console.error("[Eventos] Erro ao carregar:", err);
    }
  }

  async function inicializarBancoDeDados() {
    try {
      const { getDb } = await import("./database/database.js");
      getDb();
      console.log("💾 [DB] Banco de dados inicializado!\n");
    } catch (err) {
      console.error("[DB] Erro ao inicializar banco de dados:", err);
      process.exit(1);
    }
  }

  async function gerarSpritesSeNecessario() {
    try {
      const { verificarSprites } = await import("./utils/spriteManager.js");
      const { completo } = verificarSprites();
      if (!completo) {
        console.log("🎨 [Sprites] Gerando sprites placeholder...");
        const { gerarTodosSprites } = await import("./scripts/generateSprites.js");
        await gerarTodosSprites();
        console.log("✅ [Sprites] Sprites gerados!\n");
      }
    } catch (err) {
      console.warn("[Sprites] Aviso: não foi possível gerar sprites:", err.message);
      console.warn("   Bot funcionará sem sprites visuais.\n");
    }
  }

  async function iniciar() {
    console.log("\n🐾 ================================");
    console.log("   PetBot — Bot de Pet Virtual");
    console.log("🐾 ================================\n");

    await inicializarBancoDeDados();
    await gerarSpritesSeNecessario();
    await carregarComandos();
    await carregarEventos();

    client.once("ready", () => { botReady = true; });

    console.log("🔌 [Discord] Conectando...");
    await client.login(TOKEN);
  }

  iniciar().catch((err) => {
    console.error("[Fatal] Erro ao iniciar o bot:", err.message);
    // Não encerra o processo — health server continua rodando
  });
}
