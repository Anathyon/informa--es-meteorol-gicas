import React from 'react';
import { useDateTime } from '../hooks/useDateTime';
import { useI18n } from '../i18n/useI18n';

interface ClockProps {
    /** Fuso do local pesquisado, em segundos em relação ao UTC. */
    timezone?: number;
}

/** Relógio com horas, minutos e segundos no fuso do local pesquisado. */
const Clock: React.FC<ClockProps> = ({ timezone }) => {
    const { t } = useI18n();
    const { hours, minutes, seconds } = useDateTime(timezone);

    return (
        <div className="clock" role="timer" aria-label={t('clock.aria', { time: `${hours}:${minutes}:${seconds}` })}>
            <span className="clock__segment" aria-hidden="true">{hours}</span>
            <span className="clock__colon" aria-hidden="true">:</span>
            <span className="clock__segment" aria-hidden="true">{minutes}</span>
            <span className="clock__colon" aria-hidden="true">:</span>
            <span className="clock__segment" aria-hidden="true">{seconds}</span>
        </div>
    );
};

export default Clock;
