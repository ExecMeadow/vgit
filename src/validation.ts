/* Utility */
export const utils = {
  isObject,
  hasKeys,
  hasExactKeys,
  isString,
  isArray,
  isArrayOfStrings,
  isArrayOfObjects,
  isBoolean,
  isFunction,
  areEquivalentStringArrays,
};
// Object validation
function isObject(
  obj: unknown,
): obj is Record<string | number | symbol, unknown> {
  return typeof obj === "object" && obj !== null && !Array.isArray(obj);
}
function hasKeys(
  obj: Record<string, unknown>,
  keys: (string | number | symbol)[],
) {
  return keys.every((key) => Object.hasOwn(obj, key));
}
function hasExactKeys(obj: Record<string, unknown>, keys: string[]) {
  return Object.keys(obj).length === keys.length && hasKeys(obj, keys);
}

// String validation
function isString(str: unknown): str is string {
  return typeof str === "string";
}

// Array validation
function isArray(arr: unknown): arr is unknown[] {
  return Array.isArray(arr);
}
function isArrayOfStrings(arr: unknown[]): arr is string[] {
  return arr.every((element) => isString(element));
}
function isArrayOfObjects(arr: unknown[]): arr is Record<string, unknown>[] {
  return arr.every((element) => isObject(element));
}
function areEquivalentStringArrays(arrA: string[], arrB: string[]) {
  if (arrA.length !== arrB.length) {
    return false;
  }
  const counts = new Map();
  for (const element of arrA) {
    // increment count
    const count = counts.get(element) ?? 0;
    counts.set(element, count + 1);
  }
  for (const element of arrB) {
    const count = counts.get(element) ?? 0;
    if (!count || count === 0) {
      return false;
    }
    counts.set(element, count - 1);
  }
  return true;
}

// Boolean validation
function isBoolean(b: unknown): b is boolean {
  return typeof b === "boolean";
}

// Function validation
function isFunction(fun: unknown) {
  return typeof fun === "function";
}
