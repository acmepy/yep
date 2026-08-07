import BaseTest from '../core/BaseTest.js';
import { getMessage } from '../errors/messages.js';

export class Pattern extends BaseTest {
  static aliases = ['regexp', 'matches'];

  static configure(schema, pattern) {
    schema.patternValue = pattern;
  }

  constructor(pattern, options = {}) {
    super('pattern', options);
    this.pattern = pattern;
  }

  async run(value, schema) {
    const title = schema?.getLabel?.() || this.options.title || this.name;
    if (value !== undefined && value !== null && this.pattern && !this.pattern.test(value)) {
      return { message: getMessage('pattern', { title }), fieldName: schema?.fieldName || schema?.name || schema?.typeName };
    }
    return null;
  }
}

export { Pattern as Regexp };

