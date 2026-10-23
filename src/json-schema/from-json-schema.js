import { createType } from '../types/index.js';
import ObjectSchema from '../core/object-schema.js';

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

export function fromJsonSchema(schema) {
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

export default fromJsonSchema;


