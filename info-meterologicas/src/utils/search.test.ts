import { cleanSpokenQuery, validateSearchQuery } from './search';

describe('validateSearchQuery', () => {
    it('normaliza espaços e remove caracteres de controle', () => {
        expect(validateSearchQuery('  São   Paulo \n')).toEqual({ ok: true, value: 'São Paulo' });
    });

    it('rejeita vazio, curto demais e longo demais com mensagens claras', () => {
        expect(validateSearchQuery('   ')).toMatchObject({ ok: false, message: expect.stringMatching(/Digite o nome/) });
        expect(validateSearchQuery('a')).toMatchObject({ ok: false, message: expect.stringMatching(/pelo menos 2/) });
        expect(validateSearchQuery('x'.repeat(101))).toMatchObject({ ok: false, message: expect.stringMatching(/muito longo/) });
    });
});

describe('cleanSpokenQuery', () => {
    it('remove pontuação final do reconhecimento de voz', () => {
        expect(cleanSpokenQuery('São Paulo.')).toBe('São Paulo');
    });

    it('mantém hífens e apóstrofos de nomes de lugares', () => {
        expect(cleanSpokenQuery("Santa Bárbara d'Oeste")).toBe("Santa Bárbara d'Oeste");
        expect(cleanSpokenQuery('Ji-Paraná')).toBe('Ji-Paraná');
    });

    it.each([
        ['clima em Recife', 'Recife'],
        ['qual o clima em Curitiba?', 'Curitiba'],
        ['previsão do tempo para Natal', 'Natal'],
        ['tempo em São Luís', 'São Luís'],
    ])('descarta a frase de introdução: "%s"', (spoken, expected) => {
        expect(cleanSpokenQuery(spoken)).toBe(expected);
    });

    it('não altera um nome simples', () => {
        expect(cleanSpokenQuery('Manaus')).toBe('Manaus');
    });
});
