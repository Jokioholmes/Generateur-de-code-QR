import { CONTENT_TYPES } from './qr-utils.js';

// La clé et la forme des éléments restent celles des versions déjà installées.
export const STORAGE_KEY = 'qr-atelier-history-v1';
export const MAX_ITEMS = 50;
export const WARN_AT = 45;

function isValid(item) {
  return Boolean(item
    && typeof item.id === 'string'
    && CONTENT_TYPES[item.type]
    && typeof item.payload === 'string'
    && item.payload.length > 0
    && item.payload.length <= 4096
    && item.values && typeof item.values === 'object'
    && item.options && typeof item.options === 'object');
}

export function loadHistory(storage) {
  try {
    const parsed = JSON.parse((storage ?? localStorage).getItem(STORAGE_KEY) || '[]');
    return Array.isArray(parsed) ? parsed.filter(isValid).slice(0, MAX_ITEMS) : [];
  } catch {
    return [];
  }
}

export function saveHistory(items, storage) {
  try {
    (storage ?? localStorage).setItem(STORAGE_KEY, JSON.stringify(items));
    return true;
  } catch {
    return false;
  }
}

export function addItem(items, item) {
  const isDuplicate = items.some((saved) => saved.payload === item.payload
    && saved.type === item.type
    && JSON.stringify(saved.options) === JSON.stringify(item.options));
  if (isDuplicate) return { items, status: 'duplicate' };
  // Refuser plutôt que supprimer en silence le plus ancien.
  if (items.length >= MAX_ITEMS) return { items, status: 'full' };
  return { items: [item, ...items], status: 'added' };
}
