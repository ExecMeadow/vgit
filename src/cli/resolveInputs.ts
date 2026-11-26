import {
  GitCommandID,
  InputOutputContracts as IO,
  InputSchema,
  Error,
} from "../types.js";

import { verify as engineVerify } from "../engine/validation.js";

export default function resolveInputs<ID extends GitCommandID>(
  inputSchema: InputSchema[ID],
  params: string[],
):
  | { userInput: IO[ID]["input"]; error?: never }
  | { error: Error; userInput?: never } {
  const expectedInputKeys = Object.keys(inputSchema);
  if (params.length > expectedInputKeys.length) {
    return {
      error: {
        code: "INVALID_INPUT",
        message: `Invalid input. Expected number of inputs: ${expectedInputKeys.length}. Received: ${params.length}.`,
      },
    };
  }

  const keyValuePairs = expectedInputKeys.map((inputKey, i) => {
    return [inputKey, params[i]];
  });
  const userInput: IO[ID]["input"] = Object.fromEntries(keyValuePairs);
  const { error: inputError } = engineVerify.isValidUserInput(
    userInput,
    inputSchema,
  );
  if (inputError) {
    return { error: inputError };
  }
  return { userInput };
}
