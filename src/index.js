import {BaseType, BaseTest, registerType, registerTest, ObjectSchema} from './core/index.js';
import types, { createType } from './types/index.js';
import * as tests from './tests/index.js';
import { fromJsonSchema } from './json-schema/from-json-schema.js';
import { toJsonSchema } from './json-schema/to-json-schema.js';

function createSchema(definition) {
  if (definition && typeof definition === 'object' && !Array.isArray(definition)) {
    return new ObjectSchema(definition);
  }
  return new ObjectSchema();
}

const yep = {
  object(definition) {
    if (definition) {
      return createSchema(definition);
    }
    return new ObjectSchema();
  },
  objectType() {
    return createType('object')();
  },
  decimal() {
    return createType('number')();
  },
  addTest(name, fn, options = {}) {
    registerTest(name, fn, options);
    const prototype = Object.getPrototypeOf(this.string());
    prototype[name] = function () {
      return this.addTest(name, fn, options);
    };
    return this;
  },
  addType(name, isValidType) {
    registerType(name, isValidType);
    if (name !== 'object') {
      this[name] = () => createType(name)();
    }
    return this;
  },
  fromJsonSchema,
  toJsonSchema,
  validate(schema, data) {
    return schema.validate(data);
  }
};

for (const Test of Object.values(tests)) {
  if (typeof Test !== 'function'
    || !(Test.prototype instanceof BaseTest)
    || Test.schemaMethod === false) {
    continue;
  }

  const names = [new Test().name, ...(Test.aliases || [])];
  for (const name of names) {
    BaseType.prototype[name] = function (...args) {
      Test.configure?.(this, ...args);
      this.tests.push(new Test(...args));
      return this;
    };
  }
}

for (const type of types) {
  yep.addType(type.name, type.isValidType);
}

export default yep;
