import { openDB } from './db/index.js';
import { listAccounts } from './models/account.js';
import { ensureDefaultCategories } from './models/category.js';
import { getSetting } from './models/settings.js';
import { isHideAmounts } from './ui/format.js';
import { renderHome } from './views/home.js';
import { renderOnboarding } from './views/onboarding.js';
import { renderTransactions } from './views/transactions.js';
import { renderSettings } from './views/settings.js';
import { renderPinLock } from './views/pin.js';
import { isPinEnabled } from './services/pin.js';

const app = document.getElementById('app');

async function main() {
  try {
    await openDB();
    setupGlobalErrors();
    registerSW();
    noteStandaloneMode();

    // Восстановить локальный флаг скрытия сумм из IndexedDB
    const hide = await getSetting('hideAmounts', false);
    if (typeof hide === 'boolean') {
      localStorage.setItem('hideAmounts', hide ? '1' : '0');
    }

    if (await isPinEnabled()) {
      renderPinLock(app, () => startRouter());
      return;
    }
    await startRouter();
  } catch (e) {
    showError(e);
  }
}

async function startRouter() {
  window.addEventListener('hashchange', route);
  await route();
}

async function route() {
  const hash = window.location.hash || '#/home';
  if (hash === '#/transactions') {
    await renderTransactions(app);
    return;
  }
  if (hash === '#/settings') {
    await renderSettings(app);
    return;
  }

  const accounts = await listAccounts();
  if (accounts.length === 0) {
    renderOnboarding(app, () => route());
    return;
  }
  await ensureDefaultCategories();
  await renderHome(app);
}

function setupGlobalErrors() {
  window.addEventListener('error', (e) => showError(e.error || e.message));
  window.addEventListener('unhandledrejection', (e) => showError(e.reason));
}

function showError(err) {
  console.error(err);
  app.innerHTML = `
    <div class="error">
      <h2>Ошибка</h2>
      <pre>${String(err?.stack || err?.message || err)}</pre>
      <button onclick="location.reload()">Перезагрузить</button>
    </div>`;
}

function registerSW() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker
      .register('./sw.js', { updateViaCache: 'none' })
      .then((reg) => {
        reg.update();
        setInterval(() => reg.update(), 60 * 1000);
      })
      .catch(console.error);
  }
}

function noteStandaloneMode() {
  const standalone = window.matchMedia('(display-mode: standalone)').matches
    || window.navigator.standalone === true;
  if (!standalone) {
    console.info(
      'Открыто в браузере. Установите на экран «Домой» — ' +
      'это отдельный контейнер данных.'
    );
  }
}

main();
