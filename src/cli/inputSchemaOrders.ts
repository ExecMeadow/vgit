import { InputSchemasOrder } from "../types.js";

const inputSchemasOrder: InputSchemasOrder = {
  "branch-list": [],
  "branch-create": ["branchName"],
  "branch-delete": ["branchName"],
  "branch-switch": ["branchName"],
  "branch-rename": ["currentBranchName", "newBranchName"],
  "tag-list": [],
  "tag-create-lightweight": ["tagName"],
  "tag-create-annotated": ["tagName", "tagMessage"],
  "tag-delete": ["tagName"],
  "tag-show": ["tagName"],
  "stash-list": [],
  status: [],
};

export default inputSchemasOrder;
