import { listAccounts } from '../models/account.js';
import { computeAccountBalance } from '../models/transaction.js';
import { fmtMoney, escapeHtml } from '../ui/format.js';

const ROLE_LABEL = {
  daily: 'Повседневный',
  pillow: 'Подушка',
  retirement: 'На старость',
  debt: 'Долг',
  other: 'Прочее',
};

export async function renderHome(container) {
  const accounts = await listAccounts();

  const withBalances = await Promise.all(
    accounts.map(async (a) => ({
      account: a,
      balance: await computeAccountBalance(a.id, a),
    }))
  );

  const total = withBalances
    .filter((x) => x.account.includeInBalance)
    .reduce((sum, x) => sum + x.balance, 0);

  const listHtml = withBalances.length === 0
    ? '<p class="muted">Нет счетов.</p>'
    : withBalances.map(({ account, balance }) => `
      <div class="account">
        <div>
          <div class="account-name">${escapeHtml(account.name)}</div>
          <div class="account-role">${escapeHtml(ROLE_LABEL[account.role] || '')}</div>
        </div>
        <div class="account-balance">${fmtMoney(balance)}</div>
      </div>
    `).join('');

  container.innerHTML = `
    <header class="top"><h1>Главная</h1></header>

    <section class="card capital">
      <div class="label">Чистый капитал</div>
      <div class="value">${fmtMoney(total)}</div>
    </section>

    <section class="accounts">
      <h2>Счета</h2>
      ${listHtml}
    </section>

    <nav class="bottom-nav">
      <a href="#/home" class="active">Главная</a>
      <a href="#/transactions">Операции</a>
      <a href="#/settings">Настройки</a>
    </nav>
  `;
}
