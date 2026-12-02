import { InputSpecificationsRegistry } from "../types.js";

import { utils } from "../validation.js";
const { isString } = utils;

// Map command ID to input specifications.
const inputSpecsRegistry: InputSpecificationsRegistry = {
  "branch-list": [],
  "branch-create": [
    { field: "branchName", isRequired: true, isValid: isString },
  ],
  "branch-delete": [
    { field: "branchName", isRequired: true, isValid: isString },
  ],
  "branch-switch": [
    { field: "branchName", isRequired: true, isValid: isString },
  ],
  "tag-list": [],
  status: [],
};
export default inputSpecsRegistry;
