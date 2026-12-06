import {
  Error,
  EnvironmentContext,
  GitCommandID,
  InputOutputContracts as IO,
} from "../types.js";

import commandRegistry from "./commandRegistry.js";

export default async function execute<ID extends GitCommandID>(
  commandID: ID,
  inputs: IO[ID]["input"],
  context: EnvironmentContext,
): Promise<
  { data: IO[ID]["output"]; error?: never } | { error: Error; data?: never }
> {
  try {
    const { error: executionError, data } = await commandRegistry[commandID](
      inputs,
      context,
    );
    if (executionError) {
      return {
        error: {
          code: "EXECUTION_FAILED",
          message: `Failed to execute command: ${commandID}\n\n${executionError.message}`,
        },
      };
    }
    return { data };
  } catch (err) {
    return {
      error: {
        code: "EXECUTION_FAILED",
        message: `Failed to execute command: ${commandID}\n\n${err}`,
      },
    };
  }
}
