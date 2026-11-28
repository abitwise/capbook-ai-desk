import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";

export interface RunResult {
  code: number;
  stdout: string;
  stderr: string;
}

const USAGE = `Usage: capdesk [options]

Options:
  --version  Print the capdesk version
  --help     Print this help

No commands yet.
`;

function readVersion(): string {
  // Same relative path from src/cli and dist/cli.
  const pkg = JSON.parse(
    readFileSync(new URL("../../package.json", import.meta.url), "utf8"),
  ) as { version: string };
  return pkg.version;
}

export function run(argv: string[]): RunResult {
  let values: { version?: boolean; help?: boolean };
  try {
    ({ values } = parseArgs({
      args: argv,
      strict: true,
      allowPositionals: false,
      options: { version: { type: "boolean" }, help: { type: "boolean" } },
    }));
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { code: 2, stdout: "", stderr: `capdesk: ${message}\n\n${USAGE}` };
  }
  if (values.version) {
    return { code: 0, stdout: `${readVersion()}\n`, stderr: "" };
  }
  return { code: 0, stdout: USAGE, stderr: "" };
}
