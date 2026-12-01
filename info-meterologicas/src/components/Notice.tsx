import React from 'react';
import { useI18n } from '../i18n/useI18n';
import { BsExclamationOctagonFill, BsExclamationTriangleFill, BsInfoCircleFill, BsXLg } from 'react-icons/bs';

type NoticeTone = 'info' | 'warning' | 'error';

interface NoticeProps {
    tone: NoticeTone;
    message: string;
    action?: { label: string; onClick: () => void };
    onDismiss?: () => void;
}

const ICONS = {
    info: BsInfoCircleFill,
    warning: BsExclamationTriangleFill,
    error: BsExclamationOctagonFill,
} as const;

/** Faixa de aviso: informação, alerta ou erro, com ação opcional e botão de fechar. */
const Notice: React.FC<NoticeProps> = ({ tone, message, action, onDismiss }) => {
    const { t } = useI18n();
    const Icon = ICONS[tone];

    return (
        // Avisos importantes são anunciados na hora; os informativos, quando o leitor de tela estiver livre.
        <div className={`notice notice--${tone}`} role={tone === 'info' ? 'status' : 'alert'}>
            <Icon className="notice__icon" aria-hidden="true" />
            <p className="notice__message">{message}</p>
            {action && (
                <button type="button" className="notice__action" onClick={action.onClick}>
                    {action.label}
                </button>
            )}
            {onDismiss && (
                <button type="button" className="icon-btn notice__close" onClick={onDismiss} aria-label={t('notice.dismiss')}>
                    <BsXLg aria-hidden="true" />
                </button>
            )}
        </div>
    );
};

export default Notice;
