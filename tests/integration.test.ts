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
const git = (cwd: string, ...args: string[]) => {
  return execFileSync("git", args, {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
};
function getTagMessage(repo: string, ref: string) {
  const tag = git(repo, "cat-file", "-p", ref).split("\n");
  const message = tag[tag.length - 1];
  return message;
}
function initializeRepository(cwd: string, repo: string) {
  git(cwd, "init", "-b", "main", repo);
}
function configureUser(repo: string) {
  git(repo, "config", "user.name", "Test User");
  git(repo, "config", "user.email", "test@example.com");
}
function initializeBareRepository(cwd: string, repo: string) {
  git(cwd, "init", "--bare", repo);
}
function createInitialCommit(repo: string) {
  git(repo, "commit", "--allow-empty", "-m", "Initial commit");
}
function pushCommits(repo: string) {
  git(repo, "push", "-u", "remoteAlias", "main");
}
function detachHead(repo: string) {
  git(repo, "switch", "--detach", "HEAD");
}
function switchToMain(repo: string) {
  git(repo, "switch", "main");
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
function addRemote(repo: string, remote: string) {
  git(repo, "remote", "add", "remoteAlias", remote);
}
function vgit(repo: string, ...args: string[]) {
  const cli = fileURLToPath(new URL("../dist/cli.js", import.meta.url));
  return execFileSync(process.execPath, [cli, ...args], {
    cwd: repo,
    encoding: "utf8",
  }).trim();
}

/* Test branch commands. */
test(
  "Integration(branch): list, create, switch, and delete branches.",
  { skip },
  () => {
    const tempRepo = fs.mkdtempSync(path.join(os.tmpdir(), "vgit-test-"));
    try {
      initializeRepository(tempRepo, tempRepo);
      configureUser(tempRepo);
      // List branches.
      const initialList = vgit(tempRepo, "branch", "list");
      assert.strictEqual(initialList, "Branches:\n 0 branches found.");

      createInitialCommit(tempRepo);
      const list = vgit(tempRepo, "branch", "list");
      assert.strictEqual(
        list,
        "Branches:\n 1 branch found.\n main (current branch)",
      );
      // Create branch.
      const resultOfCreate = vgit(tempRepo, "branch", "create", "test-branch");
      assert.strictEqual(resultOfCreate, "Created branch 'test-branch'.");
      const listAfterCreate = vgit(tempRepo, "branch", "list");
      assert.strictEqual(
        listAfterCreate,
        "Branches:\n 2 branches found.\n main (current branch)\n test-branch",
      );
      // Switch to branch.
      const resultOfSwitch = vgit(tempRepo, "branch", "switch", "test-branch");
      assert.strictEqual(resultOfSwitch, "Switched to branch 'test-branch'.");
      const listAfterSwitch = vgit(tempRepo, "branch", "list");
      assert.strictEqual(
        listAfterSwitch,
        "Branches:\n 2 branches found.\n main\n test-branch (current branch)",
      );
      vgit(tempRepo, "branch", "switch", "main");
      // Delete branch.
      const resultOfDelete = vgit(tempRepo, "branch", "delete", "test-branch");
      assert.match(
        resultOfDelete,
        /^Deleted branch 'test-branch' \(was [0-9a-f]{7}\).$/,
      );
      const listAfterDelete = vgit(tempRepo, "branch", "list");
      assert.strictEqual(
        listAfterDelete,
        "Branches:\n 1 branch found.\n main (current branch)",
      );
    } finally {
      fs.rmSync(tempRepo, { recursive: true, force: true });
    }
  },
);

/* Test tag commands. */
test("Integration(tag): list, and create tags.", { skip }, () => {
  const tempRepo = fs.mkdtempSync(path.join(os.tmpdir(), "vgit-test-"));
  try {
    initializeRepository(tempRepo, tempRepo);
    configureUser(tempRepo);
    // List tags.
    const initialList = vgit(tempRepo, "tag", "list");
    assert.strictEqual(initialList, "Tags:\n 0 tags found.");
    createInitialCommit(tempRepo);
    // Create lightweight tag.
    const resultOfCreate = vgit(
      tempRepo,
      "tag",
      "create",
      "lightweight",
      "test-tag-lightweight",
    );
    assert.strictEqual(
      resultOfCreate,
      "Created lightweight tag 'test-tag-lightweight'.",
    );
    const listAfterCreate = vgit(tempRepo, "tag", "list");
    assert.strictEqual(
      listAfterCreate,
      "Tags:\n 1 tag found.\n test-tag-lightweight",
    );
    // Create annotated tag.
    const resultOfCreateA = vgit(
      tempRepo,
      "tag",
      "create",
      "annotated",
      "test-tag-annotated",
      "Test message.",
    );
    assert.strictEqual(
      resultOfCreateA,
      "Created annotated tag 'test-tag-annotated'.",
    );
    const listAfterCreateA = vgit(tempRepo, "tag", "list");
    assert.strictEqual(
      listAfterCreateA,
      "Tags:\n 2 tags found.\n test-tag-annotated\n test-tag-lightweight",
    );
    const message = getTagMessage(tempRepo, "refs/tags/test-tag-annotated");
    assert.strictEqual(message, "Test message.");
  } finally {
    fs.rmSync(tempRepo, { recursive: true, force: true });
  }
});

/* Test status command without remote. */
test(
  "Integration(status): run status when there are no remotes.",
  { skip },
  () => {
    const tempRepo = fs.mkdtempSync(path.join(os.tmpdir(), "vgit-test-"));
    try {
      initializeRepository(tempRepo, tempRepo);
      configureUser(tempRepo);
      const repoStatus = vgit(tempRepo, "status");
      assert.strictEqual(
        repoStatus,
        "Make a commit to create your first branch: 'main'.\n\nNo changes to commit.",
      );

      createInitialCommit(tempRepo);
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

/* Test status command with remote. */
test(
  "Integration(status): run status when there is a remote.",
  { skip },
  () => {
    const tempDirectory = fs.mkdtempSync(path.join(os.tmpdir(), "vgit-test-"));
    const remote = path.join(tempDirectory, "temp-remote");
    const local = path.join(tempDirectory, "temp-local");

    try {
      initializeBareRepository(tempDirectory, remote);
      initializeRepository(tempDirectory, local);
      configureUser(local);
      addRemote(local, remote);
      createInitialCommit(local);
      pushCommits(local);

      const repoStatus = vgit(local, "status");
      assert.strictEqual(
        repoStatus,
        "You are on branch 'main'.\nBranch 'main' is up to date with 'remoteAlias/main'.\n\nNo changes to commit.",
      );
    } finally {
      fs.rmSync(tempDirectory, { recursive: true, force: true });
    }
  },
);

/* CLI integration */
test("Integration(CLI): discover nested group nodes and print full command path.", () => {
  const tempRepo = fs.mkdtempSync(path.join(os.tmpdir(), "vgit-test-"));
  try {
    initializeRepository(tempRepo, tempRepo);
    const result = vgit(tempRepo, "tag", "create");
    assert.match(result, / tag create lightweight/);
    const help = vgit(tempRepo, "tag", "create", "help");
    assert.match(help, / tag create lightweight/);
  } finally {
    fs.rmSync(tempRepo, { recursive: true, force: true });
  }
});
