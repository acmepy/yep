import assert from 'node:assert/strict';
import yep from '../src/index.js';
import { ValidationError } from '../src/errors/index.js';

export const invalid = Symbol('invalid');

// A one-byte tag followed by text keeps corpus entries readable while also
// generating values that JSON cannot represent (undefined, NaN, Date, etc.).
export function decode(data) {
  const text = data.subarray(1).toString('utf8');
  switch (data[0]) {
    case 106: // j: JSON, including nested arrays/objects
      try {
        return JSON.parse(text);
      } catch (error) {
        if (!(error instanceof SyntaxError)) throw error;
        return text;
      }
    case 117: return undefined; // u
    case 110: return NaN; // n
    case 105: return Infinity; // i
    case 73: return -Infinity; // I
    case 100: return new Date(text); // d
    case 98: return BigInt(data.length); // b
    case 121: return Symbol(text); // y
    case 102: { // f: arbitrary IEEE-754 double
      const bytes = Buffer.alloc(8);
      data.copy(bytes, 0, 1, 9);
      return bytes.readDoubleLE();
    }
    case 97: return [text, null, data.length]; // a
    case 111: return { value: text }; // o
    case 115: return text; // s
    default: return data.toString('utf8');
  }
}

async function check(schema, value, expected) {
  if (expected === invalid) {
    await assert.rejects(() => schema.validate(value), (error) => {
      assert.ok(error instanceof ValidationError);
      assert.equal(error.code, 'VALIDATION_ERROR');
      assert.ok(Object.keys(error.errors).length > 0);
      return true;
    });
  } else {
    const actual = await schema.validate(value);
    if (expected instanceof Date) {
      assert.ok(actual instanceof Date);
      assert.equal(actual.getTime(), expected.getTime());
    } else {
      assert.strictEqual(actual, expected);
    }
  }
}

export async function exercise(type, value, expected) {
  const create = () => type === 'object' ? yep.objectType() : yep[type]();
  const optional = value === undefined ? undefined : expected;
  await check(create(), value, optional);
  await check(create().required(), value,
    value === undefined || value === '' ? invalid : expected);
  await check(create().nullable(), value, value === null ? null : optional);
  if (expected !== invalid && value !== undefined) {
    await check(create().default(value), undefined, expected);
    await check(create(), expected, expected); // Normalization must be idempotent.
  }
}

export function numberExpected(value, integer = false) {
  if (typeof value === 'string') {
    const text = value.trim();
    const allowed = integer ? /^[+-]?\d+$/ : /^[\d.eE+-]+$/;
    const parsed = Number(text);
    if (!text || !allowed.test(text) || !Number.isFinite(parsed)
      || (integer && !Number.isSafeInteger(parsed))) return invalid;
    return parsed;
  }
  return typeof value === 'number' && (integer ? Number.isInteger(value) : !Number.isNaN(value))
    ? value : invalid;
}
