/**
 * Sistema de Decaimento de Stats
 * Calcula a degradação das stats baseada no tempo decorrido
 * Executa APENAS quando o usuário interage com o bot (lazy evaluation)
 */

import { getDb } from "../database/database.js";
import { buscarPet, atualizarPet, clampStats } from "../models/Pet.js";
import { CARTAS_DATA } from "./cardSystem.js";

// Taxa de decaimento por HORA para cada stat
const TAXAS_DECAIMENTO = {
  fome: 6,        // -6% por hora
  sede: 9,        // -9% por hora (sede cai mais rápido)
  felicidade: 4,  // -4% por hora
  higiene: 3,     // -3% por hora
  energia: 2,     // -2% por hora (acordado)
};

const DECAIMENTO_SANIDADE_BASE = 1.5;
const RECUPERACAO_ENERGIA_SONO = 25;
const FOME_DORMINDO = 2;
const SEDE_DORMINDO = 4;

/**
 * Aplica o decaimento de stats baseado no tempo decorrido
 * @param {string} userId
 * @returns {Object|null} pet com stats atualizadas
 */
export function aplicarDecaimento(userId) {
  const pet = buscarPet(userId);
  if (!pet) return null;

  if (pet.saude <= 0) return pet;

  const agora = Date.now();
  const ultimaInteracao = pet.ultima_interacao || agora;
  const horasPassadas = (agora - ultimaInteracao) / (1000 * 60 * 60);

  if (horasPassadas < 0.01) return pet;

  const horasEfetivas = Math.min(horasPassadas, 48);

  let { fome, sede, felicidade, sanidade, saude, energia, higiene, dormindo } = pet;

  if (dormindo) {
    const horasDormindo = Math.min(horasEfetivas, 8);
    energia = Math.min(100, energia + (RECUPERACAO_ENERGIA_SONO * horasDormindo));
    fome = Math.max(0, fome - (FOME_DORMINDO * horasEfetivas));
    sede = Math.max(0, sede - (SEDE_DORMINDO * horasEfetivas));
    felicidade = Math.max(0, felicidade - (1 * horasEfetivas));

    // Acorda automaticamente após 8 horas de sono
    const horasDormiuAtual = (agora - (pet.hora_dormir || agora)) / (1000 * 60 * 60);
    if (horasDormiuAtual >= 8) dormindo = 0;
  } else {
    fome = Math.max(0, fome - (TAXAS_DECAIMENTO.fome * horasEfetivas));
    sede = Math.max(0, sede - (TAXAS_DECAIMENTO.sede * horasEfetivas));
    felicidade = Math.max(0, felicidade - (TAXAS_DECAIMENTO.felicidade * horasEfetivas));
    higiene = Math.max(0, higiene - (TAXAS_DECAIMENTO.higiene * horasEfetivas));
    energia = Math.max(0, energia - (TAXAS_DECAIMENTO.energia * horasEfetivas));
  }

  const statsCriticas = (fome < 20 ? 1 : 0) + (sede < 20 ? 1 : 0) + (felicidade < 20 ? 1 : 0);
  const decaimentoSanidade = DECAIMENTO_SANIDADE_BASE + (statsCriticas * 2);
  sanidade = Math.max(0, sanidade - (decaimentoSanidade * horasEfetivas));

  if (fome === 0 || sede === 0) {
    saude = Math.max(0, saude - (5 * horasEfetivas));
  }

  // Aplica efeitos passivos das cartas (síncrono via DB)
  const efeitosCartas = getEfeitosPassivosDb(userId);
  for (const [stat, valorHora] of Object.entries(efeitosCartas)) {
    const stats = { fome, sede, felicidade, sanidade, saude, energia, higiene };
    if (stats[stat] !== undefined) {
      const delta = valorHora * horasEfetivas;
      if (stat === "fome") fome = Math.max(0, Math.min(100, fome + delta));
      else if (stat === "sede") sede = Math.max(0, Math.min(100, sede + delta));
      else if (stat === "felicidade") felicidade = Math.max(0, Math.min(100, felicidade + delta));
      else if (stat === "sanidade") sanidade = Math.max(0, Math.min(100, sanidade + delta));
      else if (stat === "saude") saude = Math.max(0, Math.min(100, saude + delta));
      else if (stat === "energia") energia = Math.max(0, Math.min(100, energia + delta));
    }
  }

  const dadosAtualizados = clampStats({
    fome, sede, felicidade, sanidade, saude, energia, higiene,
    dormindo: dormindo ? 1 : 0,
    ultima_interacao: agora,
  });

  atualizarPet(userId, dadosAtualizados);
  return { ...pet, ...dadosAtualizados };
}

/**
 * Busca efeitos passivos das cartas equipadas via DB (síncrono)
 */
function getEfeitosPassivosDb(userId) {
  try {
    const db = getDb();
    const cartas = db.prepare(
      "SELECT carta_id FROM cartas_jogador WHERE user_id = ? AND equipada = 1"
    ).all(userId);

    const efeitos = {};
    for (const row of cartas) {
      const carta = CARTAS_DATA[row.carta_id];
      if (carta?.efeito_passivo) {
        for (const [stat, valor] of Object.entries(carta.efeito_passivo)) {
          efeitos[stat] = (efeitos[stat] || 0) + valor;
        }
      }
    }
    return efeitos;
  } catch {
    return {};
  }
}

/**
 * Verifica alertas críticos do pet
 */
export function getAlertas(pet) {
  const alertas = [];
  if (pet.saude <= 0) alertas.push("💀 Seu pet está morto!");
  else {
    if (pet.fome < 15) alertas.push("🍖 Seu pet está morrendo de fome!");
    if (pet.sede < 15) alertas.push("💧 Sede crítica!");
    if (pet.saude < 25) alertas.push("💊 Saúde crítica!");
    if (pet.sanidade < 15) alertas.push("😵 Sanidade crítica!");
  }
  return alertas;
}

export default { aplicarDecaimento, getAlertas };
