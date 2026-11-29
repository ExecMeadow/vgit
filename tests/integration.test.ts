import test from "node:test";
import assert from "node:assert/strict";

import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

function isGitInstalled() {
  try {
    execFileSync("git", ["--version"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}
const skip = !isGitInstalled()
  ? "Native Git is unavailable. Make sure to install git."
  : false;
const git = (repo: string, ...args: string[]) => {
  return execFileSync("git", args, {
    cwd: repo,
    encoding: "utf8",
  }).trim();
};
function initializeRepository(repo: string) {
  git(repo, "init", "-b", "main");
  git(repo, "config", "user.name", "Test User");
  git(repo, "config", "user.email", "test@example.com");
}
function initialCommit(repo: string) {
  git(repo, "commit", "--allow-empty", "-m", "Initial commit");
}
function detachHead(repo: string) {
  git(repo, "switch", "--quiet", "--detach", "HEAD");
}
function switchToMain(repo: string) {
  git(repo, "switch", "--quiet", "main");
}
function writeToFile(repo: string, fileName: string, content: string) {
  return fs.writeFileSync(path.resolve(repo, fileName), content, "utf8");
}
function stageFile(repo: string, fileName: string) {
  git(repo, "add", fileName);
}
function commit(repo: string) {
  git(repo, "commit", "-m", "Commit Message");
}
function vgit(repo: string, ...args: string[]) {
  const cli = fileURLToPath(new URL("../dist/cli.js", import.meta.url));
  return execFileSync(process.execPath, [cli, ...args], {
    cwd: repo,
    encoding: "utf8",
  }).trim();
}

// Test.
test(
  "Integration(branch): list, create, and delete branches.",
  { skip },
  () => {
    const tempRepo = fs.mkdtempSync(path.join(os.tmpdir(), "vgit-test-"));
    try {
      initializeRepository(tempRepo);
      const initialList = vgit(tempRepo, "branch", "list");
      assert.strictEqual(initialList, "Branches:\n0 branches found.");

      initialCommit(tempRepo);
      const list = vgit(tempRepo, "branch", "list");
      assert.strictEqual(
        list,
        "Branches:\n1 branch found.\n main (current branch)",
      );
      const resultOfCreate = vgit(tempRepo, "branch", "create", "test-branch");
      assert.strictEqual(resultOfCreate, "Created branch 'test-branch'.");
      const listAfterCreate = vgit(tempRepo, "branch", "list");
      assert.strictEqual(
        listAfterCreate,
        "Branches:\n2 branches found.\n main (current branch)\n test-branch",
      );
      const resultOfDelete = vgit(tempRepo, "branch", "delete", "test-branch");
      assert.match(
        resultOfDelete,
        /^Deleted branch 'test-branch' \(was [0-9a-f]{7}\).$/,
      );
      const listAfterDelete = vgit(tempRepo, "branch", "list");
      assert.strictEqual(
        listAfterDelete,
        "Branches:\n1 branch found.\n main (current branch)",
      );
    } finally {
      fs.rmSync(tempRepo, { recursive: true, force: true });
    }
  },
);

// Test.
test(
  "Integration(status): run status when there are no remotes.",
  { skip },
  () => {
    const tempRepo = fs.mkdtempSync(path.join(os.tmpdir(), "vgit-test-"));
    try {
      initializeRepository(tempRepo);
      const repoStatus = vgit(tempRepo, "status");
      assert.strictEqual(
        repoStatus,
        "Make a commit to create your first branch: 'main'.\n\nNo changes to commit.",
      );

      initialCommit(tempRepo);
      const statusAfterCommit = vgit(tempRepo, "status");
      assert.strictEqual(
        statusAfterCommit,
        "You are on branch 'main'.\n\nNo changes to commit.",
      );

      detachHead(tempRepo);
      const statusAfterDetachingHead = vgit(tempRepo, "status");
      assert.match(
        statusAfterDetachingHead,
        /^You are detached on commit [0-9a-f]{7}.\n\nNo changes to commit.$/,
      );

      switchToMain(tempRepo);
      writeToFile(tempRepo, "fileA.txt", "A: ");
      writeToFile(tempRepo, "fileB.txt", "B: ");
      stageFile(tempRepo, "fileA.txt");
      stageFile(tempRepo, "fileB.txt");
      commit(tempRepo);

      writeToFile(tempRepo, "fileA.txt", "staged");
      stageFile(tempRepo, "fileA.txt");
      writeToFile(tempRepo, "fileB.txt", "not staged");
      writeToFile(tempRepo, "fileC.txt", "C: not tracked");
      const statusAfterChanges = vgit(tempRepo, "status");
      assert.strictEqual(
        statusAfterChanges,
        "You are on branch 'main'.\n\n1 staged file.\n modified: fileA.txt\n\n1 unstaged file.\n modified: fileB.txt\n\n1 untracked file.\n fileC.txt",
      );
    } finally {
      fs.rmSync(tempRepo, { recursive: true, force: true });
    }
  },
);
