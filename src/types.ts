import type { FsClient } from "isomorphic-git";

/* CLI types. */
type CLICommandTree = {
  type: "group" | "domain" | "root";
  description: string;
  [seg: string]:
    CLICommandTree | CLICommandNode<GitCommandID> | string | undefined;
};
type CLICommandNode<ID extends GitCommandID> = {
  type: "command";
  id: ID;
  description: string;
  usage: string;
};
type InputSchemasOrder = {
  [ID in GitCommandID]: (keyof InputSchemas[ID])[];
};

/* Engine types. */
type GitCommandID = keyof InputOutputContracts;
type GitCommand<ID extends GitCommandID> = (
  commandInput: InputOutputContracts[ID]["input"],
  context: EnvironmentContext,
) => Promise<
  | { data: InputOutputContracts[ID]["output"]; error?: never }
  | { error: Error; data?: never }
>;
type InputOutputContracts = {
  "branch-list": {
    input: { [k in string]: never };
    output: { branchList: string[]; currentBranch?: string };
  };
  "branch-create": {
    input: { branchName: string };
    output: { createdBranchName: string };
  };
  "branch-delete": {
    input: { branchName: string };
    output: { deletedBranchName: string; oid: string };
  };
  "branch-switch": {
    input: { branchName: string };
    output: { switchedToBranchName: string };
  };
  "branch-rename": {
    input: { currentBranchName: string; newBranchName: string };
    output: { originalBranchName: string; newBranchName: string };
  };
  "tag-list": {
    input: { [k in string]: never };
    output: { tagList: string[] };
  };
  "tag-create-lightweight": {
    input: { tagName: string };
    output: { createdTagName: string };
  };
  "tag-create-annotated": {
    input: { tagName: string; tagMessage: string };
    output: { createdTagName: string; createdTagMessage: string };
  };
  "tag-delete": {
    input: { tagName: string };
    output: { deletedTagName: string; oid: string };
  };
  "tag-show": {
    input: { tagName: string };
    output:
      | {
          tag: {
            kind: "lightweight";
            name: string;
            target: { type: string; oid: string };
          };
        }
      | {
          tag: {
            kind: "annotated";
            name: string;
            target: { type: string; oid: string };
          };
          annotation: {
            message: string;
            timestamp: number;
            tagger: { name: string; email: string };
          };
        };
  };
  "stash-list": {
    input: { [k in string]: never };
    output: {
      stashList: {
        index: number;
        branch?: { kind: "attached"; name: string } | { kind: "detached" };
        message: string;
      }[];
    };
  };
  status: {
    input: { [k in string]: never };
    output: {
      headStatus:
        | { kind: "attached"; branchName: string; oid: string }
        | { kind: "detached"; oid: string }
        | { kind: "unborn"; branchName: string };
      upToDateStatus:
        | { kind: "none"; branchName: string }
        | { kind: "upToDate"; branchName: string; remote: string }
        | { kind: "ahead"; branchName: string; remote: string }
        | { kind: "behind"; branchName: string; remote: string }
        | { kind: "diverged"; branchName: string; remote: string };
      workingTreeStatus: {
        staged: { path: string; kind: FileStatus }[];
        unstaged: { path: string; kind: FileStatus }[];
        untracked: string[];
      };
    };
  };
};
type FileStatus = "new" | "modified" | "deleted";
type InputSchemas = {
  [ID in keyof InputOutputContracts]: InputSchema<ID>;
  //Record<keyof InputOutputContracts[ID]["input"],InputField>;
};
type InputSchema<ID extends GitCommandID> = {
  [field in keyof InputOutputContracts[ID]["input"]]: InputField;
};
type InputField = {
  isRequired: boolean;
  isValid: (value: unknown) => boolean;
};
type EnvironmentContext = {
  dir: string;
  fs: FsClient;
};
type StatusMatrix = [string, number, number, number][];

/* Terminal UI types. */
type TerminalUIMap = {
  [Id in GitCommandID]: {
    present: (
      commandOutput: InputOutputContracts[Id]["output"],
    ) => TerminalOutput[];
  };
};
type TerminalOutput =
  | { type: "text"; style?: "indented"; value: string }
  | { type: "heading"; value: string }
  | { type: "list"; style: "indented" | "numbered"; values: string[] }
  | { type: "label-value"; label: string; value: string };
type LogLevel = "log" | "error";

/* Generic error. */
type Error = {
  code: string;
  message: string;
};

export {
  CLICommandTree,
  CLICommandNode,
  InputSchemasOrder,
  GitCommandID,
  GitCommand,
  TerminalUIMap,
  TerminalOutput,
  LogLevel,
  InputOutputContracts,
  InputSchemas,
  EnvironmentContext,
  StatusMatrix,
  FileStatus,
  Error,
};
