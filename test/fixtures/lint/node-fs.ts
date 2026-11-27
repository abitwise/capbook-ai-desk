// Lint fixture: touches the disk.
import { readFileSync } from "node:fs";

export const read = readFileSync;
