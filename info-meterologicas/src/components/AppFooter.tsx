import React from 'react';
import { BsArrowClockwise, BsWifiOff } from 'react-icons/bs';
import { useNow } from '../hooks/useNow';
import { useI18n } from '../i18n/useI18n';
import type { BackgroundImage } from '../types';
import { formatAge } from '../utils/time';

interface AppFooterProps {
    image: BackgroundImage | null;
    /** Quando os dados foram obtidos (ms). */
    lastUpdated: number | null;
    refreshing: boolean;
    online: boolean;
    onRefresh: () => void;
}

/** Rodapé com o horário da última atualização e os créditos exigidos pelas fontes de dados. */
const AppFooter: React.FC<AppFooterProps> = ({ image, lastUpdated, refreshing, online, onRefresh }) => {
    const { t, lang } = useI18n();
    const now = useNow(30_000);

    return (
        <footer className="footer">
            <div className="footer__status">
                {!online && (
                    <span className="chip chip--warning">
                        <BsWifiOff aria-hidden="true" /> {t('footer.offline')}
                    </span>
                )}
                {lastUpdated !== null && (
                    <span>{t('footer.updated', { age: formatAge(now - lastUpdated, lang) })}</span>
                )}
                <button
                    type="button"
                    className="footer__refresh"
                    onClick={onRefresh}
                    disabled={refreshing || !online}
                    aria-busy={refreshing}
                >
                    <BsArrowClockwise aria-hidden="true" className={refreshing ? 'is-spinning' : undefined} />
                    {refreshing ? t('footer.refreshing') : t('footer.refresh')}
                </button>
            </div>

            <p className="footer__credits">
                {t('footer.dataFrom')} <a href="https://openweathermap.org" target="_blank" rel="noopener noreferrer">OpenWeatherMap</a>
                {' · '}{t('footer.map')} <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>
                {image && (
                    <>
                        {' · '}{t('footer.photoBy')}{' '}
                        <a href={image.authorUrl} target="_blank" rel="noopener noreferrer">{image.author}</a>
                        {t('footer.on')}
                        <a href="https://unsplash.com/?utm_source=informacoes_meteorologicas&utm_medium=referral" target="_blank" rel="noopener noreferrer">Unsplash</a>
                    </>
                )}
            </p>
        </footer>
    );
};

export default AppFooter;
