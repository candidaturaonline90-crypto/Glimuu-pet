/**
 * Funções utilitárias gerais do bot
 */

/**
 * Formata um número grande com separadores (ex: 1.234.567)
 */
export function formatarNumero(num) {
  return num.toLocaleString("pt-BR");
}

/**
 * Formata tempo restante de cooldown em texto legível
 */
export function formatarTempoCooldown(ms) {
  const segundos = Math.ceil(ms / 1000);

  if (segundos < 60) return `${segundos}s`;
  if (segundos < 3600) {
    const min = Math.floor(segundos / 60);
    const seg = segundos % 60;
    return seg > 0 ? `${min}m ${seg}s` : `${min}m`;
  }

  const horas = Math.floor(segundos / 3600);
  const min = Math.floor((segundos % 3600) / 60);
  return min > 0 ? `${horas}h ${min}m` : `${horas}h`;
}

/**
 * Formata uma data timestamp para texto em pt-BR
 */
export function formatarData(timestamp) {
  return new Date(timestamp).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

/**
 * Capitaliza a primeira letra de uma string
 */
export function capitalizar(str) {
  if (!str) return "";
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Gera um número inteiro aleatório entre min e max (inclusivo)
 */
export function aleatorio(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Verifica se um evento aleatório ocorre baseado na chance
 * @param {number} chance - de 0 a 100
 */
export function rolaChance(chance) {
  return Math.random() * 100 < chance;
}

/**
 * Seleciona um elemento aleatório de um array
 */
export function escolherAleatorio(array) {
  return array[Math.floor(Math.random() * array.length)];
}

/**
 * Cria um delay assíncrono (usar com await)
 */
export function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Trunca um texto com reticências se exceder o limite
 */
export function truncar(texto, limite = 256) {
  if (texto.length <= limite) return texto;
  return texto.slice(0, limite - 3) + "...";
}

/**
 * Verifica se um usuário é dono de uma interação
 * (previne que outros usuários cliquem nos botões do seu pet)
 */
export function verificarDono(interaction, userId) {
  return interaction.user.id === userId;
}

/**
 * Extrai o userId de um customId no formato "prefixo:userId" ou "prefixo:userId:extra"
 */
export function extrairUserId(customId) {
  const partes = customId.split(":");
  return partes[1] || null;
}

/**
 * Extrai o extra (terceiro segmento) de um customId
 */
export function extrairExtra(customId) {
  const partes = customId.split(":");
  return partes[2] || null;
}

/**
 * Constrói um customId no formato padronizado
 */
export function criarCustomId(acao, userId, extra = "") {
  if (extra) return `${acao}:${userId}:${extra}`;
  return `${acao}:${userId}`;
}

/**
 * Obtém emoji para evolução
 */
export function emojiEvolucao(evolucao, caminhoEvolucao = "normal") {
  const emojis = {
    ovo: "🥚",
    filhote: "🐣",
    jovem: "🐥",
    adulto: "✨",
    anciao: "👑",
  };

  const caminhoEmoji = {
    normal: "",
    sombrio: "🌑",
    mistico: "💫",
    corrompido: "☠️",
  };

  const base = emojis[evolucao] || "🐾";
  const extra = caminhoEmoji[caminhoEvolucao] || "";
  return extra ? `${base}${extra}` : base;
}

/**
 * Nome formatado da evolução em PT-BR
 */
export function nomeEvolucao(evolucao, caminhoEvolucao = "normal") {
  const estagios = {
    ovo: "Ovo",
    filhote: "Filhote",
    jovem: "Jovem",
    adulto: "Adulto",
    anciao: "Ancião",
  };

  const caminhos = {
    normal: "",
    sombrio: "Sombrio",
    mistico: "Místico",
    corrompido: "Corrompido",
  };

  const base = estagios[evolucao] || "Desconhecido";
  const caminho = caminhos[caminhoEvolucao] || "";
  return caminho ? `${base} ${caminho}` : base;
}

export default {
  formatarNumero, formatarTempoCooldown, formatarData,
  capitalizar, aleatorio, rolaChance, escolherAleatorio,
  delay, truncar, verificarDono, extrairUserId, extrairExtra,
  criarCustomId, emojiEvolucao, nomeEvolucao
};
