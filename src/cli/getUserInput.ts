import {
  GitCommandID,
  GitCommandInputSchema,
  InputOutputContracts as IO,
  Error,
} from "../types.js";

import { verify as engineVerify } from "../engine/validation.js";

export default function getUserInput<ID extends GitCommandID>(
  inputSchema: GitCommandInputSchema<ID>,
  params: string[],
):
  | { userInput: IO[ID]["input"]; error?: never }
  | { error: Error; userInput?: never } {
  //  Transform parameters to user input object:
  const userInput_keyValuePairs = inputSchema.order.map((field, i) =>
    params[i] ? [field, params[i]] : [field, undefined],
  );
  const userInput_object: IO[ID]["input"] = Object.fromEntries(
    userInput_keyValuePairs,
  );
  //  Validate user input object:
  const { error: userInputError } = engineVerify.isValidUserInput(
    userInput_object,
    inputSchema.values,
  );
  if (userInputError) {
    return { error: userInputError };
  }
  return { userInput: userInput_object };
}
