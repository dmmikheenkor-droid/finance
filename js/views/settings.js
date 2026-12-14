import { listAccounts, createAccount } from '../models/account.js';
import { listCategories, createCategory, ensureDefaultCategories } from '../models/category.js';
import { getSetting, setSetting } from '../models/settings.js';
import { isHideAmounts, setHideAmountsLocal, parseMoneyRub, escapeHtml } from '../ui/format.js';
import { isPinEnabled, setPin, disablePin, verifyPin } from '../services/pin.js';
import { exportBackup, importBackupFile } from '../services/backup.js';

export async function renderSettings(container) {
  const accounts = await listAccounts();
  const categories = await ensureDefaultCategories();
  const pinOn = await isPinEnabled();
  const hide = isHideAmounts();

  let persisted = false;
  if (navigator.storage && navigator.storage.persisted) {
    try { persisted = await navigator.storage.persisted(); } catch {}
  }

  const accHtml = accounts.map((a) => `
    <div class="account">
      <div>
        <div class="account-name">${escapeHtml(a.name)}</div>
        <div class="account-role">${escapeHtml(a.type)} · ${escapeHtml(a.role)}</div>
      </div>
    </div>
  `).join('') || '<p class="muted">Нет счетов.</p>';

  const catHtml = categories.map((c) => `
    <div class="account">
      <div>
        <div class="account-name">${escapeHtml(c.name)}</div>
        <div class="account-role">${c.type === 'income' ? 'Доход' : 'Расход'}${c.mandatory ? ' · обязательная' : ''}</div>
      </div>
    </div>
  `).join('') || '<p class="muted">Нет категорий.</p>';

  container.innerHTML = `
    <header class="top"><h1>Настройки</h1></header>

    <div class="card">
      <h3>Безопасность и вид</h3>
      <label class="toggle-row">
        <span>Скрывать суммы</span>
        <input type="checkbox" id="hide-amounts" ${hide ? 'checked' : ''}>
      </label>
      <div class="pin-box">
        ${pinOn
          ? `<button id="pin-disable" class="btn-secondary">Отключить PIN</button>`
          : `<form id="pin-set-form" class="inline-form">
               <input name="pin" type="password" inputmode="numeric" placeholder="Новый PIN" required>
               <button type="submit">Включить PIN</button>
             </form>`}
      </div>
      <p class="muted" style="font-size:12px;margin-top:8px">
        Постоянное хранилище: ${persisted ? 'да ✓' : 'нет (Safari может очистить)'}
      </p>
    </div>

    <div class="card">
      <h3>Счета</h3>
      ${accHtml}
      <form id="add-acc-form" class="inline-form" style="margin-top:12px">
        <input name="name" placeholder="Название счёта" required>
        <select name="type">
          <option value="debit">Дебетовая карта</option>
          <option value="cash">Наличные</option>
          <option value="savings">Накопительный</option>
          <option value="creditCard">Кредитная карта</option>
          <option value="broker">Брокерский</option>
          <option value="iis">ИИС</option>
          <option value="investPocket">Инвесткопилка</option>
          <option value="deposit">Вклад</option>
          <option value="other">Прочее</option>
        </select>
        <select name="role">
          <option value="daily">Повседневный</option>
          <option value="pillow">Подушка</option>
          <option value="retirement">На старость</option>
          <option value="debt">Долг</option>
          <option value="other">Прочее</option>
        </select>
        <input name="initialBalance" inputmode="decimal" placeholder="Остаток, ₽">
        <button type="submit">Добавить счёт</button>
      </form>
    </div>

    <div class="card">
      <h3>Категории</h3>
      ${catHtml}
      <form id="add-cat-form" class="inline-form" style="margin-top:12px">
        <input name="name" placeholder="Название категории" required>
        <select name="type">
          <option value="expense">Расход</option>
          <option value="income">Доход</option>
        </select>
        <label class="toggle-row" style="margin:0">
          <span>Обязательная</span>
          <input type="checkbox" name="mandatory">
        </label>
        <button type="submit">Добавить категорию</button>
      </form>
    </div>

    <div class="card">
      <h3>Бэкап</h3>
      <button id="btn-export" class="btn-secondary">Экспорт JSON</button>
      <label class="btn-secondary" style="margin-top:8px;display:block;text-align:center;cursor:pointer">
        Импорт JSON
        <input type="file" id="btn-import" accept="application/json" style="display:none">
      </label>
    </div>

    <nav class="bottom-nav">
      <a href="#/home">Главная</a>
      <a href="#/transactions">Операции</a>
      <a href="#/settings" class="active">Настройки</a>
    </nav>
  `;

  // Скрытие сумм
  container.querySelector('#hide-amounts').addEventListener('change', async (e) => {
    const v = e.target.checked;
    setHideAmountsLocal(v);
    await setSetting('hideAmounts', v);
    location.reload();
  });

  // PIN
  const pinSetForm = container.querySelector('#pin-set-form');
  if (pinSetForm) {
    pinSetForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const pin = new FormData(e.target).get('pin');
      if (!/^\d{4,8}$/.test(pin)) { alert('PIN: 4–8 цифр'); return; }
      await setPin(pin);
      await renderSettings(container);
    });
  }
  const pinDisableBtn = container.querySelector('#pin-disable');
  if (pinDisableBtn) {
    pinDisableBtn.addEventListener('click', async () => {
      const pin = prompt('Введите текущий PIN для отключения');
      if (!pin) return;
      const ok = await verifyPin(pin);
      if (!ok) { alert('Неверный PIN'); return; }
      await disablePin();
      await renderSettings(container);
    });
  }

  // Добавить счёт
  container.querySelector('#add-acc-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    await createAccount({
      name: fd.get('name'),
      type: fd.get('type'),
      role: fd.get('role'),
      initialBalance: parseMoneyRub(fd.get('initialBalance')),
    });
    await renderSettings(container);
  });

  // Добавить категорию
  container.querySelector('#add-cat-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    await createCategory({
      name: fd.get('name'),
      type: fd.get('type'),
      mandatory: fd.get('mandatory') === 'on',
    });
    await renderSettings(container);
  });

  // Бэкап
  container.querySelector('#btn-export').addEventListener('click', exportBackup);
  container.querySelector('#btn-import').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const done = await importBackupFile(file);
      if (done) {
        alert('Импорт выполнен. Приложение будет перезагружено.');
        location.reload();
      }
    } catch (err) {
      alert('Ошибка импорта: ' + err.message);
    }
  });
}
