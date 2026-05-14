/**
 * Sistema de Cooldown
 * Previne spam e garante que ações têm tempo de espera entre usos
 */

import { getDb } from "../database/database.js";
import { formatarTempoCooldown } from "../utils/helpers.js";

// Duração dos cooldowns em milissegundos
export const COOLDOWNS = {
  alimentar: 5 * 60 * 1000,    // 5 minutos
  beber: 3 * 60 * 1000,        // 3 minutos
  brincar: 10 * 60 * 1000,     // 10 minutos
  dormir: 60 * 60 * 1000,      // 1 hora
  curar: 15 * 60 * 1000,       // 15 minutos
  limpar: 7 * 60 * 1000,       // 7 minutos
  diario: 22 * 60 * 60 * 1000, // 22 horas (recompensa diária)
};

// Nomes em português das ações
export const NOMES_ACOES = {
  alimentar: "Alimentar",
  beber: "Dar Água",
  brincar: "Brincar",
  dormir: "Dormir",
  curar: "Curar",
  limpar: "Limpar",
  diario: "Recompensa Diária",
};

/**
 * Verifica se uma ação está em cooldown
 * @param {string} userId
 * @param {string} acao - nome da ação
 * @returns {{ emCooldown: boolean, tempoRestante?: number }}
 */
export function verificarCooldown(userId, acao) {
  const db = getDb();

  // Garante que o registro de cooldown existe
  db.prepare("INSERT OR IGNORE INTO cooldowns (user_id) VALUES (?)").run(userId);

  const row = db.prepare(`SELECT ${acao} FROM cooldowns WHERE user_id = ?`).get(userId);
  if (!row) return { emCooldown: false };

  const ultimoUso = row[acao] || 0;
  const duracao = COOLDOWNS[acao] || 0;
  const agora = Date.now();
  const tempoPassado = agora - ultimoUso;

  if (tempoPassado < duracao) {
    return {
      emCooldown: true,
      tempoRestante: duracao - tempoPassado,
    };
  }

  return { emCooldown: false };
}

/**
 * Define o timestamp do último uso de uma ação
 * @param {string} userId
 * @param {string} acao
 */
export function definirCooldown(userId, acao) {
  const db = getDb();
  db.prepare("INSERT OR IGNORE INTO cooldowns (user_id) VALUES (?)").run(userId);
  db.prepare(`UPDATE cooldowns SET ${acao} = ? WHERE user_id = ?`).run(Date.now(), userId);
}

/**
 * Reseta o cooldown de uma ação específica (uso administrativo)
 */
export function resetarCooldown(userId, acao) {
  const db = getDb();
  db.prepare(`UPDATE cooldowns SET ${acao} = 0 WHERE user_id = ?`).run(userId);
}

/**
 * Gera mensagem de cooldown amigável em PT-BR
 */
export function mensagemCooldown(acao, tempoRestante) {
  const nomeAcao = NOMES_ACOES[acao] || acao;
  const tempo = formatarTempoCooldown(tempoRestante);
  return `⏱️ **${nomeAcao}** está em cooldown! Aguarde **${tempo}**.`;
}

/**
 * Verifica todos os cooldowns de um usuário para desabilitar botões
 * Retorna objeto com quais ações estão em cooldown
 */
export function verificarTodosCooldowns(userId) {
  const resultado = {};
  for (const acao of Object.keys(COOLDOWNS)) {
    const { emCooldown, tempoRestante } = verificarCooldown(userId, acao);
    resultado[acao] = { emCooldown, tempoRestante: tempoRestante || 0 };
  }
  return resultado;
}

export default {
  COOLDOWNS, NOMES_ACOES,
  verificarCooldown, definirCooldown, resetarCooldown,
  mensagemCooldown, verificarTodosCooldowns
};
