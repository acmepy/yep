import { decode, exercise, numberExpected } from './helpers.js';

export async function fuzz(data) {
  const value = decode(data);
  await exercise('number', value, numberExpected(value));
}
