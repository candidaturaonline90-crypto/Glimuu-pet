/**
 * Módulo de banco de dados PostgreSQL
 * Gerencia a conexão e inicialização das tabelas do bot
 */

import pg from "pg";
const { Pool } = pg;

let pool = null;

export function getPool() {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL não configurada! Adicione a variável de ambiente.");
    }
    const isLocal = connectionString.includes("localhost") || connectionString.includes("127.0.0.1");
    pool = new Pool({
      connectionString,
      ssl: isLocal ? false : { rejectUnauthorized: false },
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
    });
    pool.on("error", (err) => {
      console.error("[DB] Erro inesperado no pool PostgreSQL:", err.message);
    });
  }
  return pool;
}

/** Executa query e retorna todos os resultados */
export async function query(sql, params = []) {
  const result = await getPool().query(sql, params);
  return result.rows;
}

/** Executa query e retorna o primeiro resultado ou null */
export async function queryOne(sql, params = []) {
  const result = await getPool().query(sql, params);
  return result.rows[0] ?? null;
}

/** Executa statement sem retornar linhas (INSERT/UPDATE/DELETE) */
export async function run(sql, params = []) {
  await getPool().query(sql, params);
}

/** Cria todas as tabelas necessárias */
export async function initDb() {
  const p = getPool();

  await p.query(`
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
      hora_dormir BIGINT DEFAULT NULL,
      ultimo_evento BIGINT DEFAULT 0,
      ultima_interacao BIGINT NOT NULL,
      criado_em BIGINT NOT NULL
    )
  `);

  await p.query(`
    CREATE TABLE IF NOT EXISTS cartas_jogador (
      id SERIAL PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES pets(user_id) ON DELETE CASCADE,
      carta_id TEXT NOT NULL,
      equipada INTEGER NOT NULL DEFAULT 0,
      obtida_em BIGINT NOT NULL
    )
  `);

  await p.query(`
    CREATE TABLE IF NOT EXISTS cooldowns (
      user_id TEXT PRIMARY KEY,
      alimentar BIGINT NOT NULL DEFAULT 0,
      beber BIGINT NOT NULL DEFAULT 0,
      brincar BIGINT NOT NULL DEFAULT 0,
      dormir BIGINT NOT NULL DEFAULT 0,
      curar BIGINT NOT NULL DEFAULT 0,
      limpar BIGINT NOT NULL DEFAULT 0,
      diario BIGINT NOT NULL DEFAULT 0
    )
  `);

  await p.query(`
    CREATE TABLE IF NOT EXISTS eventos (
      id SERIAL PRIMARY KEY,
      user_id TEXT NOT NULL,
      tipo TEXT NOT NULL,
      descricao TEXT NOT NULL,
      ocorreu_em BIGINT NOT NULL
    )
  `);

  await p.query(`
    CREATE TABLE IF NOT EXISTS conquistas (
      id SERIAL PRIMARY KEY,
      user_id TEXT NOT NULL,
      conquista_id TEXT NOT NULL,
      desbloqueada_em BIGINT NOT NULL,
      UNIQUE(user_id, conquista_id)
    )
  `);

  console.log("[DB] Banco de dados inicializado com sucesso!");
}

export default { getPool, query, queryOne, run, initDb };
