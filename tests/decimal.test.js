import test from 'node:test';
import assert from 'node:assert/strict';
import yep from '../src/index.js';

test('decimal is an alias of number', async () => {
  const schema = yep.decimal().title('Monto').min('1.5').max('10.5');

  assert.equal(schema.typeName, 'number');
  assert.equal(await schema.validate('2.75'), 2.75);
  assert.deepEqual(schema.toJsonSchema(), {
    type: 'number',
    title: 'Monto',
    min: '1.5',
    max: '10.5'
  });

  await assert.rejects(
    () => schema.validate('11'),
    (error) => {
      assert.equal(error.message, 'Monto debe ser menor o igual a 10.5');
      return true;
    }
  );
});

test('decimal JSON Schema type is imported as number', async () => {
  const schema = yep.fromJsonSchema({
    type: 'decimal',
    title: 'Monto',
    min: '1.5',
    max: '10.5'
  });

  assert.equal(schema.typeName, 'number');
  assert.equal(await schema.validate('2.75'), 2.75);
});
