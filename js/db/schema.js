export const DB_NAME = 'finance_pwa';
export const DB_VERSION = 1;

export const STORES = {
  accounts: {
    keyPath: 'id',
    indexes: [
      { name: 'role',     keyPath: 'role' },
      { name: 'type',     keyPath: 'type' },
      { name: 'archived', keyPath: 'archived' },
    ],
  },
  categories: {
    keyPath: 'id',
    indexes: [
      { name: 'parentId', keyPath: 'parentId' },
      { name: 'type',     keyPath: 'type' },
      { name: 'archived', keyPath: 'archived' },
    ],
  },
  transactions: {
    keyPath: 'id',
    indexes: [
      { name: 'date',       keyPath: 'date' },
      { name: 'accountId',  keyPath: 'accountId' },
      { name: 'categoryId', keyPath: 'categoryId' },
      { name: 'type',       keyPath: 'type' },
      { name: 'externalId', keyPath: 'externalId' },
    ],
  },
  settings: { keyPath: 'key', indexes: [] },
};
