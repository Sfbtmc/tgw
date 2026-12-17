import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/cormorant-garamond/600.css';
import '@fontsource/cormorant-garamond/700.css';
import '@fontsource/manrope/400.css';
import '@fontsource/manrope/500.css';
import '@fontsource/manrope/600.css';
import '@fontsource/manrope/700.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import './styles/tokens.css';
import './styles/global.css';
import { App } from './App';
import { registerSW } from 'virtual:pwa-register';

// Определяем, запущено ли приложение в Electron на macOS
if (typeof window !== 'undefined') {
  const isMacElectron = navigator.userAgent.includes('Electron') && navigator.platform.includes('Mac');
  if (isMacElectron) {
    document.documentElement.classList.add('is-mac-electron');
  }
}

if (typeof window !== 'undefined' && !window.tgwDesktop) {
  const hadController = Boolean(navigator.serviceWorker?.controller);
  let reloaded = false;
  navigator.serviceWorker?.addEventListener('controllerchange', () => {
    if (hadController && !reloaded) {
      reloaded = true;
      window.location.reload();
    }
  });
  registerSW({ immediate: true });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
