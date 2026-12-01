import React from 'react';

interface CardSkeletonProps {
    className?: string;
}

/** Bloco cinza animado que reserva o espaço de um card enquanto ele carrega. */
export const CardSkeleton: React.FC<CardSkeletonProps> = ({ className = '' }) => (
    <div className={`panel skeleton ${className}`.trim()} aria-hidden="true" />
);

interface DashboardSkeletonProps {
    /** Texto lido por leitores de tela, ex.: "Obtendo sua localização…". */
    message: string;
}

/** Esqueleto da tela principal, no mesmo desenho do conteúdo real (evita saltos de layout). */
export const DashboardSkeleton: React.FC<DashboardSkeletonProps> = ({ message }) => (
    <div className="dashboard" role="status" aria-live="polite">
        <span className="visually-hidden">{message}</span>
        <div className="grid" aria-hidden="true">
            <div className="cell cell--hero">
                <CardSkeleton className="skeleton--hero" />
            </div>
            <div className="cell cell--hourly">
                <CardSkeleton className="skeleton--row" />
            </div>
            <div className="cell cell--details">
                <CardSkeleton className="skeleton--row" />
            </div>
            <div className="cell cell--daily">
                <CardSkeleton className="skeleton--tall" />
            </div>
            <div className="cell cell--chart">
                <CardSkeleton className="skeleton--tall" />
            </div>
        </div>
        <p className="skeleton__message" aria-hidden="true">{message}</p>
    </div>
);
