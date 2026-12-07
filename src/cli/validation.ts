// validate.ts
import {
  Error,
  CLICommandTree,
  CLICommandNode,
  GitCommandID,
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
  //isFunction,
  //isBoolean,
  areEquivalentStringArrays,
} = utils;

import engineInputSchemas from "../engine/inputSchemas.js";
import engineCommandIDs from "../commandIDs.js";

// Engine validation.
export const treeValidation = {
  isValidNode,
  isValidCommandNode,
};
function isValidNode(
  node: unknown,
): node is CLICommandTree | CLICommandNode<GitCommandID> {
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
  if (!hasExactKeys(node, ["id", "type", "description", "usage"])) {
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
  return {};
}
function isValidCommandID(id: unknown): id is GitCommandID {
  const engineCommandIDs = Object.keys(engineInputSchemas);
  if (!isString(id)) {
    return false;
  }
  if (!engineCommandIDs.includes(id)) {
    return false;
  }
  return true;
}
function areValidSchemaOrders(schemaOrders: unknown) {
  if (!isObject(schemaOrders)) {
    return {
      error: {
        code: "INVALID_SCHEMA_ORDERS",
        message: `invalid schema orders type. Expected an object. Received: ${typeof schemaOrders}`,
      },
    };
  }
  for (const id of engineCommandIDs) {
    const order = schemaOrders[id];
    const { error: orderError } = isValidSchemaOrder(order, id);
    if (orderError) {
      return { error: orderError };
    }
  }
  return {};
}
function isValidSchemaOrder(order: unknown, id: GitCommandID) {
  if (!isArray(order)) {
    return {
      error: {
        code: "INVALID_SCHEMA_ORDER",
        message: `invalid schema order type. Expected an array. Received: ${typeof order}`,
      },
    };
  }
  if (!order.every((field) => isString(field))) {
    return {
      error: {
        code: "INVALID_SCHEMA_ORDER",
        message: `invalid schema order field type. Expected every field to be of type string.`,
      },
    };
  }
  if (!areEquivalentStringArrays(order, Object.keys(engineInputSchemas[id]))) {
    return {
      error: {
        code: "INVALID_SCHEMA_ORDER",
        message: `invalid schema order fields. Expected fields to match engine input schemas.`,
      },
    };
  }
  return {};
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
          message: "command tree coverage is insufficient.",
        },
      };
    }
    return {};
  },
  areValidSchemaOrders(schemaOrders: unknown): { error?: Error } {
    const { error: orderError } = areValidSchemaOrders(schemaOrders);
    if (orderError) {
      return { error: orderError };
    }
    return {};
  },
  isValidSchemaOrder(
    schemaOrder: unknown,
    id: GitCommandID,
  ): { error?: Error } {
    const { error: orderError } = isValidSchemaOrder(schemaOrder, id);
    if (orderError) {
      return { error: orderError };
    }
    return {};
  },
};

// Utility
function recurseCommandTree(
  tree: CLICommandTree,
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
