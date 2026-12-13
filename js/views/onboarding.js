import { createAccount } from '../models/account.js';
import { parseMoneyRub, escapeHtml } from '../ui/format.js';

export function renderOnboarding(container, onDone) {
  container.innerHTML = `
    <div class="onboarding">
      <h1>Добро пожаловать</h1>
      <p class="muted">Добавьте первый счёт. Остальные можно добавить позже.</p>
      <form id="onb-form">
        <label>Название
          <input name="name" required placeholder="Альфа карта">
        </label>
        <label>Банк
          <input name="bank" placeholder="Альфа / ВТБ / Сбер / Наличные">
        </label>
        <label>Тип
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
        </label>
        <label>Роль
          <select name="role">
            <option value="daily">Повседневный</option>
            <option value="pillow">Подушка</option>
            <option value="retirement">На старость</option>
            <option value="debt">Долг</option>
            <option value="other">Прочее</option>
          </select>
        </label>
        <label>Начальный остаток, ₽
          <input name="initialBalance" inputmode="decimal" placeholder="0,00">
        </label>
        <button type="submit">Добавить счёт</button>
        <button type="button" id="skip">Пропустить (добавлю позже)</button>
      </form>
    </div>
  `;

  container.querySelector('#onb-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    await createAccount({
      name: fd.get('name'),
      bank: fd.get('bank'),
      type: fd.get('type'),
      role: fd.get('role'),
      initialBalance: parseMoneyRub(fd.get('initialBalance')),
    });
    onDone();
  });

  container.querySelector('#skip').addEventListener('click', onDone);
}
