import { InputSpecificationsMap, GitCommandTree } from "../types.js";

import gitCommandRegistery from "./gitCommandRegistery.js";
const { branch, tag, status } = gitCommandRegistery;

import { utils } from "../validation.js";
const { isString } = utils;

/* Input Schemas */
// Map command ID to input specifications.
export const inputSpecsMap: InputSpecificationsMap = {
  "branch-list": [],
  "branch-create": [
    { field: "branchName", isRequired: true, isValid: isString },
  ],
  "branch-delete": [
    { field: "branchName", isRequired: true, isValid: isString },
  ],
  "tag-list": [],
  status: [],
};

const program = "vgit";
/* Git Command Tree */
const gitCommandTree: GitCommandTree = {
  type: "root",
  description: "Root of git command tree",
  branch: {
    type: "domain",
    description: "Manage branches",
    list: {
      type: "command",
      id: "branch-list",
      description: "List git branches",
      usage: `${program} branch list`,
      inputSpecs: inputSpecsMap["branch-list"],
      execute: branch.list,
    },
    create: {
      type: "command",
      id: "branch-create",
      description: "Create a branch",
      usage: `${program} branch create <branch-name>`,
      inputSpecs: inputSpecsMap["branch-create"],
      execute: branch.create,
    },
    delete: {
      type: "command",
      id: "branch-delete",
      description: "Delete a branch",
      usage: `${program} branch delete <branch-name>`,
      inputSpecs: inputSpecsMap["branch-delete"],
      execute: branch.delete,
    },
    //switch: { leaf },
    //    rename: { leaf },
    //    merge: { leaf },
    //    track: { leaf },
  },
  tag: {
    type: "domain",
    description: "Manage tags",
    list: {
      type: "command",
      id: "tag-list",
      description: "List git tags",
      usage: `${program} tag list`,
      inputSpecs: inputSpecsMap["tag-list"],
      execute: tag.list,
    },
    //  create: { annotated: {}, lightweight: {} },
    //  delete: {},
    //  show: {},
  },
  status: {
    type: "command",
    id: "status",
    description:
      "Display head status, up to date status, and working tree status",
    usage: "vgit status",
    inputSpecs: inputSpecsMap["status"],
    execute: status,
  },
  /*
  stash: {
    list: {},
    create: {},
    delete: {},
    apply: {},
  },
 */
};
export default gitCommandTree;
