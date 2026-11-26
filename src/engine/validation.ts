// validate.ts
import {
  Error,
  GitCommandTree,
  GitCommand,
  GitCommandID,
  InputSchema,
} from "../types.js";

import { utils } from "../validation.js";
const {
  isObject,
  hasKeys,
  hasExactKeys,
  isString,
  //isArray,
  //isArrayOfStrings,
  //isArrayOfObjects,
  isFunction,
} = utils;

import { inputSchema as engineInputSchema } from "../gitCommandTree.js";
const commandIDs = Object.keys(engineInputSchema);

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
function isValidCommandNode(node: unknown) {
  if (!isValidNode(node)) {
    return false;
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
    return false;
  }
  if (!isValidCommandID(node.id)) {
    return false;
  }
  if (node.type !== "command") {
    return false;
  }
  if (!isString(node.usage)) {
    return false;
  }
  if (!isValidInputSchema(node.inputSchema, node.id)) {
    return false;
  }
  if (!isFunction(node.execute)) {
    return false;
  }
  return true;
}
function isValidCommandID(id: unknown): id is GitCommandID {
  if (!isString(id)) {
    return false;
  }
  if (!commandIDs.includes(id)) {
    return false;
  }
  return true;
}
function isValidInputSchema(
  inputSchema: unknown,
  commandID: GitCommandID,
): inputSchema is InputSchema {
  if (!isObject(inputSchema)) {
    return false;
  }
  if (inputSchema !== engineInputSchema[commandID]) {
    return false;
  }
  return true;
}

function isValidUserInput<Id extends GitCommandID>(
  userInput: unknown,
  inputSchema: InputSchema[Id],
) {
  if (!isObject(userInput)) {
    return false;
  }
  const inputEntries = Object.entries(inputSchema);
  for (const [key, entry] of inputEntries) {
    // required and exists
    if (entry.isRequired && !userInput[key]) {
      return false;
    }
    // valid regardless required or not
    if (!entry.isValid(userInput[key])) {
      return false;
    }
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
    if (tree.type === "command") {
      return {
        error: {
          code: "INVALID_TREE",
          message: `Received node of type command instead of group.`,
        },
      };
    }
    const { error: treeError } = recurseCommandTree(tree);
    if (treeError) {
      return { error: treeError };
    }
    return {};
  },
  isValidUserInput(userInput: unknown, inputSchema: InputSchema[GitCommandID]) {
    const isValid = isValidUserInput(userInput, inputSchema);
    if (!isValid) {
      return {
        error: {
          code: "INVALID_USER_INPUT",
          message: `Invalid user input. Expected schema: ${JSON.stringify(inputSchema)} Received input: ${JSON.stringify(userInput)}`,
        },
      };
    }
    return {};
  },
};

// Utility
function recurseCommandTree(
  tree: GitCommandTree,
  commandIDs: string[] = [],
): { error?: Error } {
  // Traverse command tree.
  const nextNodesArray = Object.values(tree);
  for (const node of nextNodesArray) {
    // Skip properties.
    if (!node || typeof node === "string") {
      continue;
    }
    // Halt once command is detected.
    if (node.type === "command") {
      if (!isValidCommandNode(node)) {
        return {
          error: {
            code: "INVALID_NODE",
            message: `Invalid command node: ${JSON.stringify(node)}`,
          },
        };
      }
      commandIDs.push(node.id);
      continue;
    } else if (!isValidNode(node)) {
      return {
        error: {
          code: "INVALID_NODE",
          message: `Invalid group node: ${node}`,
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
  return {};
}
