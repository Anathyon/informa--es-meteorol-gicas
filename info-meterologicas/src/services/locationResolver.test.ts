import { cityFromTimeZone, resolveUserLocation } from './locationResolver';
import { LocationError } from './geolocation';
import * as geolocation from './geolocation';
import * as ipLocation from './ipLocation';

jest.mock('./geolocation', () => ({
    ...jest.requireActual('./geolocation'),
    getCurrentPosition: jest.fn(),
    queryGeolocationPermission: jest.fn(),
}));
jest.mock('./ipLocation', () => ({ fetchApproximateLocation: jest.fn() }));

const gps = geolocation.getCurrentPosition as jest.Mock;
const permission = geolocation.queryGeolocationPermission as jest.Mock;
const ip = ipLocation.fetchApproximateLocation as jest.Mock;

beforeEach(() => {
    jest.resetAllMocks();
    permission.mockResolvedValue('prompt');
});

describe('resolveUserLocation (abertura do app)', () => {
    it('usa o GPS quando disponível', async () => {
        gps.mockResolvedValue({ lat: -3.7, lon: -38.5 });
        await expect(resolveUserLocation({ interactive: false })).resolves.toEqual({
            query: { lat: -3.7, lon: -38.5 },
            source: 'gps',
        });
        expect(ip).not.toHaveBeenCalled();
    });

    it('se o GPS falhar por indisponibilidade, usa a localização aproximada por IP', async () => {
        gps.mockRejectedValue(new LocationError('unavailable'));
        ip.mockResolvedValue({ lat: -23.5, lon: -46.6 });
        await expect(resolveUserLocation({ interactive: false })).resolves.toMatchObject({
            query: { lat: -23.5, lon: -46.6 },
            source: 'ip',
            reason: 'unavailable',
        });
    });

    it('RESPEITA a negação: com permissão negada nem tenta GPS nem IP e usa a última posição', async () => {
        permission.mockResolvedValue('denied');
        const result = await resolveUserLocation({ interactive: false, lastKnown: { lat: 1, lon: 2 } });
        expect(result).toMatchObject({ query: { lat: 1, lon: 2 }, source: 'last', reason: 'denied' });
        expect(gps).not.toHaveBeenCalled();
        expect(ip).not.toHaveBeenCalled();
    });

    it('negação também vinda do prompt: não usa IP', async () => {
        gps.mockRejectedValue(new LocationError('denied'));
        const result = await resolveUserLocation({ interactive: false, lastKnown: null });
        expect(result.source).not.toBe('ip');
        expect(ip).not.toHaveBeenCalled();
    });

    it('sem nada mais, cai para a cidade do fuso e, por fim, para a cidade padrão', async () => {
        permission.mockResolvedValue('denied');
        const spy = jest.spyOn(Intl, 'DateTimeFormat').mockReturnValue({
            resolvedOptions: () => ({ timeZone: 'America/Fortaleza' }),
        } as Intl.DateTimeFormat);
        await expect(resolveUserLocation({ interactive: false })).resolves.toMatchObject({
            query: { city: 'Fortaleza' },
            source: 'timezone',
        });

        spy.mockReturnValue({ resolvedOptions: () => ({ timeZone: 'UTC' }) } as Intl.DateTimeFormat);
        await expect(resolveUserLocation({ interactive: false })).resolves.toMatchObject({
            query: { city: 'São Paulo' },
            source: 'default',
        });
        spy.mockRestore();
    });

    it('propaga o cancelamento', async () => {
        gps.mockRejectedValue(new LocationError('aborted'));
        await expect(resolveUserLocation({ interactive: false })).rejects.toMatchObject({ code: 'aborted' });
    });
});

describe('resolveUserLocation (clique em "Minha localização")', () => {
    it('não troca de lugar em silêncio: lança o motivo da falha', async () => {
        gps.mockRejectedValue(new LocationError('denied'));
        await expect(
            resolveUserLocation({ interactive: true, lastKnown: { lat: 1, lon: 2 } }),
        ).rejects.toMatchObject({ code: 'denied' });
    });

    it('mesmo com permissão "denied" ainda tenta (o usuário pode ter acabado de liberar)', async () => {
        permission.mockResolvedValue('denied');
        gps.mockResolvedValue({ lat: 5, lon: 6 });
        await expect(resolveUserLocation({ interactive: true })).resolves.toMatchObject({ source: 'gps' });
    });

    it('aceita a localização aproximada quando o GPS está indisponível', async () => {
        gps.mockRejectedValue(new LocationError('timeout'));
        ip.mockResolvedValue({ lat: 9, lon: 9 });
        await expect(resolveUserLocation({ interactive: true })).resolves.toMatchObject({ source: 'ip' });
    });
});

describe('cityFromTimeZone', () => {
    it.each([
        ['America/Sao_Paulo', 'São Paulo'],
        ['America/Bahia', 'Salvador'],
        ['America/Fortaleza', 'Fortaleza'],
        ['America/Argentina/Buenos_Aires', 'Buenos Aires'],
        ['Europe/Lisbon', 'Lisbon'],
        ['Asia/Tokyo', 'Tokyo'],
    ])('%s → %s', (zone, city) => {
        expect(cityFromTimeZone(zone)).toBe(city);
    });

    it.each([['UTC'], ['Etc/GMT+3']])('%s não indica cidade', (zone) => {
        expect(cityFromTimeZone(zone)).toBeNull();
    });
});
