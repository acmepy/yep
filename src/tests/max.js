import BaseTest from '../core/BaseTest.js';
import { getMessage } from '../errors/messages.js';

function normalizeLimit(limit, schema) {
  if (typeof schema?.options?.normalizeValue !== 'function') return limit;
  return schema.options.normalizeValue(limit);
}

export class Max extends BaseTest {
  constructor(limit, options = {}) {
    super('max', options);
    this.limit = limit;
  }

  async run(value, schema) {
    if (value === undefined || value === null) return null;

    const isDateValue = value instanceof Date && !Number.isNaN(value.getTime());
    const normalizedLimit = normalizeLimit(this.limit, schema);
    const isDateLimit = normalizedLimit instanceof Date && !Number.isNaN(normalizedLimit.getTime());
    const comparableValue = isDateValue ? value.getTime() : (typeof value === 'string' ? value.length : value);
    const comparableLimit = isDateLimit ? normalizedLimit.getTime() : normalizedLimit;
    const isValid = (typeof value === 'string' || typeof value === 'number' || isDateValue)
      && !Number.isNaN(comparableValue)
      && comparableValue <= comparableLimit;

    if (!isValid) {
      const title = schema?.getLabel?.() || this.options.title || this.name;
      const message = this.options.message?.({ title, max: this.limit }) || getMessage('max', { title, max: this.limit, typeName: schema?.typeName });
      return {
        message,
        fieldName: schema?.fieldName || schema?.name || schema?.typeName
      };
    }

    return null;
  }
}
