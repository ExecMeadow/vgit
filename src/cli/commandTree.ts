import { GitCommandTree } from "../types.js";

import commandRegistry from "../engine/commandRegistry.js";
import inputSpecsRegistry from "../engine/inputSpecsRegistry.js";

const program = "vgit";
const gitCommandTree: GitCommandTree = {
  type: "root",
  description: "Root of git command tree",
  branch: {
    type: "domain",
    description: "manage branches",
    list: {
      type: "command",
      id: "branch-list",
      description: "list git branches",
      usage: `${program} branch list`,
      inputSpecs: inputSpecsRegistry["branch-list"],
      execute: commandRegistry["branch-list"],
    },
    create: {
      type: "command",
      id: "branch-create",
      description: "create a branch",
      usage: `${program} branch create <branch-name>`,
      inputSpecs: inputSpecsRegistry["branch-create"],
      execute: commandRegistry["branch-create"],
    },
    delete: {
      type: "command",
      id: "branch-delete",
      description: "delete a branch",
      usage: `${program} branch delete <branch-name>`,
      inputSpecs: inputSpecsRegistry["branch-delete"],
      execute: commandRegistry["branch-delete"],
    },
    switch: {
      type: "command",
      id: "branch-switch",
      description: "switch to a branch",
      usage: `${program} branch switch <branch-name>`,
      inputSpecs: inputSpecsRegistry["branch-switch"],
      execute: commandRegistry["branch-switch"],
    },
    rename: {
      type: "command",
      id: "branch-rename",
      description: "rename a branch",
      usage: `${program} branch rename <current-branch-name> <new-branch-name>`,
      inputSpecs: inputSpecsRegistry["branch-rename"],
      execute: commandRegistry["branch-rename"],
    },
    //merge: { leaf },
    //track: { leaf },
  },
  tag: {
    type: "domain",
    description: "manage tags",
    list: {
      type: "command",
      id: "tag-list",
      description: "list git tags",
      usage: `${program} tag list`,
      inputSpecs: inputSpecsRegistry["tag-list"],
      execute: commandRegistry["tag-list"],
    },
    create: {
      type: "group",
      description: "create a tag",
      lightweight: {
        type: "command",
        id: "tag-create-lightweight",
        description: "create a lightweight tag",
        usage: `${program} tag create lightweight <tag-name>`,
        inputSpecs: inputSpecsRegistry["tag-create-lightweight"],
        execute: commandRegistry["tag-create-lightweight"],
      },
      annotated: {
        type: "command",
        id: "tag-create-annotated",
        description: "create an annotated tag",
        usage: `${program} tag create annotated <tag-name> <tag-message>`,
        inputSpecs: inputSpecsRegistry["tag-create-annotated"],
        execute: commandRegistry["tag-create-annotated"],
      },
    },
    //delete: {},
    //show: {},
  },
  status: {
    type: "command",
    id: "status",
    description:
      "display head status, up to date status, and working tree status",
    usage: "vgit status",
    inputSpecs: inputSpecsRegistry["status"],
    execute: commandRegistry["status"],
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
