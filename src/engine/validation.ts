import { Error, InputSchemas, GitCommandID } from "../types.js";
import { utils } from "../validation.js";
const { isObject, hasKeys } = utils;

export const verify = {
  isValidUserInput<ID extends GitCommandID>(
    input: unknown,
    schema: InputSchemas[ID],
  ): { error?: Error } {
    if (!isObject(input)) {
      return {
        error: {
          code: "INVALID_INPUT",
          message: `Invalid input. Expected type object. Received ${typeof input}.`,
        },
      };
    }
    const inputFields = Object.keys(schema) as (keyof typeof schema)[];
    for (const field of inputFields) {
      if (!hasKeys(input, [field]) && schema[field].isRequired) {
        return {
          error: {
            code: "INVALID_INPUT",
            message: `Invalid input. Missing value for ${String(field)}.`,
          },
        };
      } else if (field in input && !schema[field].isValid(input[field])) {
        return {
          error: {
            code: "INVALID_INPUT",
            message: `Invalid input for field ${String(field)}. Received: ${input[field]}`,
          },
        };
      }
    }
    return {};
  },
};
