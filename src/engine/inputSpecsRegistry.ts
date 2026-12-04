import { InputSpecificationsRegistry } from "../types.js";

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
const inputSpecsRegistry: InputSpecificationsRegistry = {
  "branch-list": [],
  "branch-create": [
    {
      field: "branchName",
      isRequired: true,
      isValid: isValidRefName,
      fieldName: "branch name",
    },
  ],
  "branch-delete": [
    {
      field: "branchName",
      isRequired: true,
      isValid: isValidRefName,
      fieldName: "branch name",
    },
  ],
  "branch-switch": [
    {
      field: "branchName",
      isRequired: true,
      isValid: isValidRefName,
      fieldName: "branch name",
    },
  ],
  "branch-rename": [
    {
      field: "currentBranchName",
      isRequired: true,
      isValid: isValidRefName,
      fieldName: "current branch name",
    },
    {
      field: "newBranchName",
      isRequired: true,
      isValid: isValidRefName,
      fieldName: "new branch name",
    },
  ],
  "tag-list": [],
  "tag-create-lightweight": [
    {
      field: "tagName",
      isRequired: true,
      isValid: isValidRefName,
      fieldName: "tag name",
    },
  ],
  "tag-create-annotated": [
    {
      field: "tagName",
      isRequired: true,
      isValid: isValidRefName,
      fieldName: "tag name",
    },
    {
      field: "tagMessage",
      isRequired: true,
      isValid: isValidTagMessage,
      fieldName: "tag message",
    },
  ],
  status: [],
};
export default inputSpecsRegistry;
