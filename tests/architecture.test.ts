import test from "node:test";
import assert from "node:assert/strict";

import { verify as cliVerify } from "../src/cli/validation.js";
import { verify as uiVerify } from "../src/terminal-ui/validation.js";
import getUserInput from "../src/cli/getUserInput.js";
import inputSchemas from "../src/engine/inputSchemas.js";
import inputSchemaOrder from "../src/cli/inputSchemaOrder.js";
import terminalUIMap from "../src/terminal-ui/terminalUIMap.js";

test("Architecture(CLI): reject duplicate command IDs across domains.", () => {
  const malformedLeaf = (id: string) => ({
    type: "command",
    id,
    description: "command description",
    usage: "vgit usage",
    inputSchema: { order: [], values: {} },
    execute: async () => ({ data: {} }),
  });
  const tree = {
    type: "root",
    description: "root description",
    branch: {
      type: "domain",
      description: "domain description",
      list: malformedLeaf("duplicate-command-id"),
    },
    tag: {
      type: "domain",
      description: "tags",
      list: malformedLeaf("duplicate-command-id"),
    },
  };
  assert.equal(cliVerify.isValidCommandTree(tree).error?.code, "INVALID_ID");
});

test("Architecture(CLI): reject malformed nested command nodes.", () => {
  const malformedLeaf = {
    type: "command",
    id: "branch-list",
    inputSpecs: {},
    execute: async () => ({ data: {} }),
  };
  const tree = {
    type: "root",
    description: "root description",
    branch: {
      type: "domain",
      description: "manage branches",
      list: {
        type: "command",
        description: "list branches",
        list: malformedLeaf,
      },
    },
  };
  assert.equal(
    cliVerify.isValidCommandTree(tree).error?.code,
    "INVALID_COMMAND",
  );
});

test("Architecture(CLI): map CLI positionals using the command input contract.", () => {
  const result = getUserInput(
    {
      order: inputSchemaOrder["branch-create"],
      values: inputSchemas["branch-create"],
    },
    ["feature/accessibility"],
  );
  assert.deepEqual(result, {
    userInput: { branchName: "feature/accessibility" },
  });
});

test("Architecture(UI): accept every semantic terminal-output variant.", () => {
  const result = uiVerify.areValidTerminalOutputs([
    { type: "heading", value: "Branches" },
    { type: "label-value", label: "Usage", value: "vgit branch list" },
    { type: "list", style: "indented", values: ["main"] },
    { type: "text", value: "Done." },
  ]);
  assert.deepEqual(result, {});
});

test("Architecture(UI): branch-list presentation is semantic and identifies the current branch.", () => {
  const output = terminalUIMap["branch-list"].present({
    branchList: ["main", "feature/accessibility"],
    currentBranch: "main",
  });
  assert.deepEqual(output, [
    { type: "heading", value: "Branches:" },
    { type: "text", style: "indented", value: "2 branches found." },
    {
      type: "list",
      style: "indented",
      values: ["main (current branch)", "feature/accessibility"],
    },
  ]);
});

test("Architecture(UI): status presentation identifies the status of HEAD, remote, and working directory changes.", () => {
  const output = terminalUIMap["status"].present({
    headStatus: { kind: "attached", branchName: "main", oid: "12de56q" },
    upToDateStatus: {
      kind: "upToDate",
      branchName: "main",
      remote: "origin/main",
    },
    workingTreeStatus: {
      untracked: ["file.txt"],
      staged: [{ path: "A.txt", kind: "modified" }],
      unstaged: [{ path: "B.txt", kind: "deleted" }],
    },
  });
  assert.deepEqual(output, [
    { type: "text", value: "You are on branch 'main'." },
    {
      type: "text",
      value: "Branch 'main' is up to date with 'origin/main'.",
    },
    { type: "text", value: "" },
    { type: "text", value: "1 staged file." },
    {
      type: "list",
      style: "indented",
      values: ["modified: A.txt"],
    },
    { type: "text", value: "" },
    { type: "text", value: "1 unstaged file." },
    {
      type: "list",
      style: "indented",
      values: ["deleted: B.txt"],
    },
    { type: "text", value: "" },
    { type: "text", value: "1 untracked file." },
    {
      type: "list",
      style: "indented",
      values: ["file.txt"],
    },
  ]);
});
