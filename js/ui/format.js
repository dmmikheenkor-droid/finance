export function isHideAmounts() {
  return localStorage.getItem('hideAmounts') === '1';
}

export function setHideAmountsLocal(v) {
  localStorage.setItem('hideAmounts', v ? '1' : '0');
}

export function fmtMoney(kopecks) {
  if (isHideAmounts()) return '••• ₽';
  const rub = (kopecks || 0) / 100;
  return new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    maximumFractionDigits: 2,
  }).format(rub);
}

export function parseMoneyRub(str) {
  if (str == null || str === '') return 0;
  const cleaned = String(str)
    .replace(/\s|\u00a0/g, '')
    .replace(',', '.')
    .replace(/[^\d.\-]/g, '');
  const n = parseFloat(cleaned);
  if (isNaN(n)) return 0;
  return Math.round(n * 100);
}

export function fmtDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleDateString('ru-RU', {
    day: '2-digit', month: '2-digit', year: 'numeric',
  });
}

export function newId() {
  return crypto.randomUUID();
}

export function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}
