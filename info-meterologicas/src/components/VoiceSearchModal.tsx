import React from 'react';
import { Modal } from 'react-bootstrap';
import { motion } from 'framer-motion';
import { BsArrowClockwise, BsMicFill, BsMicMuteFill } from 'react-icons/bs';
import { useI18n } from '../i18n/useI18n';

interface VoiceSearchModalProps {
    show: boolean;
    onHide: () => void;
    transcript: string;
    isListening: boolean;
    error: string | null;
    onRetry: () => void;
}

const VoiceSearchModal: React.FC<VoiceSearchModalProps> = ({ show, onHide, transcript, isListening, error, onRetry }) => {
    const { t } = useI18n();
    const title = error
        ? t('voice.failed')
        : isListening
          ? t('voice.listening')
          : transcript
            ? t('voice.processing')
            : t('voice.waiting');

    return (
        <Modal
            show={show}
            onHide={onHide}
            centered
            contentClassName="glass-modal glass-modal--voice"
            aria-labelledby="voice-title"
        >
            <Modal.Body className="voice">
                <motion.div
                    className={`voice__mic${isListening ? ' is-listening' : ''}${error ? ' has-error' : ''}`}
                    animate={isListening ? { scale: [1, 1.15, 1] } : { scale: 1 }}
                    transition={isListening ? { duration: 1.5, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.2 }}
                >
                    {error ? <BsMicMuteFill aria-hidden="true" /> : <BsMicFill aria-hidden="true" />}
                </motion.div>

                <h2 id="voice-title" className="voice__title" aria-live="polite">{title}</h2>

                {error ? (
                    <p className="voice__error" role="alert">{error}</p>
                ) : (
                    <p className="voice__transcript">"{transcript || t('voice.prompt')}"</p>
                )}

                <div className="voice__actions">
                    {(error || (!isListening && !transcript)) && (
                        <button type="button" className="btn-glass btn-glass--primary" onClick={onRetry}>
                            <BsArrowClockwise aria-hidden="true" /> {t('common.retry')}
                        </button>
                    )}
                    <button type="button" className="btn-glass" onClick={onHide}>
                        {t('voice.cancel')}
                    </button>
                </div>
            </Modal.Body>
        </Modal>
    );
};

export default VoiceSearchModal;
