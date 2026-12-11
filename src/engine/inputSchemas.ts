import { InputSchemas } from "../types.js";

import { utils } from "../validation.js";
const { isString } = utils;

function isValidTagMessage(message: unknown) {
  return isString(message) && !message.includes("\0");
}

function isValidRefName(refName: unknown) {
  if (!isString(refName) || refName.length === 0) {
    return false;
  }
  if (refName === "HEAD" || refName.startsWith("-")) {
    return false;
  }
  if (refName.endsWith(".")) {
    return false;
  }
  if (refName.includes("..") || refName.includes("@{")) {
    return false;
  }
  const invalidCharacters = new Set(["~", "^", ":", "?", "*", "[", "\\"]);
  for (const character of refName) {
    const code = character.charCodeAt(0);
    if (code <= 0x20 || code === 0x7f || invalidCharacters.has(character)) {
      return false;
    }
  }
  return refName
    .split("/")
    .every(
      (part) =>
        part.length > 0 && !part.startsWith(".") && !part.endsWith(".lock"),
    );
}

// Map command ID to input specifications.
const inputSchemas: InputSchemas = {
  "branch-list": {},
  "branch-create": {
    branchName: {
      isRequired: true,
      isValid: isValidRefName,
    },
  },
  "branch-delete": {
    branchName: {
      isRequired: true,
      isValid: isValidRefName,
    },
  },
  "branch-switch": {
    branchName: {
      isRequired: true,
      isValid: isValidRefName,
    },
  },
  "branch-rename": {
    currentBranchName: {
      isRequired: true,
      isValid: isValidRefName,
    },
    newBranchName: {
      isRequired: true,
      isValid: isValidRefName,
    },
  },
  "tag-list": {},
  "tag-create-lightweight": {
    tagName: {
      isRequired: true,
      isValid: isValidRefName,
    },
  },
  "tag-create-annotated": {
    tagName: {
      isRequired: true,
      isValid: isValidRefName,
    },
    tagMessage: {
      isRequired: true,
      isValid: isValidTagMessage,
    },
  },
  "tag-delete": {
    tagName: {
      isRequired: true,
      isValid: isValidRefName,
    },
  },
  "tag-show": {
    tagName: {
      isRequired: true,
      isValid: isValidRefName,
    },
  },
  "stash-list": {},
  status: {},
};
export default inputSchemas;
