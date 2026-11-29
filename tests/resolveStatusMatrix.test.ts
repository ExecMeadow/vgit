import test from "node:test";
import assert from "node:assert/strict";

//import { StatusMatrix } from "../src/types.js";
import resolveStatusMatrix from "../src/engine/resolveStatusMatrix.js";

type Status = [string, number, number, number];

// Test
test("Unit(resolveStatusMatrix): map status matrix to the arrays 'staged', 'unstaged', and 'untracked'.", () => {
  const unchangedFile: Status = ["A.txt", 1, 1, 1];
  const untrackedFile: Status = ["B.txt", 0, 2, 0];
  const staged_new: Status = ["C.txt", 0, 2, 2];
  const staged_modified: Status = ["D.txt", 1, 2, 2];
  const staged_deleted: Status = ["E.txt", 1, 0, 0];
  const unstaged_modified: Status = ["F.txt", 1, 2, 1];
  const unstaged_deleted: Status = ["G.txt", 1, 0, 1];
  const staged_modified_unstaged_modified: Status = ["H.txt", 1, 2, 3];
  const staged_new_unstaged_deleted: Status = ["I.txt", 0, 0, 3];
  const staged_deleted_untracked: Status = ["J.txt", 1, 1, 0];

  // Resolve file.
  assert.deepEqual(resolveStatusMatrix([]), {
    staged: [],
    unstaged: [],
    untracked: [],
  });
  assert.deepEqual(resolveStatusMatrix([unchangedFile]), {
    staged: [],
    unstaged: [],
    untracked: [],
  });
  assert.deepEqual(resolveStatusMatrix([untrackedFile]), {
    staged: [],
    unstaged: [],
    untracked: ["B.txt"],
  });
  assert.deepEqual(resolveStatusMatrix([staged_new]), {
    staged: [["C.txt", "new"]],
    unstaged: [],
    untracked: [],
  });
  assert.deepEqual(resolveStatusMatrix([staged_modified]), {
    staged: [["D.txt", "modified"]],
    unstaged: [],
    untracked: [],
  });
  assert.deepEqual(resolveStatusMatrix([staged_deleted]), {
    staged: [["E.txt", "deleted"]],
    unstaged: [],
    untracked: [],
  });
  assert.deepEqual(resolveStatusMatrix([unstaged_modified]), {
    staged: [],
    unstaged: [["F.txt", "modified"]],
    untracked: [],
  });
  assert.deepEqual(resolveStatusMatrix([unstaged_deleted]), {
    staged: [],
    unstaged: [["G.txt", "deleted"]],
    untracked: [],
  });
  assert.deepEqual(resolveStatusMatrix([staged_modified_unstaged_modified]), {
    staged: [["H.txt", "modified"]],
    unstaged: [["H.txt", "modified"]],
    untracked: [],
  });
  assert.deepEqual(resolveStatusMatrix([staged_new_unstaged_deleted]), {
    staged: [["I.txt", "new"]],
    unstaged: [["I.txt", "deleted"]],
    untracked: [],
  });
  assert.deepEqual(resolveStatusMatrix([staged_deleted_untracked]), {
    staged: [["J.txt", "deleted"]],
    unstaged: [],
    untracked: ["J.txt"],
  });

  // Resolve multiple files.
  const statusMatrix = [
    unchangedFile,
    untrackedFile,
    staged_new,
    staged_modified,
    staged_deleted,
    unstaged_modified,
    unstaged_deleted,
  ];
  const staged = [
    ["C.txt", "new"],
    ["D.txt", "modified"],
    ["E.txt", "deleted"],
  ];
  const unstaged = [
    ["F.txt", "modified"],
    ["G.txt", "deleted"],
  ];
  const untracked = ["B.txt"];
  assert.deepEqual(resolveStatusMatrix(statusMatrix), {
    staged,
    unstaged,
    untracked,
  });
});
