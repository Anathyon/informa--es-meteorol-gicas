import { useMemo } from 'react';
import { useWeatherStore } from '../store/weatherStore';
import { makeUnitFormatters } from '../utils/units';
import { LOCALES, translate, type MessageKey, type MessageParams } from './translate';

/** Idioma, locale, unidades e função de tradução da interface. */
export function useI18n() {
    const lang = useWeatherStore((state) => state.language);
    const units = useWeatherStore((state) => state.units);

    return useMemo(() => {
        const locale = LOCALES[lang];
        return {
            lang,
            locale,
            t: (key: MessageKey, params?: MessageParams) => translate(lang, key, params),
            ...makeUnitFormatters(units, locale),
        };
    }, [lang, units]);
}
