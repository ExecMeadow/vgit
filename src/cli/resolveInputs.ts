import {
  GitCommandID,
  InputOutputContracts as IO,
  InputSpecificationsMap as InputSpecsMap,
  Error,
} from "../types.js";

import { verify as engineVerify } from "../engine/validation.js";

export default function resolveInputs<ID extends GitCommandID>(
  inputSpecs: InputSpecsMap[ID],
  params: string[],
):
  | { userInput: IO[ID]["input"]; error?: never }
  | { error: Error; userInput?: never } {
  const { error: userInputError } = engineVerify.isValidUserInput(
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
