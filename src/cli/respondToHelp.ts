import getNodeAndParams from "../engine/getNodeAndParams.js";
import {
  renderCommandUsage,
  renderDescription,
  renderProgramUsage,
  renderAvailableCommands,
  renderAvailableDomains,
  renderNewLine,
  renderDomain,
} from "../terminal-ui/render.js";
import { discoverCommands, discoverDomains } from "../engine/discover.js";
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
      renderDomain(positionals[0]);
      renderDescription(node.description);
      renderNewLine();
      const commands = discoverCommands(node, [positionals[0]]);
      renderAvailableCommands(commands);
      break;
    }
  }
  return {};
}
