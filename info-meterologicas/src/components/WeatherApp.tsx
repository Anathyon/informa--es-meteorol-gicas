import React, { lazy, useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useShallow } from 'zustand/react/shallow';

import { useWeatherStore } from '../store/weatherStore';
import useVoiceSearch from '../hooks/useVoiceSearch';
import { useAutoRefresh } from '../hooks/useAutoRefresh';
import { useGeolocationPermission } from '../hooks/useGeolocationPermission';
import { useNow } from '../hooks/useNow';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { useVisualTheme } from '../hooks/useVisualTheme';
import { useI18n } from '../i18n/useI18n';
import { cleanSpokenQuery } from '../utils/search';
import { getTodayRange } from '../utils/weather';
import type { HistoryEntry } from '../types';

import AirQuality from './AirQuality';
import AlertsPanel from './AlertsPanel';
import AppFooter from './AppFooter';
import BackgroundPhoto from './BackgroundPhoto';
import ConfigModal from './ConfigModal';
import CurrentWeather from './CurrentWeather';
import DailyForecast from './DailyForecast';
import ErrorState from './ErrorState';
import HistoryModal from './HistoryModal';
import HourlyForecast from './HourlyForecast';
import LazyOnView from './LazyOnView';
import MoonPhase from './MoonPhase';
import Notice from './Notice';
import SearchBar from './SearchBar';
import { CardSkeleton, DashboardSkeleton } from './Skeleton';
import SolarCycle from './SolarCycle';
import VoiceSearchModal from './VoiceSearchModal';
import WeatherDetails from './WeatherDetails';

// Pesadas e abaixo da dobra: só são baixadas quando o usuário rola até elas.
const TemperatureChart = lazy(() => import('./TemperatureChart'));
const InteractiveMap = lazy(() => import('./InteractiveMap'));

