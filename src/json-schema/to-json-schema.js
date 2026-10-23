export function toJsonSchema(schema) {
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
  if (schema.uniqueFlag) jsonSchema.unique = true;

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

export default toJsonSchema;


