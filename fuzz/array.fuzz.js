import { decode, exercise, invalid } from './helpers.js';

export async function fuzz(data) {
  const value = decode(data);
  await exercise('array', value, Array.isArray(value) ? value : invalid);
}
