import type { IconType } from 'react-icons';
import {
    WiCloud,
    WiCloudy,
    WiDayCloudy,
    WiDayRain,
    WiDaySunny,
    WiFog,
    WiNightAltCloudy,
    WiNightAltRain,
    WiNightClear,
    WiShowers,
    WiSnow,
    WiThunderstorm,
} from 'react-icons/wi';

type Tone = 'sun' | 'sun-cloud' | 'cloud' | 'rain' | 'storm' | 'snow' | 'fog';

interface IconEntry {
    day: IconType;
    night: IconType;
    tone: Tone;
}

/** Os dois primeiros caracteres do código da OpenWeatherMap identificam a condição. */
const ICONS: Record<string, IconEntry> = {
    '01': { day: WiDaySunny, night: WiNightClear, tone: 'sun' },
    '02': { day: WiDayCloudy, night: WiNightAltCloudy, tone: 'sun-cloud' },
    '03': { day: WiCloud, night: WiCloud, tone: 'cloud' },
    '04': { day: WiCloudy, night: WiCloudy, tone: 'cloud' },
    '09': { day: WiShowers, night: WiShowers, tone: 'rain' },
    '10': { day: WiDayRain, night: WiNightAltRain, tone: 'rain' },
    '11': { day: WiThunderstorm, night: WiThunderstorm, tone: 'storm' },
    '13': { day: WiSnow, night: WiSnow, tone: 'snow' },
    '50': { day: WiFog, night: WiFog, tone: 'fog' },
};

interface WeatherIconProps {
    /** Código de ícone da OpenWeatherMap, ex.: "10d". */
    code: string;
    size?: number | string;
    /** Descrição da condição. Sem ela o ícone é tratado como decorativo. */
    label?: string;
    className?: string;
}

/** Ícone vetorial (SVG) da condição do tempo: nítido em qualquer tamanho e disponível offline. */
const WeatherIcon: React.FC<WeatherIconProps> = ({ code, size = '1em', label, className = '' }) => {
    const entry = ICONS[code.slice(0, 2)] ?? ICONS['03'];
    const night = code.endsWith('n');
    const Icon = night ? entry.night : entry.day;

    return (
        <Icon
            size={size}
            className={`weather-icon weather-icon--${entry.tone}${night ? ' is-night' : ''} ${className}`.trim()}
            role={label ? 'img' : undefined}
            aria-label={label}
            aria-hidden={label ? undefined : true}
        />
    );
};

export default WeatherIcon;
