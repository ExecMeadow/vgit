import {
  InputOutputContracts as IO,
  GitCommand,
  GitCommandID,
  EnvironmentContext as EnvContext,
} from "../types.js";

import git from "isomorphic-git";
import resolveStatusMatrix from "./resolveStatusMatrix.js";

/*
function isGitWhitespace(code: number) {
  return (
    code === 0x09 || // tab
    code === 0x0b || // vertical tab
    code === 0x0c || // form feed
    code === 0x0d || // carriage return
    code === 0x20
  ); // space
}
function removeTrailingWhitespace(line: string) {
  let end = line.length;

  while (end > 0 && isGitWhitespace(line.charCodeAt(end - 1))) {
    end--;
  }
  return line.slice(0, end);
}
function stripTagMessage(message: string, commentChar = "#") {
  const cleaned = message
    .split("\n")
    .filter((line) => !line.startsWith(commentChar))
    .map(removeTrailingWhitespace)
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/^\n+|\n+$/g, "");
  // replace 1: collapse excessive blank lines
  // replace 2: remove surrounding blank lines

  return cleaned ? `${cleaned}\n` : "";
}
*/

async function verifyInitCommit(context: EnvContext) {
  const { fs, dir } = context;
  try {
    const branchList = await git.listBranches({ fs, dir });
    if (branchList.length === 0) {
      return {
        error: { code: "FAILED_EXECUTION", message: "No commit object found." },
      };
    }
  } catch (err: unknown) {
    return { error: { code: "FAILED_EXECUTION", message: `${err}` } };
  }
  return {};
}

