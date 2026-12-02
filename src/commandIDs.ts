import { GitCommandID } from "./types.js";
import inputSpecsRegistry from "./engine/inputSpecsRegistry.js";

const commandIDs = Object.keys(inputSpecsRegistry) as GitCommandID[];
export default commandIDs;
