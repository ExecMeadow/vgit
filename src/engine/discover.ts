// discover.ts
import { GitCommandTree } from "../types.js";

/* Discover Commands. */
export function discoverCommands(
  node: GitCommandTree,
  path: string[] = [],
): string[] {
  const commands = recurseCommandTree(node, path);
  return commands;
}
function recurseCommandTree(
  tree: GitCommandTree,
  path: string[] = [],
): string[] {
  // Traverse command tree.
  const keyValuePairs = Object.entries(tree);
  return keyValuePairs.flatMap((pair) => {
    const [key, nextNode] = pair;
    const currentPath = [...path, key];
    // Skip properties.
    if (!nextNode || typeof nextNode === "string") {
      return [];
    }
    // Halt once command is detected.
    if (nextNode.type === "command") {
      return [currentPath.join(" ")];
    } else {
      // Continue traversing.
      return recurseCommandTree(nextNode, currentPath);
    }
  });
}

/* Discover Domains. */
export function discoverDomains(node: GitCommandTree): {
  domains: string[];
  commands: string[];
} {
  const domains: string[] = [];
  const commands: string[] = [];
  const keyValuePairs = Object.entries(node);
  keyValuePairs.forEach(([key, value]) => {
    if (!value || typeof value === "string") {
      return;
    }
    if (value.type === "domain") {
      domains.push(key);
    }
    if (value.type === "command") {
      commands.push(key);
    }
  });
  return { domains, commands };
}
