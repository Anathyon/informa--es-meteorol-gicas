import React, { useMemo } from 'react';
import { Chart } from 'react-chartjs-2';
import {
    BarController,
    BarElement,
    CategoryScale,
    Chart as ChartJS,
    Filler,
    LineController,
    LineElement,
    LinearScale,
    PointElement,
    Tooltip,
} from 'chart.js';
import type { ChartData, ChartOptions } from 'chart.js';
import { useI18n } from '../i18n/useI18n';
import type { HourlyForecastData } from '../types';
import { formatCityTime, type PartOfDay } from '../utils/time';

ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    LineController,
    BarController,
    Filler,
    Tooltip,
);

interface TemperatureChartProps {
    data: HourlyForecastData[];
    /** Fuso da cidade (segundos em relação ao UTC). */
    timezone: number;
    visualTheme: PartOfDay;
}

/** Cor de destaque de cada período do dia (mesmas do CSS). */
const ACCENTS: Record<PartOfDay, string> = {
    manha: '#ffd166',
    tarde: '#ffb37a',
    noite: '#a5b8ff',
};

const TEXT = 'rgba(255, 255, 255, 0.85)';
const GRID = 'rgba(255, 255, 255, 0.12)';
const RAIN = 'rgba(125, 196, 255, 0.5)';

const prefersReducedMotion = (): boolean =>
    typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Temperatura (linha) e chance de chuva (barras) das próximas 24 horas. */
const TemperatureChart: React.FC<TemperatureChartProps> = ({ data, timezone, visualTheme }) => {
    const { t, locale, temp, tempUnit } = useI18n();
    const accent = ACCENTS[visualTheme];

    const chartData = useMemo<ChartData<'bar' | 'line'>>(
        () => ({
            labels: data.map((item) => formatCityTime(item.dt, timezone, locale)),
            datasets: [
                {
                    type: 'line',
                    label: t('chart.temperature', { unit: tempUnit }),
                    data: data.map((item) => temp(item.temp)),
                    yAxisID: 'y',
                    borderColor: accent,
                    borderWidth: 2.5,
                    pointBackgroundColor: accent,
                    pointBorderColor: 'rgba(0, 0, 0, 0.35)',
                    pointRadius: 3.5,
                    pointHoverRadius: 6,
                    tension: 0.4,
                    fill: true,
                    // Degradê da linha para baixo; criado quando a área do gráfico já existe.
                    backgroundColor: (context) => {
                        const { ctx, chartArea } = context.chart;
                        if (!chartArea) return 'transparent';
                        const gradient = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
                        gradient.addColorStop(0, `${accent}66`);
                        gradient.addColorStop(1, `${accent}00`);
                        return gradient;
                    },
                    order: 1,
                },
                {
                    type: 'bar',
                    label: t('chart.rain'),
                    data: data.map((item) => item.pop),
                    yAxisID: 'y1',
                    backgroundColor: RAIN,
                    borderRadius: 4,
                    barPercentage: 0.45,
                    order: 2,
                },
            ],
        }),
        [data, timezone, accent, locale, t, temp, tempUnit],
    );

    const options = useMemo<ChartOptions<'bar' | 'line'>>(
        () => ({
            responsive: true,
            maintainAspectRatio: false,
            animation: prefersReducedMotion() ? false : { duration: 600 },
            interaction: { mode: 'index', intersect: false },
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: 'rgba(8, 12, 30, 0.92)',
                    titleColor: '#ffffff',
                    bodyColor: '#ffffff',
                    borderColor: GRID,
                    borderWidth: 1,
                    padding: 10,
                    callbacks: {
                        label: (item) =>
                            item.datasetIndex === 0
                                ? t('chart.tooltipTemp', { value: Math.round(Number(item.raw)), unit: tempUnit })
                                : t('chart.tooltipRain', { value: Number(item.raw) }),
                    },
                },
            },
            scales: {
                x: { ticks: { color: TEXT }, grid: { display: false }, border: { display: false } },
                y: {
                    position: 'left',
                    // Gráfico misto (com barras) começaria em 0°: a escala deve seguir só a temperatura.
                    beginAtZero: false,
                    grace: '15%',
                    ticks: { color: TEXT, callback: (value) => `${value}°` },
                    grid: { color: GRID },
                    border: { display: false },
                },
                // Eixo oculto: o máximo alto mantém as barras de chuva baixas, sem competir com a linha.
                y1: { display: false, min: 0, max: 250 },
            },
        }),
        [t, tempUnit],
    );

    const temperatures = data.map((item) => temp(item.temp));
    const rainiest = Math.max(0, ...data.map((item) => item.pop));
    const summary =
        data.length > 0
            ? t('chart.summary', { hours: data.length * 3, min: Math.min(...temperatures), max: Math.max(...temperatures), rain: rainiest })
            : t('chart.noData');

    return (
        <section className="panel chart" aria-labelledby="chart-title">
            <h2 id="chart-title" className="panel__title">{t('chart.title')}</h2>
            <div className="chart__canvas">
                {data.length > 0 ? (
                    <Chart type="bar" data={chartData} options={options} role="img" aria-label={summary} />
                ) : (
                    <p className="panel__empty">{t('forecast.unavailable')}</p>
                )}
            </div>
        </section>
    );
};

export default TemperatureChart;
