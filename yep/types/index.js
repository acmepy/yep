import * as string from './string.js';
import * as number from './number.js';
import * as integer from './integer.js';
import * as boolean from './boolean.js';
import * as date from './date.js';
import * as object from './object.js';
import * as array from './array.js';
import { getType } from '../core/registry.js';
import BaseType from '../core/BaseType.js';

const types = [string, number, integer, boolean, date, object, array];

export function createType(typeName) {
  const registeredType = getType(typeName);
  const bundledType = types.find((type) => type.name === typeName);
  const isValidType = registeredType || bundledType?.isValidType;
  return isValidType
    ? () => new BaseType(typeName, { isValidType, normalizeValue: bundledType?.normalizeValue })
    : undefined;
}

export default types;
