import React from 'react';
import { BsArrowClockwise, BsCloudSlashFill, BsGeoAltFill } from 'react-icons/bs';

interface ErrorStateProps {
    message: string;
    onRetry: () => void;
    onLocate: () => void;
}

/** Tela exibida quando não há nenhum dado para mostrar e a busca falhou. */
const ErrorState: React.FC<ErrorStateProps> = ({ message, onRetry, onLocate }) => (
    <section className="panel error-state" role="alert" aria-labelledby="error-title">
        <BsCloudSlashFill className="error-state__icon" aria-hidden="true" />
        <h1 id="error-title" className="error-state__title">Não foi possível carregar o clima</h1>
        <p className="error-state__message">{message}</p>
        <div className="error-state__actions">
            <button type="button" className="btn-glass btn-glass--primary" onClick={onRetry}>
                <BsArrowClockwise aria-hidden="true" /> Tentar novamente
            </button>
            <button type="button" className="btn-glass" onClick={onLocate}>
                <BsGeoAltFill aria-hidden="true" /> Usar minha localização
            </button>
        </div>
        <p className="error-state__hint">Você também pode pesquisar outra cidade na barra acima.</p>
    </section>
);

export default ErrorState;
