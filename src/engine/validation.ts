import { Error, InputSchemas, GitCommandID } from "../types.js";
import { utils } from "../validation.js";
const { isObject, hasKeys, isFunction, isBoolean } = utils;

function areValidInputSchemas(
  inputSchemas: unknown,
): inputSchemas is InputSchemas {
  if (!isObject(inputSchemas)) {
    return false;
  }
  for (const schema of Object.values(inputSchemas)) {
    if (!isObject(schema)) {
      return false;
    }
    const inputFields = Object.keys(schema) as (keyof typeof schema)[];
    for (const field of inputFields) {
      if (!isObject(schema[field])) {
        return false;
      }
      if (!hasKeys(schema[field], ["isValid", "isRequired"])) {
        return false;
      }
      if (!isFunction(schema[field].isValid)) {
        return false;
      }
      if (!isBoolean(schema[field].isRequired)) {
        return false;
      }
    }
  }
  return true;
}

export const verify = {
  isValidUserInput<ID extends GitCommandID>(
    userInput: unknown,
    schema: InputSchemas[ID],
  ): { error?: Error } {
    if (!isObject(userInput)) {
      return {
        error: {
          code: "INVALID_INPUT",
          message: `invalid user input. Expected type object. Received ${typeof userInput}.`,
        },
      };
    }
    const inputFields = Object.keys(schema) as (keyof typeof schema)[];
    const givenInputFields = Object.keys(userInput);

    // Unexpected fields:
    const unexpectedFields: string[] = [];
    for (const field of givenInputFields) {
      if (!(field in schema)) {
        unexpectedFields.push(field);
      }
    }
    if (unexpectedFields.length > 0) {
      return {
        error: {
          code: "INVALID_INPUT",
          message: `invalid user input. Unexpected field: ${unexpectedFields[0]}`,
        },
      };
    }

    // Invalid field input:
    for (const field of inputFields) {
      const missingInputForRequiredField =
        (!hasKeys(userInput, [field]) || userInput[field] === undefined) &&
        schema[field].isRequired;
      if (missingInputForRequiredField) {
        return {
          error: {
            code: "INVALID_INPUT",
            message: `invalid user input. Missing input value for field: '${String(field)}'.`,
          },
        };
      } else if (
        field in userInput &&
        !schema[field].isValid(userInput[field])
      ) {
        return {
          error: {
            code: "INVALID_INPUT",
            message: `invalid user input for field ${String(field)}. Received: ${userInput[field]}`,
          },
        };
      }
    }
    return {};
  },
  areValidInputSchemas(inputSchemas: unknown) {
    if (!areValidInputSchemas(inputSchemas)) {
      return {
        error: {
          code: "INVALID_INPUT_SCHEMA",
          message: "invalid command input schema.",
        },
      };
    }
    return {};
  },
};
