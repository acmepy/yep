import test from 'node:test';
import assert from 'node:assert/strict';
import yep from '../src/index.js';

test('unique accepts null and rejects a value returned by its validator', async () => {
  const calls = [];
  const schema = yep.object({
    email: yep.string().unique(async (value, field, data) => {
      calls.push({ value, field, data });
      return value === 'ana@example.com' ? { id: 1 } : null;
    })
  });

  assert.deepEqual(await schema.validate({ email: 'nuevo@example.com' }), { email: 'nuevo@example.com' });
  await assert.rejects(
    () => schema.validate({ email: 'ana@example.com' }),
    (error) => error.errors.email === 'Email ya esta registrado'
  );
  assert.deepEqual(calls[0], {
    value: 'nuevo@example.com',
    field: 'email',
    data: { email: 'nuevo@example.com' }
  });
});

test('unique uses the message from an Error and safe mode returns it as a field error', async () => {
  const schema = yep.object({
    email: yep.string().unique(async () => new Error('Correo ya utilizado'))
  });

  assert.deepEqual(await schema.validate({ email: 'ana@example.com' }, { safe: true }), {
    message: 'Se ha producido 1 error',
    errors: { email: 'Correo ya utilizado' }
  });
});

test('unique exports its client marker as unique true', () => {
  const schema = yep.object({
    email: yep.string().unique(async () => null)
  });

  assert.equal(schema.toJsonSchema().properties.email.unique, true);
});

test('safe mode propagates technical errors thrown by unique validators', async () => {
  const failure = new Error('Servicio no disponible');
  const schema = yep.object({
    email: yep.string().unique(async () => { throw failure; })
  });

  await assert.rejects(
    () => schema.validate({ email: 'ana@example.com' }, { safe: true }),
    (error) => error === failure
  );
});
