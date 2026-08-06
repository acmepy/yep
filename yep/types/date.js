export const name = 'date';

export function isValidType(value) {
  if (value instanceof Date) return !Number.isNaN(value.getTime());
  if (typeof value === 'string' || typeof value === 'number') return !Number.isNaN(new Date(value).getTime());
  return false;
}

export function normalizeValue(value) {
  return typeof value === 'string' || typeof value === 'number' ? new Date(value) : value;
}

