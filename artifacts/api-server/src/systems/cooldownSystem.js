/**
 * Sistema de Cooldown
 * Previne spam e garante que ações têm tempo de espera entre usos
 */

import { queryOne, run } from "../database/database.js";
import { formatarTempoCooldown } from "../utils/helpers.js";

export const COOLDOWNS = {
  alimentar: 5 * 60 * 1000,
  beber: 3 * 60 * 1000,
  brincar: 10 * 60 * 1000,
  dormir: 60 * 60 * 1000,
  curar: 15 * 60 * 1000,
  limpar: 7 * 60 * 1000,
  diario: 22 * 60 * 60 * 1000,
};

export const NOMES_ACOES = {
  alimentar: "Alimentar",
  beber: "Dar Água",
  brincar: "Brincar",
  dormir: "Dormir",
  curar: "Curar",
  limpar: "Limpar",
  diario: "Recompensa Diária",
};

export async function verificarCooldown(userId, acao) {
  await run(
    "INSERT INTO cooldowns (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING",
    [userId]
  );

  const row = await queryOne(`SELECT "${acao}" FROM cooldowns WHERE user_id = $1`, [userId]);
  if (!row) return { emCooldown: false };

  const ultimoUso = Number(row[acao]) || 0;
  const duracao = COOLDOWNS[acao] || 0;
  const agora = Date.now();
  const tempoPassado = agora - ultimoUso;

  if (tempoPassado < duracao) {
    return { emCooldown: true, tempoRestante: duracao - tempoPassado };
  }

  return { emCooldown: false };
}

export async function definirCooldown(userId, acao) {
  await run(
    "INSERT INTO cooldowns (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING",
    [userId]
  );
  await run(`UPDATE cooldowns SET "${acao}" = $1 WHERE user_id = $2`, [Date.now(), userId]);
}

export async function resetarCooldown(userId, acao) {
  await run(`UPDATE cooldowns SET "${acao}" = 0 WHERE user_id = $1`, [userId]);
}

export function mensagemCooldown(acao, tempoRestante) {
  const nomeAcao = NOMES_ACOES[acao] || acao;
  const tempo = formatarTempoCooldown(tempoRestante);
  return `⏱️ **${nomeAcao}** está em cooldown! Aguarde **${tempo}**.`;
}

export async function verificarTodosCooldowns(userId) {
  const resultado = {};
  for (const acao of Object.keys(COOLDOWNS)) {
    const { emCooldown, tempoRestante } = await verificarCooldown(userId, acao);
    resultado[acao] = { emCooldown, tempoRestante: tempoRestante || 0 };
  }
  return resultado;
}

export default {
  COOLDOWNS, NOMES_ACOES,
  verificarCooldown, definirCooldown, resetarCooldown,
  mensagemCooldown, verificarTodosCooldowns
};
