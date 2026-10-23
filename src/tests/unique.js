import BaseTest from '../core/base-test.js';

export class Unique extends BaseTest {
  static configure(schema, validator) {
    if (typeof validator !== 'function') {
      throw new TypeError('unique requiere una funcion de validacion');
    }
    schema.uniqueFlag = true;
  }

  constructor(validator, options = {}) {
    super('unique', options);
    this.validator = validator;
  }

  async run(value, schema, data = {}) {
    if (value === undefined || value === null) return null;

    const fieldName = schema?.fieldName || schema?.name || schema?.typeName;
    const result = await this.validator(value, fieldName, data, this.options);
    if (result === null || result === undefined) return null;

    const title = schema?.getLabel?.() || this.options.title || fieldName;
    const message = result instanceof Error && result.message
      ? result.message
      : this.options.message?.({ title }) || `${title} ya esta registrado`;
    return { message, fieldName };
  }
}
