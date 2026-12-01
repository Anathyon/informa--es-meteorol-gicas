import { en, es, pt } from './messages';
import { detectPreferences, translate } from './translate';

describe('traduções', () => {
    it('inglês e espanhol têm exatamente as mesmas chaves do português', () => {
        const keys = Object.keys(pt).sort();
        expect(Object.keys(en).sort()).toEqual(keys);
        expect(Object.keys(es).sort()).toEqual(keys);
    });

    it('nenhum texto está vazio e os {parâmetros} são os mesmos nos três idiomas', () => {
        const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort().join();
        for (const key of Object.keys(pt) as Array<keyof typeof pt>) {
            expect(en[key].trim()).not.toBe('');
            expect(es[key].trim()).not.toBe('');
            expect(placeholders(en[key])).toBe(placeholders(pt[key]));
            expect(placeholders(es[key])).toBe(placeholders(pt[key]));
        }
    });

    it('interpola parâmetros e preserva os que faltam', () => {
        expect(translate('pt', 'search.tooShort', { n: 2 })).toBe('Digite pelo menos 2 caracteres.');
        expect(translate('en', 'search.tooShort', { n: 2 })).toBe('Type at least 2 characters.');
        expect(translate('es', 'search.tooShort')).toContain('{n}');
    });
});

describe('detectPreferences', () => {
    it.each([
        ['pt-BR', 'pt', 'metric'],
        ['pt-PT', 'pt', 'metric'],
        ['en-US', 'en', 'imperial'],
        ['en-GB', 'en', 'metric'],
        ['es-AR', 'es', 'metric'],
        ['fr-FR', 'pt', 'metric'],
        [undefined, 'pt', 'metric'],
    ])('%s → idioma %s, unidades %s', (tag, language, units) => {
        expect(detectPreferences(tag)).toEqual({ language, units });
    });
});
