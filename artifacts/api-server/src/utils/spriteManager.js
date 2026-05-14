/**
 * Gerenciador de Sprites
 * Resolve caminhos de sprites baseados no estado do pet
 */

import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SPRITES_DIR = path.resolve(__dirname, "../../assets/sprites");

/**
 * Mapa de status para arquivo de sprite de emoção
 */
const STATUS_PARA_SPRITE = {
  normal: "happy",
  feliz: "happy",
  animado: "excited",
  com_fome: "hungry",
  com_sede: "thirsty",
  dormindo: "sleepy",
  doente: "sick",
  corrupto: "corrupted",
  triste: "sad",
  morto: "dead",
};

/**
 * Obtém o caminho do sprite baseado no estado atual do pet
 * @param {Object} pet - dados do pet
 * @param {string} status - status calculado do pet
 * @returns {string} caminho absoluto do sprite
 */
export function obterSpritePath(pet, status) {
  const evolucao = pet.evolucao || "ovo";
  const caminhoEvo = pet.caminho_evolucao || "normal";

  // Pets no estágio de ovo mostram sprite de ovo
  if (evolucao === "ovo") {
    const eggSprite = _resolverSprite("egg", "normal");
    return eggSprite;
  }

  // Status especiais prioritários
  if (status === "morto") {
    return _resolverSprite("emotions", "dead");
  }
  if (status === "dormindo") {
    return _resolverSprite("emotions", "sleepy");
  }

  // Para evoluções com caminho específico (adulto+), usa sprite de evolução
  if (["adulto", "anciao"].includes(evolucao)) {
    const evoSprite = _resolverSprite("evolutions", caminhoEvo);
    if (evoSprite) return evoSprite;
  }

  // Usa sprite de emoção baseado no status
  const nomeSprite = STATUS_PARA_SPRITE[status] || "happy";
  return _resolverSprite("emotions", nomeSprite);
}

/**
 * Resolve o caminho do sprite com fallback
 */
function _resolverSprite(categoria, nome) {
  const caminhos = [
    path.join(SPRITES_DIR, categoria, `${nome}.png`),
    path.join(SPRITES_DIR, "emotions", "happy.png"), // fallback
  ];

  for (const caminho of caminhos) {
    if (fs.existsSync(caminho)) return caminho;
  }

  return null;
}

/**
 * Obtém o nome do arquivo de sprite para exibição (Discord attachment)
 */
export function obterNomeSprite(pet, status) {
  const spritePath = obterSpritePath(pet, status);
  if (!spritePath) return null;
  return path.basename(spritePath);
}

/**
 * Verifica se todos os sprites necessários existem
 */
export function verificarSprites() {
  const necessarios = {
    egg: ["normal", "cracked", "glowing"],
    emotions: ["happy", "sad", "angry", "sleepy", "sick", "hungry", "thirsty", "corrupted", "excited", "dead"],
    evolutions: ["normal", "sombrio", "mistico", "corrompido"],
  };

  const faltando = [];
  for (const [cat, sprites] of Object.entries(necessarios)) {
    for (const sprite of sprites) {
      const caminho = path.join(SPRITES_DIR, cat, `${sprite}.png`);
      if (!fs.existsSync(caminho)) {
        faltando.push(`${cat}/${sprite}.png`);
      }
    }
  }

  return { completo: faltando.length === 0, faltando };
}

export default { obterSpritePath, obterNomeSprite, verificarSprites };
