import React from 'react';
import { BsArrowClockwise, BsWifiOff } from 'react-icons/bs';
import { useNow } from '../hooks/useNow';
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
    const now = useNow(30_000);

    return (
        <footer className="footer">
            <div className="footer__status">
                {!online && (
                    <span className="chip chip--warning">
                        <BsWifiOff aria-hidden="true" /> Offline
                    </span>
                )}
                {lastUpdated !== null && (
                    <span>Atualizado {formatAge(now - lastUpdated)}</span>
                )}
                <button
                    type="button"
                    className="footer__refresh"
                    onClick={onRefresh}
                    disabled={refreshing || !online}
                    aria-busy={refreshing}
                >
                    <BsArrowClockwise aria-hidden="true" className={refreshing ? 'is-spinning' : undefined} />
                    {refreshing ? 'Atualizando…' : 'Atualizar agora'}
                </button>
            </div>

            <p className="footer__credits">
                Dados do <a href="https://openweathermap.org" target="_blank" rel="noopener noreferrer">OpenWeatherMap</a>
                {' · '}Mapa © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>
                {image && (
                    <>
                        {' · '}Foto de{' '}
                        <a href={image.authorUrl} target="_blank" rel="noopener noreferrer">{image.author}</a>
                        {' no '}
                        <a href="https://unsplash.com/?utm_source=informacoes_meteorologicas&utm_medium=referral" target="_blank" rel="noopener noreferrer">Unsplash</a>
                    </>
                )}
            </p>
        </footer>
    );
};

export default AppFooter;
