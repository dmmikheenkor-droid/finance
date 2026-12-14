import { verifyPin } from '../services/pin.js';

export function renderPinLock(container, onUnlock) {
  container.innerHTML = `
    <div class="onboarding">
      <h1>Вход</h1>
      <p class="muted">Введите PIN-код</p>
      <form id="pin-form">
        <label>PIN
          <input name="pin" type="password" inputmode="numeric" required autofocus>
        </label>
        <div id="pin-error" class="muted" style="color:var(--danger)"></div>
        <button type="submit">Войти</button>
      </form>
    </div>
  `;
  container.querySelector('#pin-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const pin = new FormData(e.target).get('pin');
    const ok = await verifyPin(pin);
    if (ok) onUnlock();
    else container.querySelector('#pin-error').textContent = 'Неверный PIN';
  });
}
