import { tx, openDB } from '../db/index.js';
import { newId } from '../ui/format.js';

const STORE = 'accounts';

export async function createAccount(data) {
  const now = new Date().toISOString();
  const account = {
    id: newId(),
    name: String(data.name || 'Счёт').trim(),
    bank: String(data.bank || '').trim(),
    type: data.type || 'debit',
    role: data.role || 'daily',
    initialBalance: data.initialBalance || 0,
    currency: 'RUB',
    ratePercent: data.ratePercent ?? null,
    icon: data.icon || '',
    color: data.color || '',
    includeInBalance: data.includeInBalance !== false,
    archived: false,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };
  await tx(STORE, 'readwrite', (s) => { s[STORE].add(account); });
  return account;
}

export async function listAccounts({ includeArchived = false } = {}) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, 'readonly');
    const req = t.objectStore(STORE).getAll();
    req.onsuccess = () => {
      let items = req.result.filter((a) => !a.deletedAt);
      if (!includeArchived) items = items.filter((a) => !a.archived);
      items.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      resolve(items);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function getAccount(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE, 'readonly').objectStore(STORE).get(id);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function updateAccount(id, patch) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, 'readwrite');
    const store = t.objectStore(STORE);
    const getReq = store.get(id);
    getReq.onerror = () => reject(getReq.error);
    getReq.onsuccess = () => {
      const existing = getReq.result;
      if (!existing) return reject(new Error('Account not found'));
      const updated = {
        ...existing, ...patch, id,
        updatedAt: new Date().toISOString(),
      };
      store.put(updated);
      t.oncomplete = () => resolve(updated);
    };
  });
}
