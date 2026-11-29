import { InputOutputContracts as IO, StatusMatrix } from "../types.js";

export default function resolveStatusMatrix(
  statusMatrix: StatusMatrix,
): IO["status"]["output"]["workingTreeStatus"] {
  const staged: [string, string][] = [];
  const unstaged: [string, string][] = [];
  const untracked: string[] = [];

  for (const [file, head, workdir, stage] of statusMatrix) {
    // Staged changes.
    if (head !== stage) {
      const fileStatus =
        head === 0 ? "new" : stage === 0 ? "deleted" : "modified";
      staged.push([file, fileStatus]);
    }

    // Untracked files.
    if (stage === 0 && workdir !== 0) {
      untracked.push(file);
      continue;
    }

    // Unstaged changes.
    if (workdir !== stage) {
      const fileStatus = workdir === 0 ? "deleted" : "modified";
      unstaged.push([file, fileStatus]);
    }
  }

  return { staged, unstaged, untracked };
}
