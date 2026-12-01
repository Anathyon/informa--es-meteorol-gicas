import React from 'react';
import { Button, Form, Modal } from 'react-bootstrap';
import { LANGUAGES, LANGUAGE_NAMES } from '../i18n/translate';
import { useI18n } from '../i18n/useI18n';
import { THEME_SETTINGS, useWeatherStore } from '../store/weatherStore';
import { UNIT_SYSTEMS } from '../utils/units';

interface ConfigModalProps {
    show: boolean;
    handleClose: () => void;
}

const ConfigModal: React.FC<ConfigModalProps> = ({ show, handleClose }) => {
    const theme = useWeatherStore((state) => state.theme);
    const setTheme = useWeatherStore((state) => state.setTheme);
    const isAutoUpdateEnabled = useWeatherStore((state) => state.isAutoUpdateEnabled);
    const toggleAutoUpdate = useWeatherStore((state) => state.toggleAutoUpdate);
    const units = useWeatherStore((state) => state.units);
    const setUnits = useWeatherStore((state) => state.setUnits);
    const language = useWeatherStore((state) => state.language);
    const setLanguage = useWeatherStore((state) => state.setLanguage);
    const { t } = useI18n();

    return (
        <Modal show={show} onHide={handleClose} centered contentClassName="glass-modal" aria-labelledby="config-title">
            <Modal.Header closeButton>
                <Modal.Title id="config-title">{t('config.title')}</Modal.Title>
            </Modal.Header>

            <Modal.Body>
                <div className="setting">
                    <div>
                        <label htmlFor="auto-update" className="setting__label">{t('config.autoUpdate')}</label>
                        <p className="setting__hint">{t('config.autoUpdateHint')}</p>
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
                    <span id="theme-label" className="setting__label">{t('config.theme')}</span>
                    <p className="setting__hint">{t('config.themeHint')}</p>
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
                                <span>{t(`config.theme.${option}`)}</span>
                            </label>
                        ))}
                    </div>
                </div>

                <div className="setting setting--stack" role="group" aria-labelledby="units-label">
                    <span id="units-label" className="setting__label">{t('config.units')}</span>
                    <p className="setting__hint">{t('config.unitsHint')}</p>
                    <div className="segmented segmented--wide">
                        {UNIT_SYSTEMS.map((option) => (
                            <label key={option} className="segmented__option">
                                <input
                                    type="radio"
                                    name="units"
                                    value={option}
                                    checked={units === option}
                                    onChange={() => setUnits(option)}
                                />
                                <span>{t(`config.units.${option}`)}</span>
                            </label>
                        ))}
                    </div>
                </div>

                <div className="setting setting--stack" role="group" aria-labelledby="language-label">
                    <span id="language-label" className="setting__label">{t('config.language')}</span>
                    <p className="setting__hint">{t('config.languageHint')}</p>
                    <div className="segmented segmented--wide">
                        {LANGUAGES.map((option) => (
                            <label key={option} className="segmented__option">
                                <input
                                    type="radio"
                                    name="language"
                                    value={option}
                                    checked={language === option}
                                    onChange={() => setLanguage(option)}
                                />
                                <span lang={option}>{LANGUAGE_NAMES[option]}</span>
                            </label>
                        ))}
                    </div>
                </div>
            </Modal.Body>

            <Modal.Footer>
                <Button variant="secondary" onClick={handleClose}>
                    {t('common.close')}
                </Button>
            </Modal.Footer>
        </Modal>
    );
};

export default ConfigModal;
