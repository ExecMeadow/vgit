import {
  GitCommandID,
  InputOutputContracts as IO,
  InputSpecificationsRegistry as InputSpecsRegistry,
  Error,
} from "../types.js";

import { verify as cliVerify } from "./validation.js";

export default function getUserInput<ID extends GitCommandID>(
  inputSpecs: InputSpecsRegistry[ID],
  params: string[],
):
  | { userInput: IO[ID]["input"]; error?: never }
  | { error: Error; userInput?: never } {
  const { error: userInputError } = cliVerify.isValidUserInput(
    params,
    inputSpecs,
  );
  if (userInputError) {
    return { error: userInputError };
  }
  const userInput_keyValuePairs = inputSpecs.map(({ field }, i) =>
    params[i] ? [field, params[i]] : [field, undefined],
  );
  const userInput_object: IO[ID]["input"] = Object.fromEntries(
    userInput_keyValuePairs,
  );
  return { userInput: userInput_object };
}
