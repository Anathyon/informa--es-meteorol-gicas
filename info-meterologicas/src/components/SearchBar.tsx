import React, { useId } from 'react';
import { BsClockHistory, BsGearFill, BsGeoAltFill, BsMicFill, BsSearch } from 'react-icons/bs';
import { MAX_QUERY_LENGTH } from '../utils/search';

interface SearchBarProps {
    value: string;
    onChange: (value: string) => void;
    onSubmit: () => void;
    onVoice: () => void;
    onLocate: () => void;
    onOpenHistory: () => void;
    onOpenSettings: () => void;
    /** Buscando a localização do usuário. */
    locating: boolean;
    /** Há uma busca de clima em andamento. */
    busy: boolean;
    /** Mensagem de validação do texto digitado, ou `null`. */
    validationMessage: string | null;
    /** Nomes sugeridos (histórico) para o preenchimento automático do navegador. */
    suggestions: string[];
}

/** Barra superior: busca por texto/voz, localização atual, histórico e configurações. */
const SearchBar: React.FC<SearchBarProps> = ({
    value,
    onChange,
    onSubmit,
    onVoice,
    onLocate,
    onOpenHistory,
    onOpenSettings,
    locating,
    busy,
    validationMessage,
    suggestions,
}) => {
    const inputId = useId();
    const listId = useId();
    const errorId = useId();

    return (
        <header className="toolbar">
            <form
                className="toolbar__search"
                role="search"
                noValidate
                onSubmit={(event) => {
                    event.preventDefault();
                    onSubmit();
                }}
            >
                <label htmlFor={inputId} className="visually-hidden">
                    Pesquisar cidade ou local
                </label>

                <div className={`searchbox${validationMessage ? ' is-invalid' : ''}`}>
                    <BsSearch className="searchbox__icon" aria-hidden="true" />
                    <input
                        id={inputId}
                        className="searchbox__input"
                        type="search"
                        value={value}
                        onChange={(event) => onChange(event.target.value)}
                        placeholder="Pesquisar cidade ou local…"
                        autoComplete="off"
                        enterKeyHint="search"
                        maxLength={MAX_QUERY_LENGTH}
                        list={listId}
                        aria-invalid={validationMessage ? true : undefined}
                        aria-describedby={validationMessage ? errorId : undefined}
                    />
                    <button
                        type="button"
                        className="icon-btn"
                        onClick={onVoice}
                        aria-label="Pesquisar por voz"
                        title="Pesquisar por voz"
                    >
                        <BsMicFill aria-hidden="true" />
                    </button>
                    <button type="submit" className="searchbox__submit" disabled={busy}>
                        Buscar
                    </button>
                </div>

                <datalist id={listId}>
                    {suggestions.map((name) => (
                        <option key={name} value={name} />
                    ))}
                </datalist>

                {validationMessage && (
                    <p id={errorId} className="field-error" role="alert">
                        {validationMessage}
                    </p>
                )}
            </form>

            <div className="toolbar__actions">
                <button
                    type="button"
                    className="pill-btn"
                    onClick={onLocate}
                    disabled={locating}
                    aria-busy={locating}
                    title="Usar minha localização atual"
                >
                    {locating ? <span className="spinner" aria-hidden="true" /> : <BsGeoAltFill aria-hidden="true" />}
                    <span>{locating ? 'Localizando…' : 'Minha localização'}</span>
                </button>
                <button type="button" className="pill-btn" onClick={onOpenHistory} title="Histórico de locais">
                    <BsClockHistory aria-hidden="true" />
                    <span>Histórico</span>
                </button>
                <button
                    type="button"
                    className="icon-btn icon-btn--bordered"
                    onClick={onOpenSettings}
                    aria-label="Configurações"
                    title="Configurações"
                >
                    <BsGearFill aria-hidden="true" />
                </button>
            </div>
        </header>
    );
};

export default SearchBar;
