import { decode, exercise, invalid } from './helpers.js';

export async function fuzz(data) {
  const value = decode(data);
  const valid = value !== null && typeof value === 'object' && !Array.isArray(value);
  await exercise('object', value, valid ? value : invalid);
}
