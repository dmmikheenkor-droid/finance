import { openDB } from '../db/index.js';
import { newId } from '../ui/format.js';

const STORE = 'categories';

const DEFAULTS = [
  { name: 'Продукты', type: 'expense', mandatory: true },
  { name: 'Жильё и ЖКХ', type: 'expense', mandatory: true },
  { name: 'Транспорт', type: 'expense', mandatory: true },
  { name: 'Здоровье', type: 'expense', mandatory: false },
  { name: 'Кафе и рестораны', type: 'expense', mandatory: false },
  { name: 'Развлечения', type: 'expense', mandatory: false },
  { name: 'Одежда', type: 'expense', mandatory: false },
  { name: 'Связь и интернет', type: 'expense', mandatory: true },
  { name: 'Кредиты и долги', type: 'expense', mandatory: true },
  { name: 'Прочее (расход)', type: 'expense', mandatory: false },
  { name: 'Зарплата', type: 'income', mandatory: false },
  { name: 'Прочий доход', type: 'income', mandatory: false },
];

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

export async function listCategories({ includeArchived = false, type = null } = {}) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE, 'readonly').objectStore(STORE).getAll();
    req.onsuccess = () => {
      let items = req.result.filter((c) => !c.deletedAt);
      if (!includeArchived) items = items.filter((c) => !c.archived);
      if (type) items = items.filter((c) => c.type === type);
      items.sort((a, b) => (a.type.localeCompare(b.type) || a.name.localeCompare(b.name)));
      resolve(items);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function ensureDefaultCategories() {
  const existing = await listCategories();
  if (existing.length > 0) return existing;
  const created = [];
  for (const d of DEFAULTS) {
    created.push(await createCategory(d));
  }
  return created;
}
