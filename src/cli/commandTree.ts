import { CLICommandTree } from "../types.js";

const program = "vgit";
const commandTree: CLICommandTree = {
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
    },
    create: {
      type: "command",
      id: "branch-create",
      description: "create a branch",
      usage: `${program} branch create <branch-name>`,
    },
    delete: {
      type: "command",
      id: "branch-delete",
      description: "delete a branch",
      usage: `${program} branch delete <branch-name>`,
    },
    switch: {
      type: "command",
      id: "branch-switch",
      description: "switch to a branch",
      usage: `${program} branch switch <branch-name>`,
    },
    rename: {
      type: "command",
      id: "branch-rename",
      description: "rename a branch",
      usage: `${program} branch rename <current-branch-name> <new-branch-name>`,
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
    },
    create: {
      type: "group",
      description: "create a tag",
      lightweight: {
        type: "command",
        id: "tag-create-lightweight",
        description: "create a lightweight tag",
        usage: `${program} tag create lightweight <tag-name>`,
      },
      annotated: {
        type: "command",
        id: "tag-create-annotated",
        description: "create an annotated tag",
        usage: `${program} tag create annotated <tag-name> <tag-message>`,
      },
    },
    delete: {
      type: "command",
      id: "tag-delete",
      description: "delete a tag",
      usage: `${program} tag delete <tag-name>`,
    },
    show: {
      type: "command",
      id: "tag-show",
      description: "show tag metadata",
      usage: `${program} tag show <tag-name>`,
    },
  },
  stash: {
    type: "domain",
    description: "manage stashes",
    list: {
      type: "command",
      id: "stash-list",
      description: "list stashes",
      usage: `${program} stash list`,
    },
    //create: {},
    //delete: {},
    //apply: {},
  },
  status: {
    type: "command",
    id: "status",
    description:
      "display head status, up to date status, and working tree status",
    usage: "vgit status",
  },
};
export default commandTree;
