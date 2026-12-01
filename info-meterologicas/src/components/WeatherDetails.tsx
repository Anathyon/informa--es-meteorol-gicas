import React from 'react';
import type { IconType } from 'react-icons';
import { BsCloudsFill, BsDropletHalf, BsEye, BsSpeedometer2, BsThermometerHalf, BsWind } from 'react-icons/bs';
import type { WeatherData } from '../types';
import { useI18n } from '../i18n/useI18n';
import type { MessageKey } from '../i18n/translate';
import { windDirection } from '../utils/wind';

interface WeatherDetailsProps {
    data: WeatherData;
}

interface Tile {
    icon: IconType;
    label: MessageKey;
    value: string;
    hint?: string;
}

const buildTiles = (data: WeatherData, i18n: ReturnType<typeof useI18n>): Tile[] => {
    const { t, lang, temp, tempUnit, speed, speedUnit, distance } = i18n;
    const direction = windDirection(data.wind.deg, lang);
    const windHint =
        [
            direction ? t('details.direction', { dir: direction }) : null,
            data.wind.gust ? t('details.gust', { value: speed(data.wind.gust), unit: speedUnit }) : null,
        ]
            .filter(Boolean)
            .join(' · ') || undefined;

    return [
        { icon: BsThermometerHalf, label: 'details.feels', value: `${temp(data.main.feels_like)}${tempUnit}` },
        { icon: BsDropletHalf, label: 'details.humidity', value: `${data.main.humidity}%` },
        {
            icon: BsWind,
            label: 'details.wind',
            value: `${speed(data.wind.speed)} ${speedUnit}`,
            hint: windHint,
        },
        {
            icon: BsEye,
            label: 'details.visibility',
            // A API pode omitir a visibilidade: mostramos um traço em vez de "NaN km".
            value: typeof data.visibility === 'number' ? distance(data.visibility) : '—',
        },
        { icon: BsSpeedometer2, label: 'details.pressure', value: `${data.main.pressure} hPa` },
        {
            icon: BsCloudsFill,
            label: 'details.clouds',
            value: typeof data.clouds?.all === 'number' ? `${data.clouds.all}%` : '—',
        },
    ];
};

const WeatherDetails: React.FC<WeatherDetailsProps> = ({ data }) => {
    const i18n = useI18n();

    return (
    <section className="panel details" aria-labelledby="details-title">
        <h2 id="details-title" className="panel__title">{i18n.t('details.title')}</h2>
        <dl className="details__grid">
            {buildTiles(data, i18n).map((tile) => (
                <div key={tile.label} className="tile">
                    <dt className="tile__label">
                        <tile.icon aria-hidden="true" /> {i18n.t(tile.label)}
                    </dt>
                    <dd className="tile__value">{tile.value}</dd>
                    {tile.hint && <dd className="tile__hint">{tile.hint}</dd>}
                </div>
            ))}
        </dl>
    </section>
    );
};

export default WeatherDetails;
