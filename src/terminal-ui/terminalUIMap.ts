import {
  TerminalUIMap,
  TerminalOutput,
  InputOutputContracts as IO,
  GitCommandID,
  Error,
} from "../types.js";

// Function: get terminal UI.
// given: git-command-id and command output data
// return: terminal ui or a missing data error
export function getTerminalUI<ID extends GitCommandID>(
  id: ID,
  commandOutput: IO[ID]["output"],
): { error: Error; ui?: never } | { ui: TerminalOutput[]; error?: never } {
  return { ui: terminalUIMap[id].present(commandOutput) };
}

function trimOID(oid: string) {
  return oid.slice(0, 7);
}

// UI Map: command-id maps to terminal UI.
const terminalUIMap: TerminalUIMap = {
  "branch-list": {
    present: (commandOutput: IO["branch-list"]["output"]) => {
      const { branchList, currentBranch } = commandOutput;
      const displayedBranchList = branchList.map((branch) =>
        currentBranch === branch ? `${branch} (current branch)` : branch,
      );
      const output: TerminalOutput[] = [
        { type: "heading", value: "Branches:" },
        {
          type: "text",
          style: "indented",
          value: `${displayedBranchList.length} branch${isPlural(displayedBranchList) ? "es" : ""} found.`,
        },
      ];
      if (branchList.length > 0) {
        output.push({
          type: "list",
          style: "indented",
          values: displayedBranchList,
        });
      }
      return output;
    },
  },
  "branch-create": {
    present: (commandOutput: IO["branch-create"]["output"]) => {
      const { createdBranchName } = commandOutput;
      return [
        { type: "text", value: `Created branch '${createdBranchName}'.` },
      ];
    },
  },
  "branch-delete": {
    present: (commandOutput: IO["branch-delete"]["output"]) => {
      const { deletedBranchName, oid } = commandOutput;
      return [
        {
          type: "text",
          value: `Deleted branch '${deletedBranchName}' (was ${trimOID(oid)}).`,
        },
      ];
    },
  },
  "branch-switch": {
    present: (commandOutput: IO["branch-switch"]["output"]) => {
      const { switchedToBranchName } = commandOutput;
      return [
        {
          type: "text",
          value: `Switched to branch '${switchedToBranchName}'.`,
        },
      ];
    },
  },
  "branch-rename": {
    present: (commandOutput: IO["branch-rename"]["output"]) => {
      const { originalBranchName, newBranchName } = commandOutput;
      return [
        {
          type: "text",
          value: `Renamed branch '${originalBranchName}' to '${newBranchName}'.`,
        },
      ];
    },
  },
  "tag-list": {
    present: (commandOutput: IO["tag-list"]["output"]) => {
      const { tagList } = commandOutput;
      const output: TerminalOutput[] = [
        { type: "heading", value: "Tags:" },
        {
          type: "text",
          style: "indented",
          value: `${tagList.length} tag${isPlural(tagList) ? "s" : ""} found.`,
        },
      ];
      if (tagList.length > 0) {
        output.push({ type: "list", style: "indented", values: tagList });
      }
      return output;
    },
  },
  "tag-create-lightweight": {
    present: (commandOutput: IO["tag-create-lightweight"]["output"]) => {
      const { createdTagName } = commandOutput;
      return [
        {
          type: "text",
          value: `Created lightweight tag '${createdTagName}'.`,
        },
      ];
    },
  },
  "tag-create-annotated": {
    present: (commandOutput: IO["tag-create-annotated"]["output"]) => {
      const { createdTagName } = commandOutput;
      return [
        {
          type: "text",
          value: `Created annotated tag '${createdTagName}'.`,
        },
      ];
    },
  },
  "tag-delete": {
    present: (commandOutput: IO["tag-delete"]["output"]) => {
      const { deletedTagName, oid } = commandOutput;
      return [
        {
          type: "text",
          value: `Deleted tag '${deletedTagName}' (was ${trimOID(oid)}).`,
        },
      ];
    },
  },
  "tag-show": {
    present: (commandOutput: IO["tag-show"]["output"]) => {
      const { tag } = commandOutput;
      const { name: tagName, kind: tagType, target } = tag;
      const output: TerminalOutput[] = [
        {
          type: "text",
          value: "Tag: '" + tagName + "', type: '" + tagType + "'.",
        },
        {
          type: "text",
          value:
            "Target: '" + target.type + "', ID: '" + trimOID(target.oid) + "'.",
        },
      ];
      if ("annotation" in commandOutput) {
        const { annotation } = commandOutput;
        const { message, timestamp, tagger } = annotation;
        // multiply timestamp by 1000 to go from seconds to milliseconds
        const timestampDate = new Date(timestamp * 1000);
        output.push({
          type: "text",
          value:
            "Tagger: '" + tagger.name + "', email: '" + tagger.email + "'.",
        });
        output.push({ type: "text", value: "" });
        output.push({ type: "heading", value: "Message:" });
        output.push({ type: "text", style: "indented", value: message.trim() });
        output.push({ type: "text", value: "" });
        output.push({
          type: "label-value",
          label: "Timestamp",
          value: "'" + timestampDate.toLocaleString() + "'.",
        });
      }
      return output;
    },
  },
  "stash-list": {
    present: (commandOutput: IO["stash-list"]["output"]) => {
      const { stashList } = commandOutput;
      const output: TerminalOutput[] = [
        { type: "heading", value: "Stashes:" },
        {
          type: "text",
          style: "indented",
          value: `${stashList.length} stash${isPlural(stashList) ? "es" : ""} found.`,
        },
      ];
      if (stashList.length > 0) {
        const values: string[] = [];
        for (const { index, branch, message } of stashList) {
          if (branch && branch.kind === "attached") {
            values.push(
              "Stash index " +
                index +
                " from branch: '" +
                branch.name +
                "'. Message: " +
                message,
            );
          } else if (branch && branch.kind === "detached") {
            values.push(
              "Stash index " +
                index +
                " from detached HEAD. Message: " +
                message,
            );
          } else {
            values.push("Stash index " + index + ". Message: " + message);
          }
        }
        output.push({ type: "list", style: "indented", values });
      }
      return output;
    },
  },
  status: {
    present: (commandOutput: IO["status"]["output"]) => {
      const { headStatus, upToDateStatus, workingTreeStatus } = commandOutput;
      const outputs: TerminalOutput[] = [];
      // HEAD status:
      if (headStatus.kind === "detached") {
        outputs.push({
          type: "text",
          value: `You are detached on commit ${trimOID(headStatus.oid)}.`,
        });
      } else if (headStatus.kind === "attached") {
        outputs.push({
          type: "text",
          value: `You are on branch '${headStatus.branchName}'.`,
        });
      } else if (headStatus.kind === "unborn") {
        outputs.push({
          type: "text",
          value: `Make a commit to create your first branch: '${headStatus.branchName}'.`,
        });
      }
      // REMOTE status:
      if (upToDateStatus.kind === "upToDate") {
        outputs.push({
          type: "text",
          value: `Branch '${upToDateStatus.branchName}' is up to date with '${upToDateStatus.remote}'.`,
        });
      } else if (upToDateStatus.kind === "ahead") {
        outputs.push({
          type: "text",
          value: `Branch '${upToDateStatus.branchName}' is ahead of '${upToDateStatus.remote}'.`,
        });
      } else if (upToDateStatus.kind === "behind") {
        outputs.push({
          type: "text",
          value: `Branch '${upToDateStatus.branchName}' is behind '${upToDateStatus.remote}'.`,
        });
      } else if (upToDateStatus.kind === "diverged") {
        outputs.push({
          type: "text",
          value: `Branch '${upToDateStatus.branchName}' diverged from '${upToDateStatus.remote}'.`,
        });
      }

      // WORKING DIRECTORY status:
      const { untracked, staged, unstaged } = workingTreeStatus;
      if (staged.length > 0) {
        outputs.push({ type: "text", value: "" });
        outputs.push({
          type: "text",
          value: `${staged.length} staged file${isPlural(staged) ? "s" : ""}.`,
        });
        const stagedList: string[] = [];
        for (const { path, kind } of staged) {
          stagedList.push(`${kind}: ${path}`);
        }
        outputs.push({ type: "list", style: "indented", values: stagedList });
      }
      if (unstaged.length > 0) {
        outputs.push({ type: "text", value: "" });
        outputs.push({
          type: "text",
          value: `${unstaged.length} unstaged file${isPlural(unstaged) ? "s" : ""}.`,
        });
        const unstagedList: string[] = [];
        for (const { path, kind } of unstaged) {
          unstagedList.push(`${kind}: ${path}`);
        }
        outputs.push({ type: "list", style: "indented", values: unstagedList });
      }
      if (untracked.length > 0) {
        outputs.push({ type: "text", value: "" });
        outputs.push({
          type: "text",
          value: `${untracked.length} untracked file${isPlural(untracked) ? "s" : ""}.`,
        });
        /*const untrackedList: string[] = [];
	for (const file of untracked) {
		untrackedList.push(`untracked: ${file}`)
	}*/
        outputs.push({ type: "list", style: "indented", values: untracked });
      }
      if (
        staged.length === 0 &&
        unstaged.length === 0 &&
        untracked.length == 0
      ) {
        outputs.push({ type: "text", value: "" });
        outputs.push({
          type: "text",
          value: `No changes to commit.`,
        });
      }
      return outputs;
    },
  },
};

function isPlural(array: Array<unknown>) {
  return array.length !== 1;
}

export default terminalUIMap;
