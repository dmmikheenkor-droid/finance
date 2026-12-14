import { listAccounts } from '../models/account.js';
import {
  createTransaction, listTransactions, deleteTransaction,
} from '../models/transaction.js';
import { listCategories, ensureDefaultCategories } from '../models/category.js';
import { fmtMoney, parseMoneyRub, fmtDate, escapeHtml } from '../ui/format.js';

export async function renderTransactions(container) {
  await ensureDefaultCategories();
  const accounts = await listAccounts();
  const categories = await listCategories();
  const txs = await listTransactions();

  if (accounts.length === 0) {
    container.innerHTML = `
      <header class="top"><h1>Операции</h1></header>
      <div class="card"><p class="muted">Сначала добавьте счёт в настройках.</p></div>
      ${navHtml('#/transactions')}
    `;
    return;
  }

  const accMap = Object.fromEntries(accounts.map((a) => [a.id, a]));
  const catMap = Object.fromEntries(categories.map((c) => [c.id, c]));

  const listHtml = txs.length === 0
    ? '<p class="muted">Пока нет операций.</p>'
    : txs.map((t) => {
        const acc = accMap[t.accountId];
        const toAcc = t.toAccountId ? accMap[t.toAccountId] : null;
        const cat = t.categoryId ? catMap[t.categoryId] : null;
        let title = '';
        if (t.type === 'transfer') {
          title = `Перевод: ${acc?.name || '?'} → ${toAcc?.name || '?'}`;
        } else {
          title = `${cat?.name || (t.type === 'income' ? 'Доход' : 'Расход')} · ${acc?.name || '?'}`;
        }
        const sign = t.type === 'income' ? '+' : t.type === 'expense' ? '−' : '';
        return `
          <div class="account">
            <div>
              <div class="account-name">${escapeHtml(title)}</div>
              <div class="account-role">${fmtDate(t.date)}${t.comment ? ' · ' + escapeHtml(t.comment) : ''}</div>
            </div>
            <div style="display:flex;align-items:center;gap:8px">
              <div class="account-balance">${sign}${fmtMoney(t.amount)}</div>
              <button class="btn-mini" data-del="${t.id}">×</button>
            </div>
          </div>
        `;
      }).join('');

  const accountOptions = accounts.map((a) =>
    `<option value="${a.id}">${escapeHtml(a.name)}</option>`).join('');
  const expenseCats = categories.filter((c) => c.type === 'expense')
    .map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
  const incomeCats = categories.filter((c) => c.type === 'income')
    .map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');

  container.innerHTML = `
    <header class="top"><h1>Операции</h1></header>

    <div class="card">
      <form id="tx-form">
        <div class="form-row">
          <label>Тип
            <select name="type" id="tx-type">
              <option value="expense">Расход</option>
              <option value="income">Доход</option>
              <option value="transfer">Перевод</option>
            </select>
          </label>
          <label>Сумма, ₽
            <input name="amount" inputmode="decimal" required placeholder="0,00">
          </label>
        </div>
        <div class="form-row">
          <label>Счёт
            <select name="accountId">${accountOptions}</select>
          </label>
          <label id="to-acc-wrap" style="display:none">Куда
            <select name="toAccountId">${accountOptions}</select>
          </label>
        </div>
        <div class="form-row">
          <label id="cat-wrap">Категория
            <select name="categoryId" id="tx-cat">
              <optgroup label="Расходы">${expenseCats}</optgroup>
              <optgroup label="Доходы">${incomeCats}</optgroup>
            </select>
          </label>
          <label>Дата
            <input name="date" type="date" value="${new Date().toISOString().slice(0, 10)}">
          </label>
        </div>
        <label>Комментарий
          <input name="comment" placeholder="необязательно">
        </label>
        <button type="submit">Добавить операцию</button>
      </form>
    </div>

    <h2 class="section-title">История</h2>
    ${listHtml}

    ${navHtml('#/transactions')}
  `;

  const typeSel = container.querySelector('#tx-type');
  const toWrap = container.querySelector('#to-acc-wrap');
  const catWrap = container.querySelector('#cat-wrap');
  typeSel.addEventListener('change', () => {
    const isTransfer = typeSel.value === 'transfer';
    toWrap.style.display = isTransfer ? '' : 'none';
    catWrap.style.display = isTransfer ? 'none' : '';
  });

  container.querySelector('#tx-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const type = fd.get('type');
    const amount = parseMoneyRub(fd.get('amount'));
    if (amount <= 0) return;
    await createTransaction({
      type,
      amount,
      accountId: fd.get('accountId'),
      toAccountId: type === 'transfer' ? fd.get('toAccountId') : null,
      categoryId: type === 'transfer' ? null : fd.get('categoryId'),
      date: fd.get('date'),
      comment: fd.get('comment'),
    });
    await renderTransactions(container);
  });

  container.querySelectorAll('[data-del]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!confirm('Удалить операцию?')) return;
      await deleteTransaction(btn.dataset.del);
      await renderTransactions(container);
    });
  });
}

function navHtml(active) {
  return `
    <nav class="bottom-nav">
      <a href="#/home" class="${active === '#/home' ? 'active' : ''}">Главная</a>
      <a href="#/transactions" class="${active === '#/transactions' ? 'active' : ''}">Операции</a>
      <a href="#/settings" class="${active === '#/settings' ? 'active' : ''}">Настройки</a>
    </nav>
  `;
}
