import type { FsClient } from "isomorphic-git";

/* Engine types. */
type GitCommandTree = {
  type: "group" | "domain" | "root";
  description: string;
  [seg: string]: GitCommandTree | GitCommand<GitCommandID> | string | undefined;
};
type GitCommand<ID extends GitCommandID> = {
  type: "command";
  id: ID;
  description: string;
  usage: string;
  inputSpecs: InputSpecificationsRegistry[ID];
  execute(
    commandInput: InputOutputContracts[ID]["input"],
    context: EnvironmentContext,
  ): Promise<
    | { data: InputOutputContracts[ID]["output"]; error?: never }
    | { error: Error; data?: never }
  >;
};
type GitCommandID = keyof InputOutputContracts;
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
        staged: { path: string; kind: string }[];
        unstaged: { path: string; kind: string }[];
        untracked: string[];
      };
    };
  };
};
type InputSpecificationsRegistry = {
  [ID in GitCommandID]: InputSpecification<ID>[];
};
type InputSpecification<ID extends GitCommandID> = {
  field: keyof InputOutputContracts[ID]["input"];
  isRequired: boolean;
  isValid: (value: unknown) => boolean;
  fieldName: string;
};
type EnvironmentContext = {
  dir: string;
  fs: FsClient;
};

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

/* Generic error. */
type Error = {
  code: string;
  message: string;
};
type StatusMatrix = [string, number, number, number][];

export {
  GitCommandTree,
  GitCommand,
  GitCommandID,
  TerminalUIMap,
  TerminalOutput,
  EnvironmentContext,
  InputOutputContracts,
  InputSpecificationsRegistry,
  Error,
  StatusMatrix,
};
