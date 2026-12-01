// discover.ts
import { GitCommandTree } from "../types.js";

// Discover Commands.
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

// Discover Domains.
export function discoverDomains(node: GitCommandTree): string[] {
  const domains = Object.keys(node).filter(
    (domain) => domain !== "type" && domain !== "description",
  );
  return domains;
}
