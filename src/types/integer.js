export const name = 'integer';

const INTEGER_PATTERN = /^[+-]?\d+$/;

export function normalizeValue(value) {
  if (typeof value !== 'string') return value;

  const normalized = value.trim();
  if (!INTEGER_PATTERN.test(normalized)) return value;

  const numericValue = Number(normalized);
  return Number.isSafeInteger(numericValue) ? numericValue : value;
}

export function isValidType(value) {
  return Number.isInteger(value);
}
