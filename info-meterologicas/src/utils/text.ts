/** Primeira letra maiúscula, respeitando o português ("é" → "É"). */
export const capitalize = (text: string): string =>
    text.charAt(0).toLocaleUpperCase('pt-BR') + text.slice(1);
