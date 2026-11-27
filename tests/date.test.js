import test from 'node:test';
import assert from 'node:assert/strict';
import yep from '../src/index.js';

test('date accepts Date instances and supported date strings', async () => {
  const schema = yep.date();

  const timestamp = await schema.validate(1785252600000);
  assert.equal(timestamp.getTime(), 1785252600000);

  const timestampText = await schema.validate('1785252600000');
  assert.equal(timestampText.getTime(), 1785252600000);

  const dateOnly = await schema.validate('2026-07-28');
  assert.equal(dateOnly.getTime(), new Date('2026-07-28T00:00:00.000Z').getTime());

  const isoDateTime = await schema.validate('2026-07-28T15:30:00.000Z');
  assert.equal(isoDateTime.getTime(), new Date('2026-07-28T15:30:00.000Z').getTime());

  const spacedDateTime = await schema.validate('2026-07-28 15:30:00');
  assert.equal(spacedDateTime.getTime(), new Date(2026, 6, 28, 15, 30, 0).getTime());
});

test('date rejects unsupported or invalid date strings', async () => {
  const schema = yep.date().title('Fecha');

  for (const value of ['28/07/2026', '2026-02-31', '2026-07-28 25:30:00', '1785252600']) {
    await assert.rejects(
      () => schema.validate(value),
      (error) => {
        assert.equal(error.message, 'Fecha debe ser de tipo date');
        return true;
      }
    );
  }
});

test('date rejects Unix timestamps in seconds', async () => {
  const schema = yep.date().title('Fecha');

  await assert.rejects(
    () => schema.validate(1785252600),
    (error) => {
      assert.equal(error.message, 'Fecha debe ser de tipo date');
      return true;
    }
  );
});

test('date preserves four-digit years below 0100', async () => {
  const schema = yep.date();
  for (const date of ['0000-02-29', '0001-01-01', '0004-02-29', '0099-12-31']) {
    const midnight = await schema.validate(date);
    assert.equal(midnight.toISOString(), `${date}T00:00:00.000Z`);
    const zoned = await schema.validate(`${date}T12:30:45Z`);
    assert.equal(zoned.toISOString(), `${date}T12:30:45.000Z`);
    const local = await schema.validate(`${date} 12:30:45`);
    assert.equal(local.getFullYear(), Number(date.slice(0, 4)));
    assert.equal(local.getMonth() + 1, Number(date.slice(5, 7)));
    assert.equal(local.getDate(), Number(date.slice(8, 10)));
    assert.equal(local.getHours(), 12);
    assert.equal(local.getMinutes(), 30);
    assert.equal(local.getSeconds(), 45);
  }
  for (const date of ['0000-02-30', '0001-02-29', '0099-02-29']) {
    await assert.rejects(() => schema.validate(date), { name: 'ValidationError' });
  }
});
