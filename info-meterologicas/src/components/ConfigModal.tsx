import React from 'react';
import { Button, Form, Modal } from 'react-bootstrap';
import { THEME_SETTINGS, useWeatherStore, type ThemeSetting } from '../store/weatherStore';

interface ConfigModalProps {
    show: boolean;
    handleClose: () => void;
}

const THEME_LABELS: Record<ThemeSetting, string> = {
    automatico: 'Automático',
    manha: 'Manhã',
    tarde: 'Tarde',
    noite: 'Noite',
};

const ConfigModal: React.FC<ConfigModalProps> = ({ show, handleClose }) => {
    const theme = useWeatherStore((state) => state.theme);
    const setTheme = useWeatherStore((state) => state.setTheme);
    const isAutoUpdateEnabled = useWeatherStore((state) => state.isAutoUpdateEnabled);
    const toggleAutoUpdate = useWeatherStore((state) => state.toggleAutoUpdate);

    return (
        <Modal show={show} onHide={handleClose} centered contentClassName="glass-modal" aria-labelledby="config-title">
            <Modal.Header closeButton>
                <Modal.Title id="config-title">Configurações</Modal.Title>
            </Modal.Header>

            <Modal.Body>
                <div className="setting">
                    <div>
                        <label htmlFor="auto-update" className="setting__label">Atualização automática</label>
                        <p className="setting__hint">Atualiza o clima a cada 15 minutos enquanto o app estiver aberto.</p>
                    </div>
                    <Form.Check
                        type="switch"
                        role="switch"
                        id="auto-update"
                        checked={isAutoUpdateEnabled}
                        onChange={(event) => toggleAutoUpdate(event.target.checked)}
                    />
                </div>

                <div className="setting setting--stack" role="group" aria-labelledby="theme-label">
                    <span id="theme-label" className="setting__label">Tema</span>
                    <p className="setting__hint">No modo automático, o visual acompanha o horário do local pesquisado.</p>
                    <div className="segmented segmented--wide">
                        {THEME_SETTINGS.map((option) => (
                            <label key={option} className="segmented__option">
                                <input
                                    type="radio"
                                    name="theme"
                                    value={option}
                                    checked={theme === option}
                                    onChange={() => setTheme(option)}
                                />
                                <span>{THEME_LABELS[option]}</span>
                            </label>
                        ))}
                    </div>
                </div>
            </Modal.Body>

            <Modal.Footer>
                <Button variant="secondary" onClick={handleClose}>
                    Fechar
                </Button>
            </Modal.Footer>
        </Modal>
    );
};

export default ConfigModal;
