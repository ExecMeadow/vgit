import { InputSchemaOrder } from "../types.js";

const inputSchemaOrder: InputSchemaOrder = {
  "branch-list": [],
  "branch-create": ["branchName"],
  "branch-delete": ["branchName"],
  "branch-switch": ["branchName"],
  "branch-rename": ["currentBranchName", "newBranchName"],
  "tag-list": [],
  "tag-create-lightweight": ["tagName"],
  "tag-create-annotated": ["tagName", "tagMessage"],
  status: [],
};

export default inputSchemaOrder;
