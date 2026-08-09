export const name = 'number';

const NUMBER_PATTERN = /^[+-]?(?:(?:\d+\.?\d*)|(?:\.\d+))(?:e[+-]?\d+)?$/i;

export function normalizeValue(value) {
  if (typeof value !== 'string') return value;

  const normalized = value.trim();
  if (!NUMBER_PATTERN.test(normalized)) return value;

  const numericValue = Number(normalized);
  return Number.isFinite(numericValue) ? numericValue : value;
}

export function isValidType(value) {
  return typeof value === 'number' && !Number.isNaN(value);
}
