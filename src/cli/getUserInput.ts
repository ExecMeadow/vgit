import { GitCommandID, InputOutputContracts as IO, Error } from "../types.js";

import { verify as engineVerify } from "../engine/validation.js";
import inputSchemas from "../engine/inputSchemas.js";
import schemaOrders from "./inputSchemaOrders.js";

export default function getUserInput<ID extends GitCommandID>(
  id: ID,
  params: string[],
):
  | { userInput: IO[ID]["input"]; error?: never }
  | { error: Error; userInput?: never } {
  // Reject extra input values
  const inputFields = schemaOrders[id];
  if (params.length > inputFields.length) {
    return {
      error: {
        code: "INVALID_INPUT",
        message: `invalid number of arguments. Input cannot exceed ${inputFields.length} argument${inputFields.length === 1 ? "" : "s"}.`,
      },
    };
  }
  //  Transform parameters to user input object:
  const userInput_keyValuePairs = inputFields.map((field, i) =>
    typeof params[i] === "string" ? [field, params[i]] : [field, undefined],
  );
  const userInput_object: IO[ID]["input"] = Object.fromEntries(
    userInput_keyValuePairs,
  );
  //  Validate user input object:
  const { error: userInputError } = engineVerify.isValidUserInput(
    userInput_object,
    inputSchemas[id],
  );
  if (userInputError) {
    return { error: userInputError };
  }
  return { userInput: userInput_object };
}
