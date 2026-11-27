import test from 'node:test';
import assert from 'node:assert/strict';
import yep from '../src/index.js';

test('boolean accepts boolean values and boolean-like strings', async () => {
  const schema = yep.boolean();

  for (const value of [true, 'true', 'TRUE', '1', 'yes', 'si', 'sí', 'on']) {
    assert.equal(await schema.validate(value), true);
  }

  for (const value of [false, 'false', 'FALSE', '0', 'no', 'off']) {
    assert.equal(await schema.validate(value), false);
  }
});

test('boolean rejects ambiguous strings', async () => {
  const schema = yep.boolean().title('Activo');

  for (const value of ['verdadero', 'falso', '2', '', 'x']) {
    await assert.rejects(
      () => schema.validate(value),
      (error) => {
        assert.equal(error.message, 'Activo debe ser de tipo boolean');
        return true;
      }
    );
  }
});

test('boolean normalizes single-letter aliases regardless of case', async () => {
  for (const value of ['S', 's', ' S ', 'Y', 'y']) {
    assert.equal(await yep.boolean().validate(value), true);
  }
  for (const value of ['N', 'n', ' N ']) {
    assert.equal(await yep.boolean().validate(value), false);
  }
});
