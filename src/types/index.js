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
const builtinTypes = new Map(types.map((type) => [type.name, type]));

export function createType(typeName) {
<<<<<<< HEAD:yep/types/index.js
  const registeredType = getType(typeName);
  const bundledType = types.find((type) => type.name === typeName);
  const isValidType = registeredType || bundledType?.isValidType;
  return isValidType
    ? () => new BaseType(typeName, { isValidType, normalizeValue: bundledType?.normalizeValue })
=======
  const isValidType = getType(typeName);
  const builtinType = builtinTypes.get(typeName);
  return isValidType
    ? () => new BaseType(typeName, {
      isValidType,
      normalizeValue: builtinType?.normalizeValue
    })
>>>>>>> d7d3e7739503751360878995b4e17259afff46f2:src/types/index.js
    : undefined;
}

export default types;
