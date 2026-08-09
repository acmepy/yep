export const name = 'boolean';

const TRUE_VALUES = new Set(['true', '1', 'yes', 'y', 'si', 'sí', 'on', 'S']);
const FALSE_VALUES = new Set(['false', '0', 'no', 'n', 'off', 'N']);

export function normalizeValue(value) {
  if (typeof value !== 'string') return value;

  const normalized = value.trim().toLowerCase();
  if (TRUE_VALUES.has(normalized)) return true;
  if (FALSE_VALUES.has(normalized)) return false;
  return value;
}

export function isValidType(value) {
  return typeof value === 'boolean';
}
