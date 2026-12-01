import { LocationError, getCurrentPosition, queryGeolocationPermission } from './geolocation';

type Success = (position: GeolocationPosition) => void;
type Failure = (error: GeolocationPositionError) => void;

const getCurrentPositionMock = jest.fn();

const position = (lat: number, lon: number) =>
    ({ coords: { latitude: lat, longitude: lon, accuracy: 30 } }) as GeolocationPosition;
const positionError = (code: number) => ({ code }) as GeolocationPositionError;

beforeEach(() => {
    getCurrentPositionMock.mockReset();
    Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { getCurrentPosition: getCurrentPositionMock } });
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true });
});

describe('getCurrentPosition', () => {
    it('resolve com as coordenadas', async () => {
        getCurrentPositionMock.mockImplementation((ok: Success) => ok(position(-3.7, -38.5)));
        await expect(getCurrentPosition()).resolves.toEqual({ lat: -3.7, lon: -38.5, accuracy: 30 });
    });

    it('pede precisão baixa e aceita posição em cache por padrão (rápido e sem exigir GPS)', async () => {
        getCurrentPositionMock.mockImplementation((ok: Success) => ok(position(1, 1)));
        await getCurrentPosition({ maxAgeMs: 60_000, timeoutMs: 8_000 });
        expect(getCurrentPositionMock.mock.calls[0][2]).toEqual({ enableHighAccuracy: false, timeout: 8_000, maximumAge: 60_000 });
    });

    it.each([
        [1, 'denied'],
        [2, 'unavailable'],
        [3, 'timeout'],
    ])('erro %i do navegador vira LocationError "%s"', async (code, expected) => {
        getCurrentPositionMock.mockImplementation((_ok: Success, fail: Failure) => fail(positionError(code)));
        await expect(getCurrentPosition()).rejects.toMatchObject({ name: 'LocationError', code: expected });
    });

    it('rejeita como "unsupported" sem a API de geolocalização', async () => {
        Object.defineProperty(navigator, 'geolocation', { configurable: true, value: undefined });
        await expect(getCurrentPosition()).rejects.toMatchObject({ code: 'unsupported' });
    });

    it('rejeita como "insecure" fora de HTTPS', async () => {
        Object.defineProperty(window, 'isSecureContext', { configurable: true, value: false });
        await expect(getCurrentPosition()).rejects.toMatchObject({ code: 'insecure' });
    });

    it('cancela quando o AbortSignal dispara e ignora a resposta tardia', async () => {
        let deliver: Success = () => undefined;
        getCurrentPositionMock.mockImplementation((ok: Success) => { deliver = ok; });
        const controller = new AbortController();
        const pending = getCurrentPosition({ signal: controller.signal });
        controller.abort();
        await expect(pending).rejects.toBeInstanceOf(LocationError);
        expect(() => deliver(position(1, 1))).not.toThrow();
    });
});

describe('queryGeolocationPermission', () => {
    it('devolve "unknown" quando a Permissions API não existe', async () => {
        Object.defineProperty(navigator, 'permissions', { configurable: true, value: undefined });
        await expect(queryGeolocationPermission()).resolves.toBe('unknown');
    });

    it('devolve o estado informado pelo navegador', async () => {
        Object.defineProperty(navigator, 'permissions', {
            configurable: true,
            value: { query: jest.fn().mockResolvedValue({ state: 'denied' }) },
        });
        await expect(queryGeolocationPermission()).resolves.toBe('denied');
    });

    it('devolve "unknown" se a consulta lançar (ex.: Safari antigo)', async () => {
        Object.defineProperty(navigator, 'permissions', {
            configurable: true,
            value: { query: jest.fn().mockRejectedValue(new TypeError('x')) },
        });
        await expect(queryGeolocationPermission()).resolves.toBe('unknown');
    });
});
