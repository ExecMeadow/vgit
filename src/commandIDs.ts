import { GitCommandID } from "./types.js";
import inputSchemas from "./engine/inputSchemas.js";

const commandIDs = Object.keys(inputSchemas) as GitCommandID[];
export default commandIDs;
