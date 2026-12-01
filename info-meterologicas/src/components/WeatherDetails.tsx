import React from 'react';
import type { IconType } from 'react-icons';
import { BsCloudsFill, BsDropletHalf, BsEye, BsSpeedometer2, BsThermometerHalf, BsWind } from 'react-icons/bs';
import type { WeatherData } from '../types';
import { metersPerSecondToKmh, windDirection } from '../utils/wind';

interface WeatherDetailsProps {
    data: WeatherData;
}

interface Tile {
    icon: IconType;
    label: string;
    value: string;
    hint?: string;
}

const buildTiles = (data: WeatherData): Tile[] => {
    const direction = windDirection(data.wind.deg);
    const windHint =
        [direction ? `Direção ${direction}` : null, data.wind.gust ? `rajadas de ${metersPerSecondToKmh(data.wind.gust)} km/h` : null]
            .filter(Boolean)
            .join(' · ') || undefined;

    return [
        { icon: BsThermometerHalf, label: 'Sensação', value: `${Math.round(data.main.feels_like)}°C` },
        { icon: BsDropletHalf, label: 'Umidade', value: `${data.main.humidity}%` },
        {
            icon: BsWind,
            label: 'Vento',
            value: `${metersPerSecondToKmh(data.wind.speed)} km/h`,
            hint: windHint,
        },
        {
            icon: BsEye,
            label: 'Visibilidade',
            // A API pode omitir a visibilidade: mostramos um traço em vez de "NaN km".
            value: typeof data.visibility === 'number' ? `${(data.visibility / 1000).toFixed(1).replace('.', ',')} km` : '—',
        },
        { icon: BsSpeedometer2, label: 'Pressão', value: `${data.main.pressure} hPa` },
        {
            icon: BsCloudsFill,
            label: 'Nebulosidade',
            value: typeof data.clouds?.all === 'number' ? `${data.clouds.all}%` : '—',
        },
    ];
};

const WeatherDetails: React.FC<WeatherDetailsProps> = ({ data }) => (
    <section className="panel details" aria-labelledby="details-title">
        <h2 id="details-title" className="panel__title">Detalhes do clima</h2>
        <dl className="details__grid">
            {buildTiles(data).map((tile) => (
                <div key={tile.label} className="tile">
                    <dt className="tile__label">
                        <tile.icon aria-hidden="true" /> {tile.label}
                    </dt>
                    <dd className="tile__value">{tile.value}</dd>
                    {tile.hint && <dd className="tile__hint">{tile.hint}</dd>}
                </div>
            ))}
        </dl>
    </section>
);

export default WeatherDetails;
