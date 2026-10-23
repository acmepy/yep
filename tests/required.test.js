import test from 'node:test';
import assert from 'node:assert/strict';
import yep from '../src/index.js';

test('required validates missing values', async () => {
  const schema = yep.object().shape({
    nombre: yep.string().title('Nombre').required()
  });

  await assert.rejects(
    () => schema.validate({}),
    (error) => {
      assert.equal(error.name, 'ValidationError');
      assert.equal(error.errors.nombre, 'Nombre es requerido');
      return true;
    }
  );
});

test('required rejects empty strings', async () => {
  const schema = yep.object({
    nombre: yep.string().title('Nombre').required()
  });

  await assert.rejects(
    () => schema.validate({ nombre: '' }),
    (error) => {
      assert.equal(error.errors.nombre, 'Nombre es requerido');
      return true;
    }
  );
});

test('default values are applied when undefined', async () => {
  const schema = yep.object().shape({
    activo: yep.boolean().default(true)
  });

  const result = await schema.validate({});
  assert.deepEqual(result, { activo: true });
});

test('default factories are evaluated when undefined', async () => {
  const createdAt = new Date('2026-08-27T12:00:00.000Z');
  const schema = yep.object().shape({
    createdAt: yep.date().required().default(() => createdAt)
  });

  assert.deepEqual(await schema.validate({}), { createdAt });
});