const gitCommandRegistry: { [ID in GitCommandID]: GitCommand<ID> } = {
  /* Branch */
  "branch-list": async (commandInput, context) => {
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
  },
  "branch-create": async (commandInput, context) => {
    const { fs, dir } = context;
    const { branchName: givenBranchName } = commandInput;
    try {
      const { error: initError } = await verifyInitCommit(context);
      if (initError) {
        return {
          error: {
            code: "FAILED_EXECUTION",
            message: `Failed to create branch '${givenBranchName}'. ${initError.message}`,
          },
        };
      }
      await git.branch({ fs, dir, ref: givenBranchName });
      return { data: { createdBranchName: givenBranchName } };
    } catch (err: unknown) {
      return { error: { code: "FAILED_EXECUTION", message: `${err}` } };
    }
  },
  "branch-delete": async (
    commandInput: IO["branch-delete"]["input"],
    context: EnvContext,
  ) => {
    const { fs, dir } = context;
    const { branchName: givenBranchName } = commandInput;
    try {
      // Check that branch exists:
      const branchList = await git.listBranches({ fs, dir });
      if (!branchList.includes(givenBranchName)) {
        return {
          error: {
            code: "FAILED_EXECUTION",
            message: `Branch '${givenBranchName}' does not exist.`,
          },
        };
      }
      // Check that we are not deleting the current branch:
      const currentBranch = await git.currentBranch({
        fs,
        dir,
        test: true,
        fullname: false,
      });
      if (currentBranch === givenBranchName) {
        return {
          error: {
            code: "FAILED_EXECUTION",
            message: `Cannot delete a checked out branch. You are currently on branch: '${givenBranchName}'.`,
          },
        };
      }
      // Delete branch:
      const oid = await git.resolveRef({
        fs,
        dir,
        ref: `refs/heads/${givenBranchName}`,
      });
      await git.deleteBranch({ fs, dir, ref: givenBranchName });
      return {
        data: { deletedBranchName: givenBranchName, oid },
      };
    } catch (err: unknown) {
      return { error: { code: "FAILED_EXECUTION", message: `${err}` } };
    }
  },
  "branch-switch": async (
    commandInput: IO["branch-switch"]["input"],
    context: EnvContext,
  ) => {
    const { fs, dir } = context;
    const { branchName: givenBranchName } = commandInput;
    try {
      // Check that branch exists:
      const branchList = await git.listBranches({ fs, dir });
      if (!branchList.includes(givenBranchName)) {
        return {
          error: {
            code: "FAILED_EXECUTION",
            message: `Branch '${givenBranchName}' does not exist.`,
          },
        };
      }
      // Rename branch:
      await git.checkout({ fs, dir, ref: givenBranchName });
      return {
        data: { switchedToBranchName: givenBranchName },
      };
    } catch (err: unknown) {
      return { error: { code: "FAILED_EXECUTION", message: `${err}` } };
    }
  },
  "branch-rename": async (
    commandInput: IO["branch-rename"]["input"],
    context: EnvContext,
  ) => {
    const { fs, dir } = context;
    const { currentBranchName, newBranchName } = commandInput;
    try {
      const branchList = await git.listBranches({ fs, dir });
      // Check that the current branch exists:
      if (!branchList.includes(currentBranchName)) {
        return {
          error: {
            code: "FAILED_EXECUTION",
            message: `Branch '${currentBranchName}' does not exist.`,
          },
        };
      }
      // Check that the new branch name does not already exist:
      if (branchList.includes(newBranchName)) {
        return {
          error: {
            code: "FAILED_EXECUTION",
            message: `Branch name '${newBranchName}' is already in use.`,
          },
        };
      }
      // Rename branch:
      await git.renameBranch({
        fs,
        dir,
        ref: newBranchName,
        oldref: currentBranchName,
      });
      return {
        data: { originalBranchName: currentBranchName, newBranchName },
      };
    } catch (err: unknown) {
      return { error: { code: "FAILED_EXECUTION", message: `${err}` } };
    }
  },
  /* Tag */
  "tag-list": async (commandInput, context) => {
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
  },
  "tag-create-lightweight": async (commandInput, context) => {
    const { fs, dir } = context;
    const { tagName: givenTagName } = commandInput;
    try {
      const { error: initError } = await verifyInitCommit(context);
      if (initError) {
        return {
          error: {
            code: "FAILED_EXECUTION",
            message: `Failed to create tag '${givenTagName}'. ${initError.message}`,
          },
        };
      }
      // Check that tag name does not already exist:
      const tagList = await git.listTags({ fs, dir });
      if (tagList.includes(givenTagName)) {
        return {
          error: {
            code: "FAILED_EXECUTION",
            message: `Tag name '${givenTagName}' is already in use.`,
          },
        };
      }
      await git.tag({ fs, dir, ref: givenTagName });
      return { data: { createdTagName: givenTagName } };
    } catch (err: unknown) {
      return { error: { code: "FAILED_EXECUTION", message: `${err}` } };
    }
  },
  "tag-create-annotated": async (commandInput, context) => {
    const { fs, dir } = context;
    const { tagName: givenTagName, tagMessage: givenTagMessage } = commandInput;
    try {
      const { error: initError } = await verifyInitCommit(context);
      if (initError) {
        return {
          error: {
            code: "FAILED_EXECUTION",
            message: `Failed to create tag '${givenTagName}'. ${initError.message}`,
          },
        };
      }
      // Check that tag name does not already exist:
      const tagList = await git.listTags({ fs, dir });
      if (tagList.includes(givenTagName)) {
        return {
          error: {
            code: "FAILED_EXECUTION",
            message: `Tag name '${givenTagName}' is already in use.`,
          },
        };
      }
      await git.annotatedTag({
        fs,
        dir,
        ref: givenTagName,
        message: givenTagMessage,
      });
      return {
        data: {
          createdTagName: givenTagName,
          createdTagMessage: givenTagMessage,
        },
      };
    } catch (err: unknown) {
      return { error: { code: "FAILED_EXECUTION", message: `${err}` } };
    }
  },
  "tag-delete": async (commandInput, context) => {
    const { fs, dir } = context;
    const { tagName: givenTagName } = commandInput;
    try {
      // Check that tag exists:
      const tagList = await git.listTags({ fs, dir });
      if (!tagList.includes(givenTagName)) {
        return {
          error: {
            code: "FAILED_EXECUTION",
            message: `Tag '${givenTagName}' does not exist.`,
          },
        };
      }
      // Delete tag:
      const oid = await git.resolveRef({
        fs,
        dir,
        ref: `refs/tags/${givenTagName}`,
      });
      await git.deleteTag({ fs, dir, ref: givenTagName });
      return {
        data: { deletedTagName: givenTagName, oid },
      };
    } catch (err: unknown) {
      return { error: { code: "FAILED_EXECUTION", message: `${err}` } };
    }
  },
  "tag-show": async (commandInput, context) => {
    const { fs, dir } = context;
    const { tagName: givenTagName } = commandInput;
    try {
      // Check that tag exists:
      const tagList = await git.listTags({ fs, dir });
      if (!tagList.includes(givenTagName)) {
        return {
          error: {
            code: "FAILED_EXECUTION",
            message: `Tag '${givenTagName}' does not exist.`,
          },
        };
      }
      // Show tag:
      const tag_oid = await git.resolveRef({
        fs,
        dir,
        ref: `refs/tags/${givenTagName}`,
      });
      const tag_metadata = await git.readObject({
        fs,
        dir,
        oid: tag_oid,
        format: "parsed",
      });
      if (tag_metadata.type === "tag" && tag_metadata.format === "parsed") {
        // Annotated tag.
        const { type, object: oid, message, tagger } = tag_metadata.object;
        const { name, email, timestamp } = tagger;
        return {
          data: {
            tag: {
              kind: "annotated",
              name: givenTagName,
              target: { type, oid },
            },
            annotation: {
              message,
              timestamp,
              tagger: { name, email },
            },
          },
        };
      } else {
        const { type, oid } = tag_metadata;
        // Lightweight tag.
        return {
          data: {
            tag: {
              kind: "lightweight",
              name: givenTagName,
              target: { type, oid },
            },
          },
        };
      }
    } catch (err: unknown) {
      return { error: { code: "FAILED_EXECUTION", message: `${err}` } };
    }
  },
  /* Stash */
  "stash-list": async (commandInput, context) => {
    const { fs, dir } = context;
    try {
      // Isomorphic-git: JSDocs bug. Use 'as unknown as string[]' until bug is fixed.
      const stashList = (await git.stash({
        fs,
        dir,
        op: "list",
      })) as unknown as string[];
      const parsedList: IO["stash-list"]["output"]["stashList"] = [];
      for (const stash of stashList) {
        const matches = stash.match(
          /^stash@\{(\d+)\}: (?:WIP on|On) (.+?): (.*)$/,
        );
        const fallbackMatches = stash.match(/^stash@\{(\d+)}: (.*)$/);
        if (matches) {
          const index = Number(matches[1]);
          const branch = matches[2]
            ? { kind: "attached" as const, name: matches[2] }
            : { kind: "detached" as const };
          const message = matches[3];
          parsedList.push({ index, branch, message });
        } else if (fallbackMatches) {
          const index = Number(fallbackMatches[1]);
          const message = fallbackMatches[2];
          parsedList.push({ index, message });
        } else {
          return {
            error: {
              code: "FAILED_EXECUTION",
              message: "Unexpected format: " + stash,
            },
          };
        }
      }
      return { data: { stashList: parsedList } };
    } catch (err: unknown) {
      return { error: { code: "FAILED_GIT_COMMAND", message: `${err}` } };
    }
  },
  /* Status */
  status: async (commandInput, context) => {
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
          ? { kind: "attached" as const, branchName, oid }
          : { kind: "detached" as const, oid };
      } else {
        const branchName = await git.currentBranch({
          fs,
          dir,
          fullname: false,
        });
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
          function isUpToDate(localOID: string, remoteOID: string) {
            return localOID === remoteOID;
          }
          async function isAhead(localOID: string, remoteOID: string) {
            return await git.isDescendent({
              fs,
              dir,
              oid: localOID,
              ancestor: remoteOID,
            });
          }
          async function isBehind(localOID: string, remoteOID: string) {
            return await git.isDescendent({
              fs,
              dir,
              oid: remoteOID,
              ancestor: localOID,
            });
          }
          const remote = `${remoteAlias}/${remoteBranch}`;
          return isUpToDate(localOID, remoteOID)
            ? {
                kind: "upToDate" as const,
                branchName,
                remote,
              }
            : (await isAhead(localOID, remoteOID))
              ? { kind: "ahead" as const, branchName, remote }
              : (await isBehind(localOID, remoteOID))
                ? { kind: "behind" as const, branchName, remote }
                : { kind: "diverged" as const, branchName, remote };
        } else {
          // no remote
          return { kind: "none" as const, branchName };
        }
      }
      // something went wrong
      return { kind: "none" as const, branchName: "" };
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
  },
};
export default gitCommandRegistry;
