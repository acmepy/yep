import test from 'node:test';
import assert from 'node:assert/strict';
import yep from '../src/index.js';

test('requiredOneOf survives JSON serialization and validates on the client', async () => {
  const original = yep.object({
    ruc: yep.string().nullable(),
    cedula: yep.string().nullable()
  }).requiredOneOf(['ruc', 'cedula']);
  const document = JSON.parse(JSON.stringify(original.toJsonSchema()));
  assert.deepEqual(document.requiredOneOf, ['ruc', 'cedula']);
  assert.equal(document.required, undefined);
  const restored = yep.fromJsonSchema(document);
  for (const value of [{}, { ruc: null, cedula: null }, { ruc: '', cedula: '' }]) {
    await assert.rejects(() => restored.validate(value), error =>
      /Debe completar al menos uno/.test(error.errors.ruc) && /Debe completar al menos uno/.test(error.errors.cedula));
  }
  for (const value of [{ ruc: '1234567-8' }, { cedula: '1234567' }, { ruc: '1234567-8', cedula: '1234567' }]) {
    assert.deepEqual(await restored.validate(value), value);
  }
  assert.deepEqual(restored.toJsonSchema().requiredOneOf, ['ruc', 'cedula']);
  document.requiredOneOf.push('otro');
  assert.deepEqual(restored.toJsonSchema().requiredOneOf, ['ruc', 'cedula']);
});

test('schemas without requiredOneOf keep optional fields optional', async () => {
  const original = yep.object({ ruc: yep.string().nullable(), cedula: yep.string().nullable() });
  const document = original.toJsonSchema();
  assert.equal(document.requiredOneOf, undefined);
  assert.deepEqual(await yep.fromJsonSchema(document).validate({}), {});
});

test('toJsonSchema exports supported validation rules', () => {
  const schema = yep.object({
    name: yep.string().title('Nombre').required().default('Ana'),
    email: yep.string().nullable().email(),
    status: yep.string().oneOf(['A', 'I']).notOneOf(['X']),
    code: yep.string().pattern(/^ABC/)
  });

  assert.deepEqual(schema.toJsonSchema(), {
    type: 'object',
    properties: {
      name: { type: 'string', title: 'Nombre', default: 'Ana' },
      email: { type: 'string', nullable: true, format: 'email' },
      status: { type: 'string', oneOf: ['A', 'I'], not: { enum: ['X'] } },
      code: { type: 'string', pattern: '^ABC' }
    },
    required: ['name']
  });
});

test('fromJsonSchema imports nullable keyword and nullable type arrays', async () => {
  const keywordSchema = yep.fromJsonSchema({
    type: 'string',
    nullable: true
  });
  const arraySchema = yep.fromJsonSchema({
    type: ['string', 'null']
  });

  assert.equal(await keywordSchema.validate(null), null);
  assert.equal(await keywordSchema.validate('hola'), 'hola');
  assert.equal(await arraySchema.validate(null), null);
  assert.equal(await arraySchema.validate('hola'), 'hola');
});

test('fromJsonSchema imports supported validation rules', async () => {
  const schema = yep.fromJsonSchema({
    type: 'object',
    properties: {
      name: { type: 'string', title: 'Nombre', default: 'Ana' },
      email: { type: ['string', 'null'], format: 'email' },
      status: { type: 'string', oneOf: ['A', 'I'], not: { enum: ['X'] } },
      code: { type: 'string', pattern: '^ABC' }
    },
    required: ['code']
  });

  assert.deepEqual(
    await schema.validate({ email: null, status: 'A', code: 'ABC-1' }),
    { name: 'Ana', email: null, status: 'A', code: 'ABC-1' }
  );

  const result = await schema.validate({ code: 'invalid' }, { safe: true });
  assert.match(result.errors.code, /formato esperado/);
});

test('toJsonSchema exports range and positive validation rules', () => {
  const schema = yep.object({
    name: yep.string().title('Nombre').min(3).max(20),
    age: yep.integer().title('Edad').between(18, 65),
    amount: yep.number().title('Monto').positive(),
    createdAt: yep.date().title('Creado').min(new Date('2024-01-01T00:00:00.000Z')).max(new Date('2024-01-31T00:00:00.000Z'))
  });

  assert.deepEqual(schema.toJsonSchema(), {
    type: 'object',
    properties: {
      name: { type: 'string', title: 'Nombre', minLength: 3, maxLength: 20 },
      age: { type: 'integer', title: 'Edad', min: 18, max: 65 },
      amount: { type: 'number', title: 'Monto', positive:true },
      createdAt: {
        type: 'date',
        title: 'Creado',
        min: new Date('2024-01-01T00:00:00.000Z'),
        max: new Date('2024-01-31T00:00:00.000Z')
      }
    }
  });
});

test('fromJsonSchema imports range and positive validation rules', async () => {
  const schema = yep.fromJsonSchema({
    type: 'object',
    properties: {
      name: { type: 'string', title: 'Nombre', minLength: 3, maxLength: 20 },
      age: { type: 'integer', title: 'Edad', min: '18', max: '65' },
      amount: { type: 'number', title: 'Monto', positive: true },
      createdAt: { type: 'date', title: 'Creado', min: '2024-01-01', max: '2024-01-31' }
    }
  });

  assert.deepEqual(
    await schema.validate({
      name: 'Ana',
      age: '30',
      amount: '10.5',
      createdAt: '2024-01-15'
    }),
    {
      name: 'Ana',
      age: 30,
      amount: 10.5,
      createdAt: new Date('2024-01-15T00:00:00.000Z')
    }
  );

  const result = await schema.validate({
    name: 'Al',
    age: '70',
    amount: '0',
    createdAt: '2024-02-01'
  }, { safe: true });

  assert.equal(result.errors.name, 'Nombre debe tener al menos 3 caracteres');
  assert.equal(result.errors.age, 'Edad debe ser menor o igual a 65');
  assert.equal(result.errors.amount, 'Monto debe ser un número mayor a 0');
  assert.equal(result.errors.createdAt, 'Creado debe ser menor o igual a 2024-01-31');
});


