// validate.ts
import {
  Error,
  GitCommandTree,
  GitCommand,
  GitCommandID,
  InputSpecificationsRegistry as InputSpecsMap,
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

import cliInputSpecsRegistry from "../engine/inputSpecsRegistry.js";
const engineCommandIDs = Object.keys(cliInputSpecsRegistry);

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
    return { error: { code: "INVALID_NODE", message: "Invalid node." } };
  }
  if (
    !hasExactKeys(node, [
      "id",
      "type",
      "description",
      "usage",
      "inputSpecs",
      "execute",
    ])
  ) {
    return {
      error: { code: "INVALID_COMMAND", message: "Invalid command node." },
    };
  }
  if (!isValidCommandID(node.id)) {
    return { error: { code: "INVALID_ID", message: "Invalid command id." } };
  }
  if (node.type !== "command") {
    return {
      error: { code: "INVALID_TYPE", message: "Invalid command type." },
    };
  }
  if (!isString(node.usage)) {
    return {
      error: { code: "INVALID_USAGE", message: "Invalid command usage." },
    };
  }
  if (!areValidInputSpecifications(node.inputSpecs, node.id)) {
    return {
      error: {
        code: "INVALID_SPECIFICATIONS",
        message: "Invalid command input specifications.",
      },
    };
  }
  if (!isFunction(node.execute)) {
    return {
      error: { code: "INVALID_EXECUTE", message: "Invalid command execution." },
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
function areValidInputSpecifications<ID extends GitCommandID>(
  inputSpecs: unknown,
  commandID: ID,
): inputSpecs is InputSpecsMap[ID] {
  if (!isArray(inputSpecs)) {
    return false;
  }
  const containsValidEntries = (
    inputSpecs: unknown[],
  ): inputSpecs is {
    field: string;
    isRequired: boolean;
    isValid: (arg: unknown) => boolean;
  }[] =>
    inputSpecs.every(
      (entry, i) =>
        isObject(entry) &&
        isString(entry.field) &&
        isBoolean(entry.isRequired) &&
        isFunction(entry.isValid) &&
        cliInputSpecsRegistry[commandID][i].field === entry.field,
    );
  if (!containsValidEntries(inputSpecs)) {
    return false;
  }
  const inputFields: string[] = inputSpecs.map((entry) => entry.field);
  const isValidSpecCoverage = cliInputSpecsRegistry[commandID].every(
    ({ field }) => isString(field) && inputFields.includes(field),
  );
  if (!isValidSpecCoverage) {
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
          message: `Expected a valid node, Received: ${tree}`,
        },
      };
    }
    if (tree.type !== "root") {
      return {
        error: {
          code: "INVALID_TREE",
          message: `Tree node must be of type root. Received node type:${tree.type}`,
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
          message: "Git command tree coverage is insufficient.",
        },
      };
    }
    return {};
  },
  isValidUserInput(params: string[], inputSpecs: InputSpecsMap[GitCommandID]) {
    if (params.length > inputSpecs.length) {
      return {
        error: {
          code: "INVALID_INPUT",
          message: `User input cannot exceed ${inputSpecs.length} argument${inputSpecs.length === 1 ? "" : "s"}.`,
        },
      };
    }
    for (let i = 0; i < inputSpecs.length; i++) {
      const entry = params[i] ? params[i] : undefined;
      const inputSpec = inputSpecs[i];
      const { field, isRequired, isValid } = inputSpec;
      if (isRequired && !isValid(entry)) {
        return {
          error: {
            code: "INVALID_INPUT",
            message: `Invalid input for field: ${String(field)}. Received: ${params[i]}.`,
          },
        };
      }
    }

    return {};
  },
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
          message: `Invalid node: ${node}`,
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
      error: { code: "INVALID_ID", message: "Command IDs are not unique." },
    };
  }
  return { commandIDs };
}
