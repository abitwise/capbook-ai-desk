// Test-only bin: the built CLI with two test commands registered, wired like
// src/cli/index.ts. No test command ships in src/.
import { DEFAULT_COMMANDS } from "../../../dist/cli/commands.js";
import { run } from "../../../dist/cli/main.js";
import { succeed } from "../../../dist/core/result.js";

const probe = {
  name: "probe",
  summary: "Test command that echoes as_of",
  takesAsOf: true,
  opensBook: false,
  mutates: false,
  options: {},
  positionals: { min: 0, max: 0 },
  run: ({ asOf }) => succeed("probe", asOf, { as_of: asOf }),
  text: (result) => `as_of=${result.data.as_of}\n`,
};

const boom = {
  name: "boom",
  summary: "Test command that throws",
  takesAsOf: false,
  opensBook: false,
  mutates: false,
  options: {},
  positionals: { min: 0, max: 0 },
  run: () => {
    throw new Error("boom");
  },
  text: () => "",
};

const result = await run(
  process.argv.slice(2),
  {
    now: new Date(),
    env: process.env,
    cwd: process.cwd(),
    host: "probe-host",
    pid: process.pid,
  },
  [...DEFAULT_COMMANDS, probe, boom],
);
process.stdout.write(result.stdout);
process.stderr.write(result.stderr);
process.exitCode = result.code;
