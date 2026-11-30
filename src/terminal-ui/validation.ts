import { Error, TerminalUIMap, TerminalOutput } from "../types.js";

import { utils } from "../validation.js";
const {
  isObject,
  hasKeys,
  hasExactKeys,
  isString,
  isArray,
  isArrayOfStrings,
  //isArrayOfObjects,
  isFunction,
} = utils;

import { commandIDs } from "../gitCommandTree.js";

// UI Validation
export const uiValidation = {
  isValidTerminalOutput,
  isArrayOfTerminalOutputs,
};
function isValidTerminalOutputType(type: unknown) {
  const allowedTypes = ["text", "heading", "list", "label-value"];
  if (!isString(type)) {
    return false;
  }
  if (!allowedTypes.includes(type)) {
    return false;
  }
  return true;
}
function isValidTerminalOutput(
  terminalOutput: unknown,
): terminalOutput is TerminalOutput {
  if (!isObject(terminalOutput)) {
    return false;
  }
  if (!isValidTerminalOutputType(terminalOutput.type)) {
    return false;
  }
  // Type text.
  if (terminalOutput.type === "text") {
    const keys = Object.keys(terminalOutput);
    if (!hasKeys(terminalOutput, ["type", "value"])) {
      return false;
    }
    if (keys.length === 3 && !keys.includes("style")) {
      return false;
    }
    const { style, value } = terminalOutput;
    if ("style" in terminalOutput && !isString(style)) {
      return false;
    }
    if (!isString(value)) {
      return false;
    }
    // Type heading.
  } else if (terminalOutput.type === "heading") {
    if (!hasExactKeys(terminalOutput, ["type", "value"])) {
      return false;
    }
    const { value } = terminalOutput;
    if (!isString(value)) {
      return false;
    }
    // Type list.
  } else if (terminalOutput.type === "list") {
    if (!hasExactKeys(terminalOutput, ["type", "style", "values"])) {
      return false;
    }
    const { style, values } = terminalOutput;
    if (!isString(style) || (style !== "indented" && style !== "numbered")) {
      return false;
    }
    if (!isArray(values)) {
      return false;
    }
    if (!isArrayOfStrings(values)) {
      return false;
    }
    // Type label-value
  } else if (terminalOutput.type === "label-value") {
    if (!hasExactKeys(terminalOutput, ["type", "label", "value"])) {
      return false;
    }
    const { label, value } = terminalOutput;
    if (!isString(label)) {
      return false;
    }
    if (!isString(value)) {
      return false;
    }
  }
  return true;
}
function isArrayOfTerminalOutputs(
  terminalOutputs: unknown[],
): terminalOutputs is TerminalOutput[] {
  return terminalOutputs.every((output) => isValidTerminalOutput(output));
}
function isTerminalUIMap(uiMap: unknown): uiMap is TerminalUIMap {
  if (!isObject(uiMap)) {
    return false;
  }
  if (!isValidCoverage(uiMap)) {
    return false;
  }
  return true;
}
function isValidCoverage(uiMap: Record<string, unknown>) {
  if (!hasExactKeys(uiMap, commandIDs)) {
    return false;
  }
  for (const commandId of commandIDs) {
    if (!isObject(uiMap[commandId])) {
      return false;
    }
    if (!hasExactKeys(uiMap[commandId], ["present"])) {
      return false;
    }
    if (!isFunction(uiMap[commandId].present)) {
      return false;
    }
  }
  return true;
}

export const verify = {
  areValidTerminalOutputs(outputs: unknown): { error?: Error } {
    if (!isArray(outputs) || !isArrayOfTerminalOutputs(outputs)) {
      return {
        error: {
          code: "INVALID_OUTPUT",
          message: `Terminal output array is invalid. Received: ${outputs}`,
        },
      };
    }
    return {};
  },
  isValidTerminalUIMap(uiMap: unknown) {
    if (!isTerminalUIMap(uiMap)) {
      return {
        error: { code: "INVALID_MAP", message: "Invalid terminal ui map." },
      };
    }
    return {};
  },
};
