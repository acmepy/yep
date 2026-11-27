import { decode, exercise, invalid } from './helpers.js';

const aliases = new Map([
  ['true', true], ['1', true], ['yes', true], ['y', true],
  ['si', true], ['sí', true], ['s', true], ['on', true],
  ['false', false], ['0', false], ['no', false], ['n', false], ['off', false]
]);

export async function fuzz(data) {
  const value = decode(data);
  const key = typeof value === 'string' ? value.trim().toLowerCase() : undefined;
  const expected = typeof value === 'boolean' ? value : aliases.has(key) ? aliases.get(key) : invalid;
  await exercise('boolean', value, expected);
}
