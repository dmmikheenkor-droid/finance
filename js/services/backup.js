
async function readAll() {
  const db = await openDB();
  const data = {};
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });

export async function exportBackup() {
  const data = await readAll();
  const payload = {
    meta: {
    },
    data,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `finance-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export async function importBackupFile(file) {
  const text = await file.text();
  let payload;
  try {
    payload = JSON.parse(text);
  } catch {
    throw new Error('Файл не является корректным JSON');
  }
  if (!payload?.meta || payload.meta.format !== 'finance-pwa-backup') {
    throw new Error('Неизвестный формат бэкапа');
  }
  const data = payload.data || {};
  const counts = STORES.map((s) => `${s}: ${(data[s] || []).length}`).join(', ');
  if (!confirm(`Заменить текущие данные?\n\nВ файле: ${counts}`)) {
    return false;
  }
  const db = await openDB();
  await new Promise((resolve, reject) => {
    const t = db.transaction(STORES, 'readwrite');
    for (const name of STORES) {
      const store = t.objectStore(name);
      store.clear();
      for (const item of (data[name] || [])) {
        store.put(item);
      }
    }
    t.oncomplete = resolve;
    t.onerror = () => reject(t.error);
  });

  // синхронизируем локальные флаги
  const hideSetting = (data.settings || []).find((s) => s.key === 'hideAmounts');
  if (hideSetting) setHideAmountsLocal(!!hideSetting.value);

  return true;
}
