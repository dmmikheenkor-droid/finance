import { openDB } from './db/index.js';
import { listAccounts } from './models/account.js';
import { renderHome } from './views/home.js';
import { renderOnboarding } from './views/onboarding.js';

const app = document.getElementById('app');

async function main() {
  try {
    await openDB();
    setupGlobalErrors();
    registerSW();
    noteStandaloneMode();
    window.addEventListener('hashchange', route);

    const accounts = await listAccounts();
    if (accounts.length === 0) {
      renderOnboarding(app, () => route());
    } else {
      await route();
    }
  } catch (e) {
    showError(e);
  }
}

async function route() {
  const hash = window.location.hash || '#/home';
  if (hash === '#/transactions') { renderStub('Операции'); return; }
  if (hash === '#/settings') { renderStub('Настройки'); return; }
  await renderHome(app);
}

function renderStub(title) {
  app.innerHTML = `
    <header class="top"><h1>${title}</h1></header>
    <div class="card"><p class="muted">Появится в следующем обновлении.</p></div>
    <nav class="bottom-nav">
      <a href="#/home">Главная</a>
      <a href="#/transactions">Операции</a>
      <a href="#/settings">Настройки</a>
    </nav>
  `;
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
