import React, { useState } from 'react';
import { Button, Modal } from 'react-bootstrap';
import { BsClipboard, BsGeoAlt, BsTrash } from 'react-icons/bs';
import type { HistoryEntry } from '../types';

interface HistoryModalProps {
    show: boolean;
    handleClose: () => void;
    history: HistoryEntry[];
    onClearHistory: () => void;
    /** Um toque/clique no item abre o local (antes exigia duplo clique, impossível no celular). */
    onSelect: (entry: HistoryEntry) => void;
    onRemove: (entry: HistoryEntry) => void;
}

const keyOf = (entry: HistoryEntry): string => `${entry.name}|${entry.country ?? ''}`;

const HistoryModal: React.FC<HistoryModalProps> = ({
    show,
    handleClose,
    history,
    onClearHistory,
    onSelect,
    onRemove,
}) => {
    const [copied, setCopied] = useState<string | null>(null);

    const handleCopy = async (entry: HistoryEntry) => {
        try {
            await navigator.clipboard.writeText(entry.name);
            setCopied(entry.name);
            setTimeout(() => setCopied(null), 2000);
        } catch {
            setCopied(null);
        }
    };

    return (
        <Modal show={show} onHide={handleClose} centered contentClassName="glass-modal" aria-labelledby="history-title">
            <Modal.Header closeButton>
                <Modal.Title id="history-title">Histórico de locais</Modal.Title>
            </Modal.Header>

            <Modal.Body>
                {history.length === 0 ? (
                    <p className="panel__empty">Nenhuma busca ainda. Os locais que você pesquisar aparecerão aqui.</p>
                ) : (
                    <ul className="history-list">
                        {history.map((entry) => (
                            <li key={keyOf(entry)} className="history-item">
                                <button type="button" className="history-item__main" onClick={() => onSelect(entry)}>
                                    <BsGeoAlt aria-hidden="true" />
                                    <span className="history-item__name">{entry.name}</span>
                                    {entry.country && <small>{entry.country}</small>}
                                </button>
                                <button
                                    type="button"
                                    className="icon-btn"
                                    onClick={() => void handleCopy(entry)}
                                    aria-label={`Copiar ${entry.name}`}
                                    title="Copiar nome"
                                >
                                    <BsClipboard aria-hidden="true" />
                                </button>
                                <button
                                    type="button"
                                    className="icon-btn icon-btn--danger"
                                    onClick={() => onRemove(entry)}
                                    aria-label={`Remover ${entry.name} do histórico`}
                                    title="Remover"
                                >
                                    <BsTrash aria-hidden="true" />
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
                <p className="history-feedback" role="status" aria-live="polite">
                    {copied ? `"${copied}" copiado!` : ''}
                </p>
            </Modal.Body>

            <Modal.Footer>
                <Button variant="danger" onClick={onClearHistory} disabled={history.length === 0}>
                    Limpar tudo
                </Button>
                <Button variant="secondary" onClick={handleClose}>
                    Fechar
                </Button>
            </Modal.Footer>
        </Modal>
    );
};

export default HistoryModal;
