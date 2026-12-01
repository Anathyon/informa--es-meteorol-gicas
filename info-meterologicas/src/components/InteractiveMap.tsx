 import React, { useState } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet';
import type { IconType } from 'react-icons';
import { BsCloudRain, BsMap, BsSpeedometer2, BsThermometerHalf, BsWind } from 'react-icons/bs';

// O CSS e as imagens do Leaflet ficam neste módulo: só são baixados junto com o mapa.
import 'leaflet/dist/leaflet.css';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

import { useI18n } from '../i18n/useI18n';
import type { MessageKey } from '../i18n/translate';
import MapController from './MapController';

type MapLayerId = 'none' | 'temp' | 'precipitation' | 'pressure' | 'wind';

interface MapLayer {
    id: MapLayerId;
    label: MessageKey;
    /** Código da camada de tiles da OpenWeatherMap. */
    code?: string;
    icon: IconType;
}

const LAYERS: MapLayer[] = [
    { id: 'none', label: 'map.layer.none', icon: BsMap },
    { id: 'temp', label: 'map.layer.temp', code: 'temp_new', icon: BsThermometerHalf },
    { id: 'precipitation', label: 'map.layer.precipitation', code: 'precipitation_new', icon: BsCloudRain },
    { id: 'pressure', label: 'map.layer.pressure', code: 'pressure_new', icon: BsSpeedometer2 },
    { id: 'wind', label: 'map.layer.wind', code: 'wind_new', icon: BsWind },
];

// Ícone do marcador empacotado pelo Vite. Substitui o antigo remendo que apagava
// `_getIconUrl` do Leaflet e buscava as imagens em um CDN externo.
const markerPin = L.icon({
    iconUrl: markerIcon,
    iconRetinaUrl: markerIcon2x,
    shadowUrl: markerShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41],
});

interface InteractiveMapProps {
    lat: number;
    lon: number;
    /** Nome do local, exibido no marcador. */
    name?: string;
}

/** Mapa do local com camadas meteorológicas da OpenWeatherMap. */
const InteractiveMap: React.FC<InteractiveMapProps> = ({ lat, lon, name }) => {
    const { t } = useI18n();
    const [layerId, setLayerId] = useState<MapLayerId>('none');
    const layer = LAYERS.find((item) => item.id === layerId);

    return (
        <section className="panel map" aria-labelledby="map-title">
            <div className="map__header">
                <h2 id="map-title" className="panel__title">{t('map.title')}</h2>

                <div className="segmented" role="radiogroup" aria-label={t('map.layers')}>
                    {LAYERS.map((item) => (
                        <label key={item.id} className="segmented__option">
                            <input
                                type="radio"
                                name="map-layer"
                                value={item.id}
                                checked={item.id === layerId}
                                onChange={() => setLayerId(item.id)}
                            />
                            <span>
                                <item.icon aria-hidden="true" /> {t(item.label)}
                            </span>
                        </label>
                    ))}
                </div>
            </div>

            <div className="map__canvas">
                <MapContainer center={[lat, lon]} zoom={7} scrollWheelZoom={false}>
                    <MapController lat={lat} lon={lon} />

                    <TileLayer
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />

                    {layer?.code && (
                        <TileLayer
                            key={layer.id}
                            // Os tiles passam pelo proxy serverless: a chave não vai para o navegador.
                            url={`/api/proxy?service=tile&layer=${layer.code}&z={z}&x={x}&y={y}`}
                            attribution='&copy; <a href="https://openweathermap.org">OpenWeatherMap</a>'
                            opacity={0.65}
                        />
                    )}

                    <Marker position={[lat, lon]} icon={markerPin}>
                        <Popup>{name || t('map.defaultPopup')}</Popup>
                    </Marker>
                </MapContainer>
            </div>
        </section>
    );
};

export default InteractiveMap;
