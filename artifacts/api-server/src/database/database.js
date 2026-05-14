/**
 * Módulo de banco de dados SQLite
 * Gerencia a conexão e inicialização das tabelas do bot
 */

import Database from "better-sqlite3";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Caminho para o banco de dados
const dbPath = process.env.DATABASE_PATH || path.resolve(__dirname, "../../data/petbot.db");

// Garantir que o diretório de dados existe
const dbDir = path.dirname(dbPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

// Inicializa conexão com SQLite
let db;

export function getDb() {
  if (!db) {
    db = new Database(dbPath);
    db.pragma("journal_mode = WAL");  // Melhor performance de escrita
    db.pragma("foreign_keys = ON");   // Habilita chaves estrangeiras
    initializeTables();
  }
  return db;
}

/**
 * Cria todas as tabelas necessárias se não existirem
 */
function initializeTables() {
  // Tabela principal de pets
  db.exec(`
    CREATE TABLE IF NOT EXISTS pets (
      user_id TEXT PRIMARY KEY,
      guild_id TEXT NOT NULL DEFAULT '',
      nome TEXT NOT NULL DEFAULT 'Pou',
      nivel INTEGER NOT NULL DEFAULT 1,
      xp INTEGER NOT NULL DEFAULT 0,
      fome REAL NOT NULL DEFAULT 80,
      sede REAL NOT NULL DEFAULT 80,
      felicidade REAL NOT NULL DEFAULT 80,
      sanidade REAL NOT NULL DEFAULT 80,
      saude REAL NOT NULL DEFAULT 100,
      energia REAL NOT NULL DEFAULT 100,
      higiene REAL NOT NULL DEFAULT 80,
      evolucao TEXT NOT NULL DEFAULT 'ovo',
      caminho_evolucao TEXT NOT NULL DEFAULT 'normal',
      personalidade TEXT NOT NULL DEFAULT 'neutro',
      moedas INTEGER NOT NULL DEFAULT 100,
      gemas INTEGER NOT NULL DEFAULT 5,
      inventario TEXT NOT NULL DEFAULT '{}',
      status TEXT NOT NULL DEFAULT 'normal',
      dormindo INTEGER NOT NULL DEFAULT 0,
      hora_dormir INTEGER DEFAULT NULL,
      ultimo_evento INTEGER DEFAULT 0,
      ultima_interacao INTEGER NOT NULL,
      criado_em INTEGER NOT NULL
    )
  `);

  // Tabela de cartas dos jogadores
  db.exec(`
    CREATE TABLE IF NOT EXISTS cartas_jogador (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL,
      carta_id TEXT NOT NULL,
      equipada INTEGER NOT NULL DEFAULT 0,
      obtida_em INTEGER NOT NULL,
      FOREIGN KEY (user_id) REFERENCES pets(user_id) ON DELETE CASCADE
    )
  `);

  // Tabela de cooldowns por ação
  db.exec(`
    CREATE TABLE IF NOT EXISTS cooldowns (
      user_id TEXT PRIMARY KEY,
      alimentar INTEGER NOT NULL DEFAULT 0,
      beber INTEGER NOT NULL DEFAULT 0,
      brincar INTEGER NOT NULL DEFAULT 0,
      dormir INTEGER NOT NULL DEFAULT 0,
      curar INTEGER NOT NULL DEFAULT 0,
      limpar INTEGER NOT NULL DEFAULT 0,
      diario INTEGER NOT NULL DEFAULT 0
    )
  `);

  // Tabela de histórico de eventos aleatórios
  db.exec(`
    CREATE TABLE IF NOT EXISTS eventos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL,
      tipo TEXT NOT NULL,
      descricao TEXT NOT NULL,
      ocorreu_em INTEGER NOT NULL
    )
  `);

  // Tabela de conquistas
  db.exec(`
    CREATE TABLE IF NOT EXISTS conquistas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL,
      conquista_id TEXT NOT NULL,
      desbloqueada_em INTEGER NOT NULL,
      UNIQUE(user_id, conquista_id)
    )
  `);

  console.log("[DB] Banco de dados inicializado com sucesso!");
}

export default { getDb };
