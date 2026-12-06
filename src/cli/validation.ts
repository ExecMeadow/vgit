// validate.ts
import {
  Error,
  GitCommandTree,
  GitCommand,
  GitCommandID,
  GitCommandInputSchema,
} from "../types.js";

import { utils } from "../validation.js";
const {
  isObject,
  hasKeys,
  hasExactKeys,
  isString,
  isArray,
  //isArrayOfStrings,
  //isArrayOfObjects,
  isFunction,
  isBoolean,
  areEquivalentStringArrays,
} = utils;

import cliInputSchemas from "../engine/inputSchemas.js";
const engineCommandIDs = Object.keys(cliInputSchemas);

// Engine validation.
export const treeValidation = {
  isValidNode,
  isValidCommandNode,
};
function isValidNode(
  node: unknown,
): node is GitCommandTree | GitCommand<GitCommandID> {
  if (!isObject(node)) {
    return false;
  }
  if (!hasKeys(node, ["type", "description"])) {
    return false;
  }
  if (!isValidNodeType(node.type)) {
    return false;
  }
  if (!isValidNodeDescription(node.description)) {
    return false;
  }
  return true;
}
function isValidNodeType(type: unknown) {
  if (!isString(type)) {
    return false;
  }
  if (
    type !== "root" &&
    type !== "domain" &&
    type !== "group" &&
    type !== "command"
  ) {
    return false;
  }
  return true;
}
function isValidNodeDescription(description: unknown) {
  if (!isString(description)) {
    return false;
  }
  return true;
}
function isValidCommandNode(node: unknown): { error?: Error } {
  if (!isValidNode(node)) {
    return { error: { code: "INVALID_NODE", message: "invalid node." } };
  }
  if (
    !hasExactKeys(node, [
      "id",
      "type",
      "description",
      "usage",
      "inputSchema",
      "execute",
    ])
  ) {
    return {
      error: { code: "INVALID_COMMAND", message: "invalid command node." },
    };
  }
  if (!isValidCommandID(node.id)) {
    return { error: { code: "INVALID_ID", message: "invalid command id." } };
  }
  if (node.type !== "command") {
    return {
      error: { code: "INVALID_TYPE", message: "invalid command type." },
    };
  }
  if (!isString(node.usage)) {
    return {
      error: { code: "INVALID_USAGE", message: "invalid command usage." },
    };
  }
  if (!isValidInputSchema(node.inputSchema)) {
    return {
      error: {
        code: "INVALID_INPUT_SCHEMA",
        message: "invalid command input schema.",
      },
    };
  }
  if (!isFunction(node.execute)) {
    return {
      error: { code: "INVALID_EXECUTE", message: "invalid command execution." },
    };
  }
  return {};
}
function isValidCommandID(id: unknown): id is GitCommandID {
  if (!isString(id)) {
    return false;
  }
  if (!engineCommandIDs.includes(id)) {
    return false;
  }
  return true;
}
function isValidInputSchema<ID extends GitCommandID>(
  inputSchema: unknown,
): inputSchema is GitCommandInputSchema<ID> {
  if (!isObject(inputSchema)) {
    return false;
  }
  if (!hasExactKeys(inputSchema, ["order", "values"])) {
    return false;
  }
  const { order, values: schema } = inputSchema;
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
  if (!isArray(order)) {
    return false;
  }
  if (order.length !== inputFields.length) {
    return false;
  }
  return true;
}

export const verify = {
  isValidCommandTree(tree: unknown): { error?: Error } {
    if (!isValidNode(tree)) {
      return {
        error: {
          code: "INVALID_TREE",
          message: `expected a valid node, Received: ${tree}`,
        },
      };
    }
    if (tree.type !== "root") {
      return {
        error: {
          code: "INVALID_TREE",
          message: `tree node must be of type root. Received node type:${tree.type}`,
        },
      };
    }
    const { error: treeError, commandIDs } = recurseCommandTree(tree);
    if (treeError) {
      return { error: treeError };
    }
    if (!areEquivalentStringArrays(engineCommandIDs, commandIDs)) {
      return {
        error: {
          code: "INVALID_COVERAGE",
          message: "git command tree coverage is insufficient.",
        },
      };
    }
    return {};
  },
  /*
  isValidUserInput<ID extends GitCommandID>(
    params: string[],
    inputSchema: GitCommandInputSchema<ID>,
  ) {
    const { order, values } = inputSchema;
    const inputFields = Object.keys(values);
    if (params.length > inputFields.length) {
      return {
        error: {
          code: "INVALID_INPUT",
          message: `invalid number of arguments. Input cannot exceed ${inputFields.length} argument${inputFields.length === 1 ? "" : "s"}.`,
        },
      };
    }
    for (let i = 0; i < order.length; i++) {
      const entry = params[i] ? params[i] : undefined;
      const inputField = values[order[i]];
      const { isRequired, isValid } = inputField;
      if (isRequired && !isValid(entry)) {
        return {
          error: {
            code: "INVALID_INPUT",
            message: `invalid ${inputFields[i]}. Received: ${params[i]}.`,
          },
        };
      }
    }

    return {};
  },
 */
};

// Utility
function recurseCommandTree(
  tree: GitCommandTree,
  commandIDs: string[] = [],
):
  | { error: Error; commandIDs?: never }
  | { commandIDs: string[]; error?: never } {
  // Traverse command tree.
  const nextNodesArray = Object.values(tree);
  for (const node of nextNodesArray) {
    // Skip properties.
    if (!node || typeof node === "string") {
      continue;
    }
    // Halt once command is detected.
    if (node.type === "command") {
      const { error: commandError } = isValidCommandNode(node);
      if (commandError) {
        return { error: commandError };
      }
      commandIDs.push(node.id);
      continue;
    } else if (!isValidNode(node)) {
      return {
        error: {
          code: "INVALID_NODE",
          message: `invalid node: ${node}`,
        },
      };
    }
    // Traverse this node.
    const { error: treeError } = recurseCommandTree(node, commandIDs);
    if (treeError) {
      return { error: treeError };
    }
  } // End of Traversal.
  const isUniqueList = (list: string[]) => new Set(list).size === list.length;
  if (!isUniqueList(commandIDs)) {
    return {
      error: { code: "INVALID_ID", message: "command IDs are not unique." },
    };
  }
  return { commandIDs };
}
