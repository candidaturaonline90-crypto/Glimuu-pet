/**
 * Utilitário de barras de progresso no estilo RPG
 * Cria representações visuais dos atributos do pet usando emojis
 */

// Emojis para diferentes níveis de stat
const BLOCOS_CHEIOS = ["🟥", "🟧", "🟨", "🟩", "🟩"];  // vermelho → verde
const BLOCO_VAZIO = "⬛";
const BARRA_TAMANHO = 8; // número de blocos na barra

/**
 * Gera uma barra de progresso colorida baseada no valor
 * @param {number} valor - valor atual (0-100)
 * @param {number} maximo - valor máximo (padrão 100)
 * @param {number} tamanho - tamanho da barra em blocos
 * @returns {string} barra formatada
 */
export function barraProgresso(valor, maximo = 100, tamanho = BARRA_TAMANHO) {
  const porcentagem = Math.max(0, Math.min(1, valor / maximo));
  const blocosCheios = Math.round(porcentagem * tamanho);
  const blocosVazios = tamanho - blocosCheios;

  // Escolhe cor baseado na porcentagem
  let emoji;
  if (porcentagem <= 0.2) emoji = "🟥";
  else if (porcentagem <= 0.4) emoji = "🟧";
  else if (porcentagem <= 0.6) emoji = "🟨";
  else emoji = "🟩";

  const cheios = emoji.repeat(blocosCheios);
  const vazios = BLOCO_VAZIO.repeat(blocosVazios);
  const pct = Math.round(porcentagem * 100);

  return `${cheios}${vazios} \`${pct}%\``;
}

/**
 * Gera barra de XP estilizada
 */
export function barraXP(xpAtual, xpNecessario) {
  const porcentagem = Math.min(1, xpAtual / xpNecessario);
  const tamanho = 10;
  const cheios = Math.round(porcentagem * tamanho);
  const vazios = tamanho - cheios;

  const barra = "🔵".repeat(cheios) + "⚫".repeat(vazios);
  return `${barra} \`${xpAtual}/${xpNecessario} XP\``;
}

/**
 * Gera representação visual do status do pet
 */
export function emojiStatus(status) {
  const statusEmojis = {
    normal: "😊",
    feliz: "😄",
    animado: "🤩",
    com_fome: "😋",
    com_sede: "😰",
    dormindo: "😴",
    doente: "🤒",
    corrupto: "😈",
    triste: "😢",
    morto: "💀",
  };
  return statusEmojis[status] || "😊";
}

/**
 * Gera o nome em PT-BR do status
 */
export function nomeStatus(status) {
  const nomes = {
    normal: "Normal",
    feliz: "Feliz",
    animado: "Animado!",
    com_fome: "Com Fome",
    com_sede: "Com Sede",
    dormindo: "Dormindo",
    doente: "Doente",
    corrupto: "Corrompido",
    triste: "Triste",
    morto: "Morto",
  };
  return nomes[status] || "Normal";
}

/**
 * Obtém a cor do embed baseada no status/evolução
 */
export function corEvolucao(caminhoEvolucao, status) {
  // Status críticos têm prioridade na cor
  if (status === "morto") return 0x000000;
  if (status === "corrupto") return 0x8B00FF;
  if (status === "doente") return 0xFF4500;

  const cores = {
    normal: 0x7BC8A4,    // Verde suave
    sombrio: 0x2C2F33,   // Cinza escuro
    mistico: 0x9B59B6,   // Roxo místico
    corrompido: 0x8B0000, // Vermelho escuro
  };
  return cores[caminhoEvolucao] || 0x7BC8A4;
}

/**
 * Cria o bloco completo de stats formatado para embed
 */
export function blocoDeSats(pet) {
  return [
    `🍖 **Fome:**      ${barraProgresso(pet.fome)}`,
    `💧 **Sede:**      ${barraProgresso(pet.sede)}`,
    `😊 **Felicidade:**${barraProgresso(pet.felicidade)}`,
    `🧠 **Sanidade:**  ${barraProgresso(pet.sanidade)}`,
    `❤️ **Saúde:**     ${barraProgresso(pet.saude)}`,
    `⚡ **Energia:**   ${barraProgresso(pet.energia)}`,
    `🧼 **Higiene:**   ${barraProgresso(pet.higiene)}`,
  ].join("\n");
}

/**
 * Emoji de raridade
 */
export function emojiRaridade(raridade) {
  const emojis = {
    "Comum": "⬜",
    "Rara": "🔵",
    "Épica": "🟣",
    "Lendária": "🟡",
    "Mítica": "🌟",
  };
  return emojis[raridade] || "⬜";
}

export default {
  barraProgresso, barraXP, emojiStatus, nomeStatus,
  corEvolucao, blocoDeSats, emojiRaridade
};
