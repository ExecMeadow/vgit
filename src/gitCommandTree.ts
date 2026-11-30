import git from "isomorphic-git";
import {
  InputOutputContracts as IO,
  InputSpecificationsMap,
  GitCommandTree,
  GitCommand,
  GitCommandID,
  EnvironmentContext as EnvContext,
} from "./types.js";
import { utils } from "./validation.js";
import resolveStatusMatrix from "./engine/resolveStatusMatrix.js";

const { isString } = utils;
const regex = {
  branchName: /^[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*$/,
};

/* Git Command Registry */
// Branch
const branch = {
  list: (async (commandInput, context) => {
    const { fs, dir } = context;
    try {
      const branchList = await git.listBranches({ fs, dir });
      const currentBranch = await git.currentBranch({ fs, dir, test: true });
      return {
        data: {
          branchList,
          currentBranch: currentBranch ?? undefined,
        },
      };
    } catch (err: unknown) {
      return { error: { code: "FAILED_EXECUTION", message: `${err}` } };
    }
  }) satisfies GitCommand<"branch-list">["execute"],
  create: (async (commandInput, context) => {
    const { fs, dir } = context;
    const { branchName: givenBranchName } = commandInput;
    const branchList = await git.listBranches({ fs, dir });
    const isValidBranchName = regex.branchName.test(givenBranchName);
    if (branchList.length === 0) {
      return {
        error: {
          code: "FAILED_EXECUTION",
          message: `Failed to create a branch. Expected an initial commit, no commit not found.`,
        },
      };
    } else if (!isValidBranchName) {
      return {
        error: {
          code: "FAILED_EXECUTION",
          message: `Invalid branch name. Received: '${givenBranchName}'`,
        },
      };
    }
    try {
      await git.branch({ fs, dir, ref: givenBranchName });
      return { data: { createdBranchName: givenBranchName } };
    } catch (err: unknown) {
      return { error: { code: "FAILED_EXECUTION", message: `${err}` } };
    }
  }) satisfies GitCommand<"branch-create">["execute"],
  delete: (async (
    commandInput: IO["branch-delete"]["input"],
    context: EnvContext,
  ) => {
    const { fs, dir } = context;
    const { branchName: givenBranchName } = commandInput;
    try {
      const branchList = await git.listBranches({ fs, dir });
      // if branch exists, delete it.
      if (branchList.includes(givenBranchName)) {
        const oid = await git.resolveRef({
          fs,
          dir,
          ref: `refs/heads/${givenBranchName}`,
        });
        await git.deleteBranch({ fs, dir, ref: givenBranchName });
        return {
          data: { deletedBranchName: givenBranchName, oid: oid.slice(0, 7) },
        };
      } else {
        return {
          error: {
            code: "FAILED_EXECUTION",
            message: `Branch '${givenBranchName}' does not exist.`,
          },
        };
      }
    } catch (err: unknown) {
      return { error: { code: "FAILED_EXECUTION", message: `${err}` } };
    }
  }) satisfies GitCommand<"branch-delete">["execute"],
};

// Tag
const tag = {
  list: (async (commandInput, context) => {
    const { fs, dir } = context;
    try {
      // Fetch tag list.
      const tagList = await git.listTags({ fs, dir });
      // Return data.
      return {
        data: {
          tagList,
        },
      };
      // Catch error.
    } catch (err: unknown) {
      return { error: { code: "FAILED_EXECUTION", message: `${err}` } };
    }
  }) satisfies GitCommand<"tag-list">["execute"],
};

// Status
const status: GitCommand<"status">["execute"] = async (
  commandInput,
  context,
) => {
  const { fs, dir } = context;
  // Fetch head status.
  async function getHeadStatus() {
    // git-current-branch: Name of branch or undefined when head is detached.
    const branchList = await git.listBranches({ fs, dir });
    const branchName = await git.currentBranch({
      fs,
      dir,
      test: true,
      fullname: false,
    });
    if (branchList.length > 0) {
      const oid = await git.resolveRef({ fs, dir, ref: "HEAD" });
      return branchName
        ? { kind: "attached" as const, branchName, oid: oid.slice(0, 7) }
        : { kind: "detached" as const, oid: oid.slice(0, 7) };
    } else {
      const branchName = await git.currentBranch({ fs, dir, fullname: false });
      return { kind: "unborn" as const, branchName: branchName ?? "" };
    }
  }
  // Fetch and compare local versus remote.
  async function getUpToDateStatus() {
    const localRef = await git.currentBranch({
      fs,
      dir,
      test: true,
      fullname: true,
    });
    if (localRef) {
      const branchName = localRef.slice("refs/heads/".length);
      const remoteAlias = await git.getConfig({
        fs,
        dir,
        path: `branch.${branchName}.remote`,
      });
      const remoteBranchRef = await git.getConfig({
        fs,
        dir,
        path: `branch.${branchName}.merge`,
      });
      if (remoteAlias && remoteBranchRef) {
        const remoteBranch = remoteBranchRef.slice("refs/heads/".length);
        const remoteRef = `refs/remotes/${remoteAlias}/${remoteBranch}`;
        const localOID = await git.resolveRef({ fs, dir, ref: localRef });
        const remoteOID = await git.resolveRef({ fs, dir, ref: remoteRef });
        const upToDateStatus =
          localOID === remoteOID
            ? {
                kind: "upToDate" as const,
                branchName,
                remote: `${remoteAlias}/${remoteBranch}`,
              }
            : undefined;
        return upToDateStatus;
      }
    }
    return undefined;
  }
  // Fetch working tree status.
  async function getWorkingTreeStatus() {
    const statusMatrix = await git.statusMatrix({ fs, dir });
    const workingTreeStatus = resolveStatusMatrix(statusMatrix);
    return workingTreeStatus;
  }
  try {
    const headStatus = await getHeadStatus();
    const upToDateStatus = await getUpToDateStatus();
    const workingTreeStatus = await getWorkingTreeStatus();
    return {
      data: { headStatus, upToDateStatus, workingTreeStatus },
    };
  } catch (err: unknown) {
    return { error: { code: "FAILED_GIT_COMMAND", message: `${err}` } };
  }
};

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
export const commandIDs = Object.keys(inputSpecsMap) as GitCommandID[];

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
