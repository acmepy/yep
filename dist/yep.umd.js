(function (global, factory) {
  typeof exports === 'object' && typeof module !== 'undefined' ? module.exports = factory() :
  typeof define === 'function' && define.amd ? define(factory) :
  (global = typeof globalThis !== 'undefined' ? globalThis : global || self, global.yep = factory());
})(this, (function () { 'use strict';

  class BaseTest {
    static schemaMethod = true;

    constructor(name, options = {}) {
      this.name = name;
      this.options = options;
    }

    async run(value, schema, data = {}) {
      return null;
    }
  }

  function formatValue(value) {
    return value instanceof Date && !Number.isNaN(value.getTime())
      ? value.toISOString()
      : value;
  }

  const messages = {
    required: ({ title }) => `${title} es requerido`,
    nullable: ({ title }) => `${title} no puede ser null`,
    type: ({ title, typeName }) => `${title} debe ser de tipo ${typeName}`,
    oneOf: ({ title }) => `${title} debe ser uno de los valores permitidos`,
    notOneOf: ({ title }) => `${title} no puede ser uno de los valores permitidos`,
    requiredOneOf: ({ titles }) => `Debe completar al menos uno de los campos: ${titles.join(', ')}`,
    pattern: ({ title }) => `${title} no cumple con el formato esperado`,
    regexp: ({ title }) => `${title} no cumple con el formato esperado`,
    positive: ({ title }) => `${title} debe ser un número mayor a 0`,
    min: ({ title, min, typeName }) => typeName === 'string'
      ? `${title} debe tener al menos ${min} caracteres`
      : `${title} debe ser mayor o igual a ${formatValue(min)}`,
    max: ({ title, max, typeName }) => typeName === 'string'
      ? `${title} debe tener como máximo ${max} caracteres`
      : `${title} debe ser menor o igual a ${formatValue(max)}`,
    default: ({ title }) => `${title} se completó con un valor por defecto`,
    custom: ({ title }) => `${title} no es válido`
  };

  function getMessage(key, params = {}) {
    const formatter = messages[key];
    if (!formatter) {
      return params.message || 'Valor inválido';
    }
    return formatter(params);
  }

  class ValidationError extends Error {
    constructor(message, errors = {}) {
      super(message);
      this.name = 'ValidationError';
      this.status = 400;
      this.code = 'VALIDATION_ERROR';
      this.message = message;
      this.errors = errors;
    }

    toJSON() {
      return {
        name: this.name,
        status: this.status,
        code: this.code,
        message: this.message,
        errors: this.errors
      };
    }
  }

  class Required extends BaseTest {
    static configure(schema) {
      schema.requiredFlag = true;
    }

    constructor(options = {}) {
      super('required', options);
    }

    async run(value, schema) {
      const title = schema?.getLabel?.() || this.options.title || this.name;
      if (value === undefined || value === '') {
        return { message: getMessage('required', { title }), fieldName: schema?.fieldName || schema?.name || schema?.typeName };
      }
      return null;
    }
  }

  const registry = {
    types: new Map(),
    tests: new Map()
  };

  function registerType(name, isValidType) {
    registry.types.set(name, isValidType);
  }

  function registerTest(name, fn, options = {}) {
    registry.tests.set(name, { fn, options });
  }

  function getType(name) {
    return registry.types.get(name);
  }

  function getTest(name) {
    return registry.tests.get(name);
  }

  class Custom extends BaseTest {
    static schemaMethod = false;

    constructor(name, fn, options = {}) {
      super(name, options);
      this.fn = fn;
    }

    async run(value, schema, data = {}) {
      const registered = getTest(this.name);
      if (!registered && !this.fn) return null;

      const fn = this.fn || registered?.fn;
      if (!fn)  return null;

      const ok = await fn(value, schema?.fieldName || schema?.name || schema?.typeName, data, this.options);
      if (!ok) {
        const title = schema?.getLabel?.() || this.options.title || this.name;
        return { message: this.options.message?.({ title }) || getMessage('custom', { title }), fieldName: schema?.fieldName || schema?.name || schema?.typeName };
      }
      return null;
    }
  }

  function toJsonSchema(schema) {
    if (!schema) {
      return {};
    }

    if (schema.shapeDefinition) {
      const jsonSchema = {
        type: 'object',
        properties: Object.fromEntries(
          Object.entries(schema.shapeDefinition).map(([key, value]) => [key, toJsonSchema(value)])
        )
      };
      const required = Object.entries(schema.shapeDefinition)
        .filter(([, value]) => value?.requiredFlag)
        .map(([key]) => key);
      if (required.length > 0) {
        jsonSchema.required = required;
      }
      if (schema.requiredOneOfFields?.length > 0) {
        jsonSchema.requiredOneOf = [...schema.requiredOneOfFields];
      }
      return jsonSchema;
    }

    const jsonSchema = {
      type: schema.typeName
    };
    if (schema.nullableFlag) jsonSchema.nullable = true;
    if (schema.titleText) jsonSchema.title = schema.titleText;
    if (schema.defaultValue !== undefined) jsonSchema.default = schema.defaultValue;
    if (schema.oneOfValues) jsonSchema.oneOf = schema.oneOfValues;
    if (schema.notOneOfValues) jsonSchema.not = { enum: schema.notOneOfValues };
    if (schema.patternValue) jsonSchema.pattern = schema.patternValue.source;
    if (schema.tests?.some((test) => test.name === 'email')) jsonSchema.format = 'email';

    const minTest = schema.tests?.find((test) => test.name === 'min');
    const maxTest = schema.tests?.find((test) => test.name === 'max');
    const hasPositiveTest = schema.tests?.some((test) => test.name === 'positive');
    if (schema.typeName === 'string') {
      if (minTest) jsonSchema.minLength = minTest.limit;
      if (maxTest) jsonSchema.maxLength = maxTest.limit;
    } else {
      if (minTest) jsonSchema.min = minTest.limit;
      if (maxTest) jsonSchema.max = maxTest.limit;
    }
    if (hasPositiveTest) jsonSchema.positive = true;
    return jsonSchema;
  }

  class BaseType {
    constructor(typeName, options = {}) {
      this.typeName = typeName;
      this.titleText = '';
      this.fieldName = '';
      this.requiredFlag = false;
      this.nullableFlag = false;
      this.defaultValue = undefined;
      this.oneOfValues = undefined;
      this.notOneOfValues = undefined;
      this.patternValue = undefined;
      this.customTests = [];
      this.tests = [];
      this.options = options;
    }

    title(title) {
      this.titleText = title;
      return this;
    }

    default(value) {
      this.defaultValue = value;
      return this;
    }

    addTest(name, fn, options = {}) {
      this.customTests.push({ name, fn, options });
      this.tests.push(new Custom(name, fn, options));
      return this;
    }

    getLabel() {
      return this.titleText || this.fieldName || this.typeName;
    }

    async validate(value, data = {}) {
      const title = this.getLabel();
      const fieldName = this.fieldName || this.name || this.typeName;
      const issues = [];

      if (value === undefined && this.defaultValue !== undefined) value = this.defaultValue;
      if (this.options.normalizeValue) value = this.options.normalizeValue(value);
      if (value === undefined) {
        if (this.requiredFlag) {
          const issue = await this.runTests(value, data, { skipTypeCheck: true });
          if (issue) issues.push(issue.message);
        } else {
          return value;
        }
      }
      if (value === null) {
        if (this.nullableFlag) return null;
        issues.push(getMessage('type', { title, typeName: this.typeName }));
      }
      if (value !== undefined && value !== null && !this.isValidType(value)) {
        issues.push(getMessage('type', { title, typeName: this.typeName }));
      }
      const testIssues = await this.runTests(value, data, { skipRequired: value === undefined });
      if (testIssues) issues.push(testIssues.message);
      if (issues.length > 0) throw new ValidationError(issues.join(' | '), { [fieldName]: issues.join(' | ') });
      return value;
    }

    async runTests(value, data = {}, options = {}) {
      const results = [];
      for (const test of this.tests) {
        if (options.skipRequired && test instanceof Required) continue;
        const result = await test.run(value, this, data);
        if (result) results.push(result);
      }
      if (results.length === 0) return null;
      return { message: results.map((item) => item.message).join(' | '), fieldName: results[0].fieldName };
    }

    isValidType(value) {
      return this.options.isValidType ? this.options.isValidType(value) : true;
    }

    toJsonSchema() {
      return toJsonSchema(this);
    }
  }

  class Nullable extends BaseTest {
    static configure(schema) {
      schema.nullableFlag = true;
    }

    constructor(options = {}) {
      super('nullable', options);
    }

    async run(value) {
      return value === null ? null : null;
    }
  }

  class OneOf extends BaseTest {
    static configure(schema, values) {
      schema.oneOfValues = values;
    }

    constructor(values, options = {}) {
      super('oneOf', options);
      this.values = values;
    }

    async run(value, schema) {
      const title = schema?.getLabel?.() || this.options.title || this.name;
      if (value !== undefined && value !== null && this.values !== undefined && !this.values.includes(value)) {
        return { message: getMessage('oneOf', { title }), fieldName: schema?.fieldName || schema?.name || schema?.typeName };
      }
      return null;
    }
  }

  class NotOneOf extends BaseTest {
    static configure(schema, values) {
      schema.notOneOfValues = values;
    }

    constructor(values, options = {}) {
      super('notOneOf', options);
      this.values = values;
    }

    async run(value, schema) {
      const title = schema?.getLabel?.() || this.options.title || this.name;
      if (value !== undefined && value !== null && this.values !== undefined && this.values.includes(value)) {
        return { message: getMessage('notOneOf', { title }), fieldName: schema?.fieldName || schema?.name || schema?.typeName };
      }
      return null;
    }
  }

  class Pattern extends BaseTest {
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

  class In extends BaseTest {
    static configure(schema, values) {
      schema.oneOfValues = values;
    }

    constructor(values, options = {}) {
      super('in', options);
      this.values = values;
    }

    async run(value, schema) {
      const title = schema?.getLabel?.() || this.options.title || this.name;
      if (value !== undefined && value !== null && this.values !== undefined && !this.values.includes(value)) {
        return { message: getMessage('oneOf', { title }), fieldName: schema?.fieldName || schema?.name || schema?.typeName };
      }
      return null;
    }
  }

  class RequiredOneOf extends BaseTest {
    static schemaMethod = false;

    constructor(fields, options = {}) {
      super('requiredOneOf', options);
      this.fields = fields;
    }

    async run(value, schema, data = {}) {
      const hasAny = this.fields.some((field) => data[field] !== undefined && data[field] !== null && data[field] !== '');
      if (!hasAny) {
        const titles = this.fields.map((field) => schema?.shapeDefinition?.[field]?.getLabel?.() || field);
        return { message: getMessage('requiredOneOf', { titles }), fieldName: this.fields[0], fieldNames: this.fields };
      }
      return null;
    }
  }

  class Email extends BaseTest {
    constructor(options = {}) {
      super('email', options);
    }

    async run(value, schema) {
      const title = schema?.getLabel?.() || this.options.title || this.name;
      if (value !== undefined && value !== null && typeof value === 'string') {
        const isValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
        if (!isValid) {
          const message = this.options.message?.({ title }) || `${title} no tiene un formato de correo válido`;
          return { message, fieldName: schema?.fieldName || schema?.name || schema?.typeName };
        }
      }
      return null;
    }
  }

  class Positive extends BaseTest {
    constructor(options = {}) {
      super('positive', options);
    }

    async run(value, schema) {
      if (value === undefined || value === null) return null;

      const isPositiveNumber = typeof value === 'number' && !Number.isNaN(value) && value > 0;

      if (!isPositiveNumber) {
        const title = schema?.getLabel?.() || this.options.title || this.name;
        const message = this.options.message?.({ title }) || getMessage('positive', { title });
        return { message, fieldName: schema?.fieldName || schema?.name || schema?.typeName };
      }

      return null;
    }
  }

  function normalizeLimit$1(limit, schema) {
    if (typeof schema?.options?.normalizeValue !== 'function') return limit;
    return schema.options.normalizeValue(limit);
  }

  class Min extends BaseTest {
    constructor(limit, options = {}) {
      super('min', options);
      this.limit = limit;
    }

    async run(value, schema) {
      if (value === undefined || value === null)  return null;

      const isDateValue = value instanceof Date && !Number.isNaN(value.getTime());
      const normalizedLimit = normalizeLimit$1(this.limit, schema);
      const isDateLimit = normalizedLimit instanceof Date && !Number.isNaN(normalizedLimit.getTime());
      const comparableValue = isDateValue ? value.getTime() : (typeof value === 'string' ? value.length : value);
      const comparableLimit = isDateLimit ? normalizedLimit.getTime() : normalizedLimit;
      const isValid = (typeof value === 'string' || typeof value === 'number' || isDateValue) && !Number.isNaN(comparableValue) && comparableValue >= comparableLimit;

      if (!isValid) {
        const title = schema?.getLabel?.() || this.options.title || this.name;
        const message = this.options.message?.({ title, min: this.limit }) || getMessage('min', { title, min: this.limit, typeName: schema?.typeName });
        return { message, fieldName: schema?.fieldName || schema?.name || schema?.typeName };
      }

      return null;
    }
  }

  function normalizeLimit(limit, schema) {
    if (typeof schema?.options?.normalizeValue !== 'function') return limit;
    return schema.options.normalizeValue(limit);
  }

  class Max extends BaseTest {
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

  class Between extends BaseTest {
    static configure(schema, min, max, options = {}) {
      schema.min(min, options);
      schema.max(max, options);
    }

    constructor(min, max, options = {}) {
      super('between', options);
      this.min = min;
      this.max = max;
    }
  }

  var tests = /*#__PURE__*/Object.freeze({
    __proto__: null,
    Between: Between,
    Custom: Custom,
    Email: Email,
    In: In,
    Max: Max,
    Min: Min,
    NotOneOf: NotOneOf,
    Nullable: Nullable,
    OneOf: OneOf,
    Pattern: Pattern,
    Positive: Positive,
    Regexp: Pattern,
    Required: Required,
    RequiredOneOf: RequiredOneOf
  });

  function humanizeLabel(value) {
    return String(value)
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .replace(/[_-]+/g, ' ')
      .replace(/\b\w/g, (char) => char.toUpperCase());
  }

  class ObjectSchema {
    constructor(shapeDefinition = {}) {
      this.shapeDefinition = shapeDefinition;
      this.requiredOneOfFields = [];
      this.tests = [];
    }

    shape(definition) {
      this.shapeDefinition = definition;
      return this;
    }

    requiredOneOf(fields) {
      this.requiredOneOfFields = fields;
      this.tests.push(new RequiredOneOf(fields));
      return this;
    }

    async validate(data = {}, options = {}) {
      const result = {};
      const errors = {};
      const safe = options?.safe === true;

      for (const [key, schema] of Object.entries(this.shapeDefinition)) {
        const value = data[key];
        if (!schema) {
          continue;
        }
        schema.fieldName = key;
        if (!schema.titleText) {
          schema.titleText = humanizeLabel(key);
        }
        try {
          const validated = await schema.validate(value, data);
          if (validated !== undefined) {
            result[key] = validated;
          }
        } catch (error) {
          const fieldErrors = error.errors || {};
          const firstError = fieldErrors[key] || fieldErrors[schema.fieldName] || error.message;
          if (typeof firstError === 'string') {
            errors[key] = firstError;
          } else if (firstError && typeof firstError === 'object') {
            Object.assign(errors, firstError);
          }
        }
      }

      if (this.tests.length > 0) {
        for (const test of this.tests) {
          const result = await test.run(undefined, this, data);
          if (result) {
            const fieldNames = Array.isArray(result.fieldNames)
              ? result.fieldNames
              : [result.fieldName];

            for (const fieldName of fieldNames) {
              if (fieldName) {
                errors[fieldName] = result.message;
              }
            }
          }
        }
      }

      if (Object.keys(errors).length > 0) {
        const count = Object.keys(errors).length;
        const message = count === 1
          ? 'Se ha producido 1 error'
          : `Se han producido ${count} errores`;
        if (safe) {
          return { message, errors };
        }
        throw new ValidationError(message, errors);
      }

      return result;
    }

    async validateAt(field, data = {}, options = {}) {
      const schema = this.shapeDefinition[field];
      if (!schema) {
        return undefined;
      }

      schema.fieldName = field;
      if (!schema.titleText) {
        schema.titleText = humanizeLabel(field);
      }

      try {
        return await schema.validate(data[field], data);
      } catch (error) {
        const safe = options?.safe === true;
        const errors = { [field]: error.errors?.[field] || error.message };
        if (safe) {
          return { message: error.message, errors };
        }
        throw new ValidationError(error.message, errors);
      }
    }

    toJsonSchema() {
      return toJsonSchema(this);
    }
  }

  const name$6 = 'string';

  function isValidType$6(value) {
    return typeof value === 'string';
  }

  var string = /*#__PURE__*/Object.freeze({
    __proto__: null,
    isValidType: isValidType$6,
    name: name$6
  });

  const name$5 = 'number';

  const NUMBER_PATTERN = /^[+-]?(?:(?:\d+\.?\d*)|(?:\.\d+))(?:e[+-]?\d+)?$/i;

  function normalizeValue$3(value) {
    if (typeof value !== 'string') return value;

    const normalized = value.trim();
    if (!NUMBER_PATTERN.test(normalized)) return value;

    const numericValue = Number(normalized);
    return Number.isFinite(numericValue) ? numericValue : value;
  }

  function isValidType$5(value) {
    return typeof value === 'number' && !Number.isNaN(value);
  }

  var number = /*#__PURE__*/Object.freeze({
    __proto__: null,
    isValidType: isValidType$5,
    name: name$5,
    normalizeValue: normalizeValue$3
  });

  const name$4 = 'integer';

  const INTEGER_PATTERN$1 = /^[+-]?\d+$/;

  function normalizeValue$2(value) {
    if (typeof value !== 'string') return value;

    const normalized = value.trim();
    if (!INTEGER_PATTERN$1.test(normalized)) return value;

    const numericValue = Number(normalized);
    return Number.isSafeInteger(numericValue) ? numericValue : value;
  }

  function isValidType$4(value) {
    return Number.isInteger(value);
  }

  var integer = /*#__PURE__*/Object.freeze({
    __proto__: null,
    isValidType: isValidType$4,
    name: name$4,
    normalizeValue: normalizeValue$2
  });

  const name$3 = 'boolean';

  const TRUE_VALUES = new Set(['true', '1', 'yes', 'y', 'si', 'sí', 'on', 'S']);
  const FALSE_VALUES = new Set(['false', '0', 'no', 'n', 'off', 'N']);

  function normalizeValue$1(value) {
    if (typeof value !== 'string') return value;

    const normalized = value.trim().toLowerCase();
    if (TRUE_VALUES.has(normalized)) return true;
    if (FALSE_VALUES.has(normalized)) return false;
    return value;
  }

  function isValidType$3(value) {
    return typeof value === 'boolean';
  }

  var boolean = /*#__PURE__*/Object.freeze({
    __proto__: null,
    isValidType: isValidType$3,
    name: name$3,
    normalizeValue: normalizeValue$1
  });

  const name$2 = 'date';

  const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
  const DATE_TIME_PATTERN = /^(\d{4})-(\d{2})-(\d{2})(?:T| )(\d{2}):(\d{2}):(\d{2})(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})?$/;
  const INTEGER_PATTERN = /^[+-]?\d+$/;
  const MIN_MILLISECONDS_TIMESTAMP = 1000000000000;

  function isValidDateParts(year, month, day) {
    const value = new Date(Date.UTC(year, month - 1, day));
    return value.getUTCFullYear() === year
      && value.getUTCMonth() === month - 1
      && value.getUTCDate() === day;
  }

  function isValidTimeParts(hour, minute, second) {
    return hour >= 0 && hour <= 23
      && minute >= 0 && minute <= 59
      && second >= 0 && second <= 59;
  }

  function parseDateString(value) {
    const dateOnlyMatch = DATE_ONLY_PATTERN.exec(value);
    if (dateOnlyMatch) {
      const [, yearText, monthText, dayText] = dateOnlyMatch;
      const year = Number(yearText);
      const month = Number(monthText);
      const day = Number(dayText);
      if (!isValidDateParts(year, month, day)) return value;
      return new Date(`${value}T00:00:00.000Z`);
    }

    const dateTimeMatch = DATE_TIME_PATTERN.exec(value);
    if (!dateTimeMatch) return value;
    const [, yearText, monthText, dayText, hourText, minuteText, secondText, fraction = '', zone] = dateTimeMatch;
    const year = Number(yearText);
    const month = Number(monthText);
    const day = Number(dayText);
    const hour = Number(hourText);
    const minute = Number(minuteText);
    const second = Number(secondText);
    const millisecond = Number((fraction.slice(1) || '0').padEnd(3, '0'));
    if (!isValidDateParts(year, month, day) || !isValidTimeParts(hour, minute, second)) return value;
    if (!zone) return new Date(year, month - 1, day, hour, minute, second, millisecond);
    return new Date(`${yearText}-${monthText}-${dayText}T${hourText}:${minuteText}:${secondText}${fraction}${zone}`);
  }

  function normalizeValue(value) {
    if (Number.isInteger(value)) {
      if (Math.abs(value) < MIN_MILLISECONDS_TIMESTAMP) return value;
      return new Date(value);
    }
    if (typeof value !== 'string') return value;

    const normalized = value.trim();
    const parsedDate = parseDateString(normalized);
    if (parsedDate !== normalized) return parsedDate;

    if (!INTEGER_PATTERN.test(normalized)) return value;
    const timestamp = Number(normalized);
    if (!Number.isSafeInteger(timestamp) || Math.abs(timestamp) < MIN_MILLISECONDS_TIMESTAMP) return value;
    return new Date(timestamp);
  }

  function isValidType$2(value) {
    return value instanceof Date && !Number.isNaN(value.getTime());
  }

  var date = /*#__PURE__*/Object.freeze({
    __proto__: null,
    isValidType: isValidType$2,
    name: name$2,
    normalizeValue: normalizeValue
  });

  const name$1 = 'object';

  function isValidType$1(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  var object = /*#__PURE__*/Object.freeze({
    __proto__: null,
    isValidType: isValidType$1,
    name: name$1
  });

  const name = 'array';

  function isValidType(value) {
    return Array.isArray(value);
  }

  var array = /*#__PURE__*/Object.freeze({
    __proto__: null,
    isValidType: isValidType,
    name: name
  });

  const types = [string, number, integer, boolean, date, object, array];
  const builtinTypes = new Map(types.map((type) => [type.name, type]));

  function createType(typeName) {
    const isValidType = getType(typeName);
    const builtinType = builtinTypes.get(typeName);
    return isValidType? () => new BaseType(typeName, {isValidType, normalizeValue: builtinType?.normalizeValue}): undefined;
  }

  function createFieldSchema(schema) {
    const declaredTypes = Array.isArray(schema.type) ? schema.type : [schema.type];
    const declaredTypeName = declaredTypes.find((type) => type !== 'null') || 'string';
    const typeName = declaredTypeName === 'decimal' ? 'number' : declaredTypeName;
    const type = createType(typeName) || createType('string');
    const instance = type();

    if (schema.title) instance.title(schema.title);
    if (declaredTypes.includes('null') || schema.nullable === true) instance.nullable();
    if (Object.hasOwn(schema, 'default')) instance.default(schema.default);
    if (schema.oneOf) {
      instance.oneOf(schema.oneOf);
    } else if (schema.enum) {
      instance.oneOf(schema.enum);
    }
    if (schema.not?.enum) instance.notOneOf(schema.not.enum);
    if (schema.pattern) instance.pattern(new RegExp(schema.pattern));
    if (schema.format === 'email') instance.email();
    if (Object.hasOwn(schema, 'minLength')) instance.min(schema.minLength);
    if (Object.hasOwn(schema, 'maxLength')) instance.max(schema.maxLength);
    if (Object.hasOwn(schema, 'min')) instance.min(schema.min);
    if (Object.hasOwn(schema, 'max')) instance.max(schema.max);
    if (schema.positive) instance.positive();
    return instance;
  }

  function fromJsonSchema(schema) {
    if (!schema || typeof schema !== 'object') {
      throw new Error('JSON Schema invÃ¡lido');
    }

    if (schema.type === 'object' && schema.properties) {
      const required = new Set(schema.required || []);
      const shape = Object.fromEntries(
        Object.entries(schema.properties).map(([key, value]) => {
          const instance = createFieldSchema(value);
          if (required.has(key)) instance.required();
          return [key, instance];
        })
      );
      const instance = new ObjectSchema(shape);
      if (Array.isArray(schema.requiredOneOf) && schema.requiredOneOf.length > 0) {
        instance.requiredOneOf([...schema.requiredOneOf]);
      }
      return instance;
    }

    return createFieldSchema(schema);
  }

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

  return yep;

}));
//# sourceMappingURL=yep.umd.js.map
