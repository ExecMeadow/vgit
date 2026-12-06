import {
  InputOutputContracts as IO,
  StatusMatrix,
  FileStatus,
} from "../types.js";

export default function resolveStatusMatrix(
  statusMatrix: StatusMatrix,
): IO["status"]["output"]["workingTreeStatus"] {
  const staged: { path: string; kind: FileStatus }[] = [];
  const unstaged: { path: string; kind: FileStatus }[] = [];
  const untracked: string[] = [];

  for (const [file, head, workdir, stage] of statusMatrix) {
    // Staged changes.
    if (head !== stage) {
      const fileStatus =
        head === 0 ? "new" : stage === 0 ? "deleted" : "modified";
      staged.push({ path: file, kind: fileStatus });
    }

    // Untracked files.
    if (stage === 0 && workdir !== 0) {
      untracked.push(file);
      continue;
    }

    // Unstaged changes.
    if (workdir !== stage) {
      const fileStatus = workdir === 0 ? "deleted" : "modified";
      unstaged.push({ path: file, kind: fileStatus });
    }
  }

  return { staged, unstaged, untracked };
}
