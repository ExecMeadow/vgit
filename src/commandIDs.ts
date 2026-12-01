import { GitCommandID } from "./types.js";
import { inputSpecsMap } from "./engine/gitCommandTree.js";

const commandIDs = Object.keys(inputSpecsMap) as GitCommandID[];
export default commandIDs;