const WeatherApp: React.FC = () => {
    const {
        weatherData, hourlyForecast, dailyForecast, airQuality, alerts, backgroundImage, lastUpdated,
        source, loading, error, locating, locationNotice, theme, isAutoUpdateEnabled, searchHistory,
    } = useWeatherStore(
        useShallow((state) => ({
            weatherData: state.weatherData,
            hourlyForecast: state.hourlyForecast,
            dailyForecast: state.dailyForecast,
            airQuality: state.airQuality,
            alerts: state.alerts,
            backgroundImage: state.backgroundImage,
            lastUpdated: state.lastUpdated,
            source: state.source,
            loading: state.loading,
            error: state.error,
            locating: state.locating,
            locationNotice: state.locationNotice,
            theme: state.theme,
            isAutoUpdateEnabled: state.isAutoUpdateEnabled,
            searchHistory: state.searchHistory,
        })),
    );
    const {
        initialize, searchCity, openHistoryEntry, locateUser, refresh,
        clearHistory, removeFromHistory, dismissNotice, dismissError,
    } = useWeatherStore(
        useShallow((state) => ({
            initialize: state.initialize,
            searchCity: state.searchCity,
            openHistoryEntry: state.openHistoryEntry,
            locateUser: state.locateUser,
            refresh: state.refresh,
            clearHistory: state.clearHistory,
            removeFromHistory: state.removeFromHistory,
            dismissNotice: state.dismissNotice,
            dismissError: state.dismissError,
        })),
    );

    const { t, lang } = useI18n();
    const [query, setQuery] = useState('');
    const [validation, setValidation] = useState<string | null>(null);
    const [showHistory, setShowHistory] = useState(false);
    const [showConfig, setShowConfig] = useState(false);
    const [showVoice, setShowVoice] = useState(false);

    const online = useOnlineStatus();
    const nowMs = useNow(60_000);
    const visualTheme = useVisualTheme(theme, weatherData?.timezone);

    // Ao abrir o app: procura o usuário (ou mostra os últimos dados salvos, se estiver offline).
    useEffect(() => {
        void initialize();
    }, [initialize]);

    // Leitores de tela e o navegador (hifenização, tradução automática) precisam saber o idioma.
    useEffect(() => {
        document.documentElement.lang = lang === 'pt' ? 'pt-BR' : lang;
    }, [lang]);

    useAutoRefresh(isAutoUpdateEnabled, weatherData !== null);

    // Se o usuário liberar a localização nas configurações do navegador com o app aberto, usa na hora.
    const permission = useGeolocationPermission();
    const previousPermission = useRef(permission);
    useEffect(() => {
        const previous = previousPermission.current;
        previousPermission.current = permission;
        if (previous === 'denied' && permission === 'granted') void locateUser({ interactive: true });
    }, [permission, locateUser]);

    const handleSubmit = async () => {
        const result = await searchCity(query);
        setValidation(result.message ?? null);
    };

    const handleQueryChange = (value: string) => {
        setQuery(value);
        if (validation) setValidation(null);
    };

    const handleLocate = useCallback(() => {
        setQuery('');
        setValidation(null);
        void locateUser({ interactive: true });
    }, [locateUser]);

    const handleSelectHistory = (entry: HistoryEntry) => {
        setShowHistory(false);
        setQuery(entry.name);
        setValidation(null);
        void openHistoryEntry(entry);
    };

    const handleVoiceResult = useCallback(
        (transcript: string) => {
            const cleaned = cleanSpokenQuery(transcript);
            setQuery(cleaned);
            setShowVoice(false);
            void searchCity(cleaned).then((result) => setValidation(result.message ?? null));
        },
        [searchCity],
    );

    const { transcript, isListening, error: voiceError, startListening, cancelListening } = useVoiceSearch({
        onResult: handleVoiceResult,
    });

    const openVoice = () => {
        setShowVoice(true);
        startListening();
    };
    const closeVoice = () => {
        cancelListening();
        setShowVoice(false);
    };

    const handleRetry = () => {
        if (weatherData) void refresh();
        else void locateUser({ interactive: false });
    };

    const bootstrapping = weatherData === null && error === null;

    return (
        <div className={`app theme-${visualTheme}`}>
            <BackgroundPhoto url={backgroundImage?.url ?? null} />
            <div className="app__scrim" aria-hidden="true" />

            <div className="app__shell">
                <a className="skip-link" href="#conteudo">{t('app.skip')}</a>

                <SearchBar
                    value={query}
                    onChange={handleQueryChange}
                    onSubmit={() => void handleSubmit()}
                    onVoice={openVoice}
                    onLocate={handleLocate}
                    onOpenHistory={() => setShowHistory(true)}
                    onOpenSettings={() => setShowConfig(true)}
                    locating={locating}
                    busy={loading}
                    validationMessage={validation}
                    suggestions={searchHistory.map((entry) => entry.name)}
                />

                <div className="notices">
                    {!online && <Notice tone="info" message={t('app.offline')} />}
                    {locationNotice && (
                        <Notice
                            tone={locationNotice.tone}
                            message={locationNotice.message}
                            action={locationNotice.action && { label: locationNotice.action.label, onClick: handleLocate }}
                            onDismiss={dismissNotice}
                        />
                    )}
                    {error && weatherData && (
                        <Notice
                            tone="error"
                            message={error}
                            action={{ label: t('common.retry'), onClick: handleRetry }}
                            onDismiss={dismissError}
                        />
                    )}
                </div>

                <main id="conteudo" className="dashboard" aria-busy={loading || locating}>
                    {bootstrapping && (
                        <DashboardSkeleton message={locating ? t('app.loading.locating') : t('app.loading.weather')} />
                    )}

                    {!weatherData && error && (
                        <ErrorState message={error} onRetry={handleRetry} onLocate={handleLocate} />
                    )}

                    {weatherData && (
                        <motion.div
                            // Uma nova cidade reinicia a animação de entrada; atualizações do mesmo local não.
                            key={`${weatherData.coord.lat},${weatherData.coord.lon}`}
                            className="grid"
                            initial={{ opacity: 0, y: 14 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.45, ease: 'easeOut' }}
                        >
                            {(alerts.length > 0 || hourlyForecast.length > 0) && (
                                <div className="cell cell--alerts">
                                    <AlertsPanel
                                        weather={weatherData}
                                        hourly={hourlyForecast}
                                        air={airQuality}
                                        official={alerts}
                                    />
                                </div>
                            )}
                            <div className="cell cell--hero">
                                <CurrentWeather
                                    data={weatherData}
                                    source={source}
                                    range={getTodayRange(weatherData, dailyForecast)}
                                />
                            </div>
                            <div className="cell cell--hourly">
                                <HourlyForecast data={hourlyForecast} timezone={weatherData.timezone} />
                            </div>
                            <div className="cell cell--details">
                                <WeatherDetails data={weatherData} />
                            </div>
                            <div className="cell cell--daily">
                                <DailyForecast
                                    data={dailyForecast}
                                    timezone={weatherData.timezone}
                                    now={Math.floor(nowMs / 1000)}
                                />
                            </div>
                            <div className="cell cell--chart">
                                <LazyOnView fallback={<CardSkeleton className="skeleton--tall" />}>
                                    <TemperatureChart
                                        data={hourlyForecast}
                                        timezone={weatherData.timezone}
                                        visualTheme={visualTheme}
                                    />
                                </LazyOnView>
                            </div>
                            <div className="cell cell--air">
                                <AirQuality data={airQuality} />
                            </div>
                            <div className="cell cell--solar">
                                <SolarCycle
                                    sunrise={weatherData.sys.sunrise}
                                    sunset={weatherData.sys.sunset}
                                    timezone={weatherData.timezone}
                                />
                            </div>
                            <div className="cell cell--moon">
                                <MoonPhase latitude={weatherData.coord.lat} />
                            </div>
                            <div className="cell cell--map">
                                <LazyOnView fallback={<CardSkeleton className="skeleton--map" />}>
                                    <InteractiveMap
                                        lat={weatherData.coord.lat}
                                        lon={weatherData.coord.lon}
                                        name={weatherData.name}
                                    />
                                </LazyOnView>
                            </div>
                        </motion.div>
                    )}
                </main>

                <AppFooter
                    image={backgroundImage}
                    lastUpdated={lastUpdated}
                    refreshing={loading && weatherData !== null}
                    online={online}
                    onRefresh={() => void refresh()}
                />
            </div>

            <HistoryModal
                show={showHistory}
                handleClose={() => setShowHistory(false)}
                history={searchHistory}
                onClearHistory={clearHistory}
                onSelect={handleSelectHistory}
                onRemove={removeFromHistory}
            />
            <ConfigModal show={showConfig} handleClose={() => setShowConfig(false)} />
            <VoiceSearchModal
                show={showVoice}
                onHide={closeVoice}
                transcript={transcript}
                isListening={isListening}
                error={voiceError}
                onRetry={startListening}
            />
        </div>
    );
};

export default WeatherApp;
