import { openDB } from '../db/index.js';
import { newId } from '../ui/format.js';

const STORE = 'categories';

export async function createCategory(data) {
  const now = new Date().toISOString();
  const cat = {
    id: newId(),
    name: String(data.name || 'Категория').trim(),
    parentId: data.parentId ?? null,
    type: data.type === 'income' ? 'income' : 'expense',
    mandatory: !!data.mandatory,
    icon: data.icon || '',
    color: data.color || '',
    sortOrder: data.sortOrder ?? 0,
    archived: false,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };
  const db = await openDB();
  await new Promise((resolve, reject) => {
    const t = db.transaction(STORE, 'readwrite');
    t.objectStore(STORE).add(cat);
    t.oncomplete = resolve;
    t.onerror = () => reject(t.error);
  });
  return cat;
}

export async function listCategories({ includeArchived = false } = {}) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE, 'readonly').objectStore(STORE).getAll();
    req.onsuccess = () => {
      let items = req.result.filter((c) => !c.deletedAt);
      if (!includeArchived) items = items.filter((c) => !c.archived);
      resolve(items);
    };
    req.onerror = () => reject(req.error);
  });
}
