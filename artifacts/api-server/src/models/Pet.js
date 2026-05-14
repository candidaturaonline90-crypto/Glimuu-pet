/**
 * Modelo de Pet - operações CRUD e lógica de dados
 */

import { getDb } from "../database/database.js";

/**
 * Cria um novo pet para o usuário
 */
export function criarPet(userId, guildId, nome = "Pou") {
  const db = getDb();
  const agora = Date.now();

  const stmt = db.prepare(`
    INSERT INTO pets (user_id, guild_id, nome, ultima_interacao, criado_em)
    VALUES (?, ?, ?, ?, ?)
  `);

  stmt.run(userId, guildId, nome, agora, agora);

  // Inicializa cooldowns zerados
  db.prepare(`
    INSERT OR IGNORE INTO cooldowns (user_id) VALUES (?)
  `).run(userId);

  return buscarPet(userId);
}

/**
 * Busca um pet pelo ID do usuário
 */
export function buscarPet(userId) {
  const db = getDb();
  return db.prepare("SELECT * FROM pets WHERE user_id = ?").get(userId);
}

/**
 * Atualiza os atributos de um pet
 */
export function atualizarPet(userId, dados) {
  const db = getDb();
  const campos = Object.keys(dados);
  if (campos.length === 0) return;

  const setClause = campos.map(c => `${c} = ?`).join(", ");
  const valores = [...campos.map(c => dados[c]), userId];

  db.prepare(`UPDATE pets SET ${setClause} WHERE user_id = ?`).run(...valores);
}

/**
 * Aplica clamping nas stats (garante valores 0-100)
 */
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

/**
 * Adiciona XP ao pet e verifica level up
 * Retorna { levelUp: bool, nivelAnterior, nivelNovo }
 */
export function adicionarXP(userId, xpGanho) {
  const pet = buscarPet(userId);
  if (!pet || pet.saude === 0) return { levelUp: false };

  const xpNovo = pet.xp + xpGanho;
  const nivelAnterior = pet.nivel;
  const nivelNovo = calcularNivel(xpNovo);
  const levelUp = nivelNovo > nivelAnterior;

  atualizarPet(userId, {
    xp: xpNovo,
    nivel: nivelNovo,
    ultima_interacao: Date.now()
  });

  return { levelUp, nivelAnterior, nivelNovo, xpGanho };
}

/**
 * Calcula o nível baseado no XP total
 * Fórmula: nível = floor(sqrt(xp / 50)) + 1
 */
export function calcularNivel(xp) {
  return Math.min(100, Math.floor(Math.sqrt(xp / 50)) + 1);
}

/**
 * Calcula XP necessário para o próximo nível
 */
export function xpParaProximoNivel(nivel) {
  return Math.pow(nivel, 2) * 50;
}

/**
 * Adiciona moedas ao pet
 */
export function adicionarMoedas(userId, quantidade) {
  const db = getDb();
  db.prepare("UPDATE pets SET moedas = moedas + ? WHERE user_id = ?").run(quantidade, userId);
}

/**
 * Remove moedas do pet (retorna false se insuficiente)
 */
export function removerMoedas(userId, quantidade) {
  const pet = buscarPet(userId);
  if (!pet || pet.moedas < quantidade) return false;
  const db = getDb();
  db.prepare("UPDATE pets SET moedas = moedas - ? WHERE user_id = ?").run(quantidade, userId);
  return true;
}

/**
 * Adiciona gemas ao pet
 */
export function adicionarGemas(userId, quantidade) {
  const db = getDb();
  db.prepare("UPDATE pets SET gemas = gemas + ? WHERE user_id = ?").run(quantidade, userId);
}

/**
 * Gerencia o inventário do pet
 */
export function getInventario(pet) {
  try {
    return JSON.parse(pet.inventario || "{}");
  } catch {
    return {};
  }
}

export function adicionarItem(userId, itemId, quantidade = 1) {
  const pet = buscarPet(userId);
  if (!pet) return;

  const inv = getInventario(pet);
  inv[itemId] = (inv[itemId] || 0) + quantidade;

  atualizarPet(userId, { inventario: JSON.stringify(inv) });
}

export function removerItem(userId, itemId, quantidade = 1) {
  const pet = buscarPet(userId);
  if (!pet) return false;

  const inv = getInventario(pet);
  if (!inv[itemId] || inv[itemId] < quantidade) return false;

  inv[itemId] -= quantidade;
  if (inv[itemId] <= 0) delete inv[itemId];

  atualizarPet(userId, { inventario: JSON.stringify(inv) });
  return true;
}

/**
 * Busca cartas equipadas de um jogador
 */
export function getCartasEquipadas(userId) {
  const db = getDb();
  return db.prepare("SELECT * FROM cartas_jogador WHERE user_id = ? AND equipada = 1").all(userId);
}

/**
 * Busca todas as cartas de um jogador
 */
export function getTodasCartas(userId) {
  const db = getDb();
  return db.prepare("SELECT * FROM cartas_jogador WHERE user_id = ? ORDER BY equipada DESC, obtida_em DESC").all(userId);
}

/**
 * Adiciona uma carta ao jogador
 */
export function adicionarCarta(userId, cartaId) {
  const db = getDb();
  db.prepare(`
    INSERT INTO cartas_jogador (user_id, carta_id, obtida_em)
    VALUES (?, ?, ?)
  `).run(userId, cartaId, Date.now());
}

/**
 * Equipa/desequipa uma carta
 */
export function equiparCarta(userId, cartaDbId, equipar) {
  const db = getDb();

  // Limita a 3 cartas equipadas ao mesmo tempo
  if (equipar) {
    const equipadas = db.prepare(
      "SELECT COUNT(*) as total FROM cartas_jogador WHERE user_id = ? AND equipada = 1"
    ).get(userId);

    if (equipadas.total >= 3) return { erro: "Máximo de 3 cartas equipadas atingido!" };
  }

  db.prepare(
    "UPDATE cartas_jogador SET equipada = ? WHERE id = ? AND user_id = ?"
  ).run(equipar ? 1 : 0, cartaDbId, userId);

  return { sucesso: true };
}

/**
 * Busca ranking de pets por nível e XP
 */
export function getRanking(limite = 10) {
  const db = getDb();
  return db.prepare(`
    SELECT user_id, nome, nivel, xp, evolucao, caminho_evolucao, personalidade
    FROM pets
    WHERE saude > 0
    ORDER BY nivel DESC, xp DESC
    LIMIT ?
  `).all(limite);
}

/**
 * Determina o status atual do pet baseado nas stats
 */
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
