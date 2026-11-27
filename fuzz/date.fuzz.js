import assert from 'node:assert/strict';
import yep from '../src/index.js';
import { ValidationError } from '../src/errors/index.js';
import { decode, exercise, invalid } from './helpers.js';

export async function fuzz(data) {
  const value = decode(data);
  if (typeof value === 'string') {
    // Arbitrary text may be unsupported. Only validation errors are expected;
    // successful conversions must produce a valid, stable Date.
    let result = invalid;
    try {
      result = await yep.date().validate(value);
    } catch (error) {
      if (!(error instanceof ValidationError)) throw error;
    }
    if (result !== invalid) {
      assert.ok(result instanceof Date);
      assert.ok(Number.isFinite(result.getTime()));
    }
    await exercise('date', value, result);
  } else {
    let expected = invalid;
    if (value instanceof Date && Number.isFinite(value.getTime())) expected = value;
    if (Number.isInteger(value) && Math.abs(value) >= 1e12 && Math.abs(value) <= 8.64e15) {
      expected = new Date(value);
    }
    await exercise('date', value, expected);
  }

  // Generate known-valid calendar dates independently of Yep's parser, then
  // verify exact timestamps for generated textual representations.
  // Cover all four-digit years, including 0000-0099. Avoid Date.UTC's special
  // treatment of those years when constructing the independent expectation.
  const year = (((data[0] || 0) << 8) | (data[1] || 0)) % 10000;
  const month = (data[2] || 0) % 12;
  const day = 1 + (data[3] || 0) % 28;
  const expected = new Date(0);
  expected.setUTCFullYear(year, month, day);
  const iso = expected.toISOString();
  await exercise('date', iso.slice(0, 10), expected);
  await exercise('date', iso, expected);
  const local = new Date(0);
  local.setFullYear(year, month, day);
  local.setHours(12, 30, 45, 0);
  await exercise('date', `${iso.slice(0, 10)} 12:30:45`, local);
  await exercise('date', String(expected.getTime()), Math.abs(expected.getTime()) >= 1e12 ? expected : invalid);
  await exercise('date', `${String(year).padStart(4, '0')}-02-30`, invalid);
  await exercise('date', `${iso.slice(0, 10)}T25:00:00Z`, invalid);
}
