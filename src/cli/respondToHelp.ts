import getNodeAndParams from "./getNodeAndParams.js";
import {
  renderCommandUsage,
  renderDescription,
  renderProgramUsage,
  renderAvailableCommands,
  renderAvailableDomains,
  renderNewLine,
  renderDomain,
  renderGroup,
} from "../terminal-ui/render.js";
import { discoverCommands, discoverDomains } from "./discover.js";
import { Error } from "../types.js";

// respond to --help and help
export default function respondToHelp(positionals: string[]): {
  error?: Error;
} {
  const { error: positionalsError, node } = getNodeAndParams(positionals);
  if (positionalsError) {
    return { error: positionalsError };
  }
  switch (node.type) {
    case "command": {
      renderCommandUsage(node.usage);
      renderDescription(node.description);
      break;
    }
    case "root": {
      renderProgramUsage();
      renderNewLine();
      const { domains, commands } = discoverDomains(node);
      renderAvailableCommands(commands);
      renderNewLine();
      renderAvailableDomains(domains);
      break;
    }
    case "group":
    case "domain": {
      const nodeName = positionals.join(" ");
      if (node.type === "group") {
        renderGroup(nodeName);
      } else {
        renderDomain(nodeName);
      }
      renderDescription(node.description);
      renderNewLine();
      const commands = discoverCommands(node, [nodeName]);
      renderAvailableCommands(commands);
      break;
    }
  }
  return {};
}
