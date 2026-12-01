import { useEffect, useState } from 'react';
import { watchGeolocationPermission, type GeolocationPermission } from '../services/geolocation';

/** Estado atual da permissão de localização, atualizado quando o usuário a altera. */
export function useGeolocationPermission(): GeolocationPermission {
    const [permission, setPermission] = useState<GeolocationPermission>('unknown');
    useEffect(() => watchGeolocationPermission(setPermission), []);
    return permission;
}
