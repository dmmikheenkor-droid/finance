import { openDB } from '../db/index.js';
import { newId } from '../ui/format.js';

const STORE = 'transactions';

export async function createTransaction(data) {
  const now = new Date().toISOString();
  const tx = {
    id: newId(),
    type: data.type,
    amount: data.amount,
    accountId: data.accountId,
    toAccountId: data.type === 'transfer' ? data.toAccountId : null,
    categoryId: data.type === 'transfer' ? null : (data.categoryId || null),
    subcategoryId: data.subcategoryId || null,
    date: data.date || new Date().toISOString().slice(0, 10),
    comment: String(data.comment || ''),
    tags: data.tags || [],
    source: data.source || 'manual',
    externalId: data.externalId || null,
    importLogId: data.importLogId || null,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };
  const db = await openDB();
  await new Promise((resolve, reject) => {
    const t = db.transaction(STORE, 'readwrite');
    t.objectStore(STORE).add(tx);
    t.oncomplete = resolve;
    t.onerror = () => reject(t.error);
  });
  return tx;
}

export async function listTransactions(filter = {}) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, 'readonly');
    const req = t.objectStore(STORE).getAll();
    req.onsuccess = () => {
      let items = req.result.filter((x) => !x.deletedAt);
      if (filter.accountId) items = items.filter((x) => x.accountId === filter.accountId);
      if (filter.toAccountId) items = items.filter((x) => x.toAccountId === filter.toAccountId);
      if (filter.type) items = items.filter((x) => x.type === filter.type);
      if (filter.from) items = items.filter((x) => x.date >= filter.from);
      if (filter.to) items = items.filter((x) => x.date <= filter.to);
      items.sort((a, b) =>
        b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)
      );
      resolve(items);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function deleteTransaction(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, 'readwrite');
    const store = t.objectStore(STORE);
    const req = store.get(id);
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      const existing = req.result;
      if (!existing) return resolve();
      existing.deletedAt = new Date().toISOString();
      existing.updatedAt = existing.deletedAt;
      store.put(existing);
      t.oncomplete = () => resolve();
    };
  });
}

export async function computeAccountBalance(accountId, account) {
  let balance = account?.initialBalance || 0;
  const own = await listTransactions({ accountId });
  for (const t of own) {
    if (t.type === 'income') balance += t.amount;
    else if (t.type === 'expense') balance -= t.amount;
    else if (t.type === 'transfer') balance -= t.amount;
  }
  const incoming = await listTransactions({ toAccountId: accountId });
  for (const t of incoming) {
    if (t.type === 'transfer') balance += t.amount;
  }
  return balance;
}
