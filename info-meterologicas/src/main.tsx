import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { registerServiceWorker } from './pwa/registerServiceWorker';

import '@fontsource-variable/inter/wght.css';
import 'bootstrap/dist/css/bootstrap.min.css';
import './styles/index.css';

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
