export const MIN_QUERY_LENGTH = 2;
export const MAX_QUERY_LENGTH = 100;

export type QueryValidation =
    | { ok: true; value: string }
    | { ok: false; message: string };

/**
 * Normaliza e valida o texto digitado na busca: remove caracteres de controle,
 * colapsa espaços e confere o tamanho. O valor retornado é seguro para ser
 * enviado às APIs (a codificação da URL é feita pela camada de serviços).
 */
export const validateSearchQuery = (raw: string): QueryValidation => {
    // eslint-disable-next-line no-control-regex
    const value = raw.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim();

    if (!value) {
        return { ok: false, message: 'Digite o nome de uma cidade ou local.' };
    }
    if (value.length < MIN_QUERY_LENGTH) {
        return { ok: false, message: `Digite pelo menos ${MIN_QUERY_LENGTH} caracteres.` };
    }
    if (value.length > MAX_QUERY_LENGTH) {
        return { ok: false, message: `O nome do local é muito longo (máximo de ${MAX_QUERY_LENGTH} caracteres).` };
    }
    return { ok: true, value };
};

/** "Qual o clima em", "previsão do tempo para"… no início da frase falada. */
const SPOKEN_PREFIX =
    /^(?:(?:qual|como)\s+(?:é|está|esta|vai\s+estar)?\s*(?:o|a)?\s*)?(?:clima|tempo|previsão(?:\s+do\s+tempo)?|temperatura)\s+(?:em|de|do|da|para|pra|na|no)\s+/i;

/**
 * Limpa o que o reconhecimento de voz devolve: tira pontuação e símbolos soltos
 * (mantendo hífens e apóstrofos que fazem parte de nomes como "Ji-Paraná") e
 * descarta frases de introdução como "clima em Recife" → "Recife".
 */
export const cleanSpokenQuery = (transcript: string): string => {
    const stripped = transcript
        .replace(/[#$%^&*{}=_~()[\]<>/\\|`"]/g, ' ')
        .replace(/^[\s.,!?;:]+|[\s.,!?;:]+$/g, '')
        .replace(/\s+/g, ' ')
        .trim();

    const withoutPrefix = stripped.replace(SPOKEN_PREFIX, '').trim();
    return withoutPrefix || stripped;
};
