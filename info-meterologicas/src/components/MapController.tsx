import { useEffect } from 'react';
import { useMap } from 'react-leaflet';

interface MapControllerProps {
    lat: number;
    lon: number;
}

/**
 * Mantém o mapa sincronizado com o local pesquisado e com o tamanho do contêiner.
 */
const MapController: React.FC<MapControllerProps> = ({ lat, lon }) => {
    const map = useMap();

    // Move o mapa (com animação suave) sempre que o local muda.
    useEffect(() => {
        map.flyTo([lat, lon], map.getZoom(), { duration: 1.2 });
    }, [map, lat, lon]);

    // O Leaflet não percebe sozinho que o contêiner mudou de tamanho (girar o celular,
    // redimensionar a janela, carregar de forma preguiçosa) e deixaria faixas cinzas.
    useEffect(() => {
        if (typeof ResizeObserver === 'undefined') return;
        const observer = new ResizeObserver(() => map.invalidateSize());
        observer.observe(map.getContainer());
        return () => observer.disconnect();
    }, [map]);

    return null;
};

export default MapController;
