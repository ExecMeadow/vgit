import {
  Error,
  EnvironmentContext,
  GitCommand,
  GitCommandID,
  InputOutputContracts as IO,
} from "../types.js";

export default async function execute<ID extends GitCommandID>(
  command: GitCommand<ID>,
  inputs: IO[ID]["input"],
  context: EnvironmentContext,
): Promise<
  | { data: IO[ID]["output"]; commandId: ID; error?: never }
  | { error: Error; data?: never; commandId?: never }
> {
  try {
    const { error: executionError, data } = await command.execute(
      inputs,
      context,
    );
    if (executionError) {
      return {
        error: {
          code: "EXECUTION_FAILED",
          message: `Failed to execute command: ${command.id}\n\n${executionError.message}`,
        },
      };
    }
    return { data, commandId: command.id };
  } catch (err) {
    return {
      error: {
        code: "EXECUTION_FAILED",
        message: `Failed to execute command: ${command.id}\n\n${err}`,
      },
    };
  }
}
