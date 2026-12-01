import { en, es, pt, type MessageKey } from './messages';

export type Language = 'pt' | 'en' | 'es';
export const LANGUAGES: readonly Language[] = ['pt', 'en', 'es'];
export const DEFAULT_LANGUAGE: Language = 'pt';

/** Nome de cada idioma, escrito no próprio idioma (não muda com a tradução). */
export const LANGUAGE_NAMES: Record<Language, string> = {
    pt: 'Português',
    en: 'English',
    es: 'Español',
};

/** Locale usado em datas, números e no reconhecimento de voz. */
export const LOCALES: Record<Language, string> = { pt: 'pt-BR', en: 'en-US', es: 'es-ES' };

/** Código de idioma da OpenWeatherMap (descrições das condições do tempo). */
export const WEATHER_LANG: Record<Language, 'pt_br' | 'en' | 'es'> = { pt: 'pt_br', en: 'en', es: 'es' };

const DICTIONARIES: Record<Language, Record<MessageKey, string>> = { pt, en, es };

export const isLanguage = (value: unknown): value is Language =>
    typeof value === 'string' && (LANGUAGES as readonly string[]).includes(value);

export type MessageParams = Record<string, string | number>;

/** Texto traduzido, com `{nome}` substituído pelos parâmetros. */
export function translate(language: Language, key: MessageKey, params?: MessageParams): string {
    const template = DICTIONARIES[language][key] ?? pt[key];
    if (!params) return template;
    return template.replace(/\{(\w+)\}/g, (match, name: string) => (name in params ? String(params[name]) : match));
}

/** Idioma e unidades sugeridos pelo navegador (usado só na primeira visita). */
export function detectPreferences(browserLanguage: string | undefined): { language: Language; units: 'metric' | 'imperial' } {
    const tag = (browserLanguage ?? '').toLowerCase();
    const language: Language = tag.startsWith('en') ? 'en' : tag.startsWith('es') ? 'es' : 'pt';
    // Estados Unidos, Libéria e Mianmar usam o sistema imperial; na prática, só o en-US interessa aqui.
    return { language, units: tag === 'en-us' ? 'imperial' : 'metric' };
}

export type { MessageKey };
