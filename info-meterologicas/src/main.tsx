import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { detectPreferences } from './i18n/translate';
import { registerServiceWorker } from './pwa/registerServiceWorker';
import { useWeatherStore } from './store/weatherStore';

import '@fontsource-variable/inter/wght.css';
import 'bootstrap/dist/css/bootstrap.min.css';
import './styles/index.css';

// Primeira visita: sugere idioma e unidades a partir do navegador (depois vale a escolha do usuário).
if (!localStorage.getItem('weather-app-storage')) {
  useWeatherStore.setState(detectPreferences(navigator.language))
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Elemento #root não encontrado.');
}

ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

// Em desenvolvimento o cache do service worker atrapalha o hot reload do Vite.
registerServiceWorker({ enabled: import.meta.env.PROD });
