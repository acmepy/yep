import { decode, exercise, invalid } from './helpers.js';

export async function fuzz(data) {
  const value = decode(data);
  await exercise('string', value, typeof value === 'string' ? value : invalid);
}
