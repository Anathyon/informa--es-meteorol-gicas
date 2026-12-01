/* ------------------------------------------------------------------ */
/* Respostas da OpenWeatherMap                                         */
/* ------------------------------------------------------------------ */

export interface WeatherCondition {
    id: number;
    main: string;
    description: string;
    /** Código do ícone da OpenWeatherMap, ex.: "10d" (dia) ou "10n" (noite). */
    icon: string;
}

export interface WeatherData {
    name: string;
    sys: {
        country?: string;
        sunrise?: number;
        sunset?: number;
    };
    main: {
        temp: number;
        feels_like: number;
        temp_min: number;
        temp_max: number;
        pressure: number;
        humidity: number;
    };
    weather: WeatherCondition[];
    wind: {
        /** m/s */
        speed: number;
        /** Direção em graus (meteorológico: de onde o vento sopra). */
        deg?: number;
        gust?: number;
    };
    clouds?: { all: number };
    /** Metros. A API pode omitir este campo. */
    visibility?: number;
    /** Instante da medição (Unix, segundos). */
    dt: number;
    coord: {
        lat: number;
        lon: number;
    };
    /** Deslocamento do fuso do local em relação ao UTC, em segundos. */
    timezone: number;
}

export interface ForecastItem {
    dt: number;
    main: {
        temp: number;
        feels_like?: number;
        temp_min: number;
        temp_max: number;
        humidity?: number;
    };
    weather: WeatherCondition[];
    /** Probabilidade de precipitação, de 0 a 1. */
    pop?: number;
}

export interface ForecastApiResponse {
    list: ForecastItem[];
    city?: {
        timezone?: number;
    };
}

export type PollutantKey = 'co' | 'no' | 'no2' | 'o3' | 'so2' | 'pm2_5' | 'pm10' | 'nh3';

export type PollutantComponents = Partial<Record<PollutantKey, number>>;

export interface AirQualityAPIResponse {
    coord: {
        lon: number;
        lat: number;
    };
    list: Array<{
        main: {
            aqi: number;
        };
        components: PollutantComponents;
    }>;
}

export interface AirQualityData {
    /** Índice de 1 (boa) a 5 (muito ruim). */
    aqi: number;
    components: PollutantComponents;
}

/* ------------------------------------------------------------------ */
/* Dados já tratados, prontos para a interface                         */
/* ------------------------------------------------------------------ */

export interface HourlyForecastData {
    /** Instante da previsão (Unix, segundos). A formatação usa o fuso da cidade. */
    dt: number;
    temp: number;
    feelsLike: number;
    icon: string;
    description: string;
    /** Probabilidade de chuva em porcentagem (0–100). */
    pop: number;
}

export interface DailyForecastData {
    /** Um instante qualquer do dia (Unix, segundos), usado só para rotular o dia. */
    dt: number;
    /** Dia no fuso da cidade, formato AAAA-MM-DD. */
    dateKey: string;
    minTemp: number;
    maxTemp: number;
    icon: string;
    description: string;
    /** Maior probabilidade de chuva do dia, em porcentagem (0–100). */
    pop: number;
}

export interface ForecastResult {
    hourly: HourlyForecastData[];
    daily: DailyForecastData[];
}

/** Alerta meteorológico oficial (órgãos de meteorologia, via OpenWeatherMap One Call). */
export interface OfficialAlert {
    sender: string;
    event: string;
    /** Início e fim (Unix, segundos). */
    start: number;
    end: number;
    description: string;
}

/** Foto de fundo (Unsplash) com os dados exigidos para atribuição. */
export interface BackgroundImage {
    url: string;
    author: string;
    authorUrl: string;
    /** Página da foto no Unsplash. */
    link: string;
}

/* ------------------------------------------------------------------ */
/* Localização                                                         */
/* ------------------------------------------------------------------ */

/** Consulta aceita pelas APIs: por nome ou por coordenadas. */
export type LocationQuery =
    | { city: string }
    | { lat: number; lon: number };

export interface HistoryEntry {
    name: string;
    country?: string;
    /** Quando presentes, evitam ambiguidade entre cidades homônimas ao reabrir o item. */
    lat?: number;
    lon?: number;
}
