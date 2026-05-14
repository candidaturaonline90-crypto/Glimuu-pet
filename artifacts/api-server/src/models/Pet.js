/**
 * Modelo de Pet — operações CRUD e lógica de dados (PostgreSQL)
 */

import { query, queryOne, run } from "../database/database.js";

export async function criarPet(userId, guildId, nome = "Pou") {
  const agora = Date.now();

  await run(`
    INSERT INTO pets (user_id, guild_id, nome, ultima_interacao, criado_em)
    VALUES ($1, $2, $3, $4, $5)
    ON CONFLICT (user_id) DO NOTHING
  `, [userId, guildId, nome, agora, agora]);

  await run(
    "INSERT INTO cooldowns (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING",
    [userId]
  );

  return buscarPet(userId);
}

export async function buscarPet(userId) {
  return queryOne("SELECT * FROM pets WHERE user_id = $1", [userId]);
}

export async function atualizarPet(userId, dados) {
  const campos = Object.keys(dados);
  if (campos.length === 0) return;

  const setClause = campos.map((c, i) => `"${c}" = $${i + 1}`).join(", ");
  const valores = [...campos.map(c => dados[c]), userId];

  await run(
    `UPDATE pets SET ${setClause} WHERE user_id = $${campos.length + 1}`,
    valores
  );
}

export function clampStats(dados) {
  const stats = ["fome", "sede", "felicidade", "sanidade", "saude", "energia", "higiene"];
  const resultado = { ...dados };
  for (const stat of stats) {
    if (resultado[stat] !== undefined) {
      resultado[stat] = Math.max(0, Math.min(100, resultado[stat]));
    }
  }
  return resultado;
}

export async function adicionarXP(userId, xpGanho) {
  const pet = await buscarPet(userId);
  if (!pet || pet.saude === 0) return { levelUp: false };

  const xpNovo = pet.xp + xpGanho;
  const nivelAnterior = pet.nivel;
  const nivelNovo = calcularNivel(xpNovo);
  const levelUp = nivelNovo > nivelAnterior;

  await atualizarPet(userId, {
    xp: xpNovo,
    nivel: nivelNovo,
    ultima_interacao: Date.now()
  });

  return { levelUp, nivelAnterior, nivelNovo, xpGanho };
}

export function calcularNivel(xp) {
  return Math.min(100, Math.floor(Math.sqrt(xp / 50)) + 1);
}

export function xpParaProximoNivel(nivel) {
  return Math.pow(nivel, 2) * 50;
}

export async function adicionarMoedas(userId, quantidade) {
  await run("UPDATE pets SET moedas = moedas + $1 WHERE user_id = $2", [quantidade, userId]);
}

export async function removerMoedas(userId, quantidade) {
  const pet = await buscarPet(userId);
  if (!pet || pet.moedas < quantidade) return false;
  await run("UPDATE pets SET moedas = moedas - $1 WHERE user_id = $2", [quantidade, userId]);
  return true;
}

export async function adicionarGemas(userId, quantidade) {
  await run("UPDATE pets SET gemas = gemas + $1 WHERE user_id = $2", [quantidade, userId]);
}

export function getInventario(pet) {
  try {
    return JSON.parse(pet.inventario || "{}");
  } catch {
    return {};
  }
}

export async function adicionarItem(userId, itemId, quantidade = 1) {
  const pet = await buscarPet(userId);
  if (!pet) return;
  const inv = getInventario(pet);
  inv[itemId] = (inv[itemId] || 0) + quantidade;
  await atualizarPet(userId, { inventario: JSON.stringify(inv) });
}

export async function removerItem(userId, itemId, quantidade = 1) {
  const pet = await buscarPet(userId);
  if (!pet) return false;
  const inv = getInventario(pet);
  if (!inv[itemId] || inv[itemId] < quantidade) return false;
  inv[itemId] -= quantidade;
  if (inv[itemId] <= 0) delete inv[itemId];
  await atualizarPet(userId, { inventario: JSON.stringify(inv) });
  return true;
}

export async function getCartasEquipadas(userId) {
  return query(
    "SELECT * FROM cartas_jogador WHERE user_id = $1 AND equipada = 1",
    [userId]
  );
}

export async function getTodasCartas(userId) {
  return query(
    "SELECT * FROM cartas_jogador WHERE user_id = $1 ORDER BY equipada DESC, obtida_em DESC",
    [userId]
  );
}

export async function adicionarCarta(userId, cartaId) {
  await run(
    "INSERT INTO cartas_jogador (user_id, carta_id, obtida_em) VALUES ($1, $2, $3)",
    [userId, cartaId, Date.now()]
  );
}

export async function equiparCarta(userId, cartaDbId, equipar) {
  if (equipar) {
    const row = await queryOne(
      "SELECT COUNT(*) as total FROM cartas_jogador WHERE user_id = $1 AND equipada = 1",
      [userId]
    );
    if (parseInt(row?.total || 0) >= 3) {
      return { erro: "Máximo de 3 cartas equipadas atingido!" };
    }
  }

  await run(
    "UPDATE cartas_jogador SET equipada = $1 WHERE id = $2 AND user_id = $3",
    [equipar ? 1 : 0, cartaDbId, userId]
  );

  return { sucesso: true };
}

export async function getRanking(limite = 10) {
  return query(`
    SELECT user_id, nome, nivel, xp, evolucao, caminho_evolucao, personalidade
    FROM pets
    WHERE saude > 0
    ORDER BY nivel DESC, xp DESC
    LIMIT $1
  `, [limite]);
}

export function calcularStatus(pet) {
  if (pet.saude <= 0) return "morto";
  if (pet.dormindo) return "dormindo";
  if (pet.sanidade < 15) return "corrupto";
  if (pet.saude < 30) return "doente";
  if (pet.fome < 20) return "com_fome";
  if (pet.sede < 20) return "com_sede";
  if (pet.felicidade < 20) return "triste";
  if (pet.felicidade > 90) return "animado";
  if (pet.felicidade > 75) return "feliz";
  return "normal";
}

export default {
  criarPet, buscarPet, atualizarPet, clampStats,
  adicionarXP, calcularNivel, xpParaProximoNivel,
  adicionarMoedas, removerMoedas, adicionarGemas,
  getInventario, adicionarItem, removerItem,
  getCartasEquipadas, getTodasCartas, adicionarCarta, equiparCarta,
  getRanking, calcularStatus
};
