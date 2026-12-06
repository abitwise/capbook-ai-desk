// CAP-116 QE (cap-116-qe, R-111-SEC-1, ADR-0004 gf-arch79): probes beyond the
// engineer's N1 to N4. QE-1: every git child of init, ledger adopt, doctor and
// positions diff, and the pre-commit hook of both commits, gets exactly the
// inherited GIT_CONFIG_PARAMETERS, one space and the entry, for five inherited
// forms (unset, empty, one pair, one new-style quoted pair, two pairs); never the
// string "undefined". QE-2: a malformed inherited value cannot swallow the entry:
// on the C1 cloak doctor gives GIT_FAILED (exit 1), never a clean exit 0. QE-3:
// the C1 cloak is caught under the ADR's other routes to core.useReplaceRefs=true
// and under a tree replacement (a guard on git 2.42 and later; red on the base
// only on 2.19 to 2.41). Synthetic temp books only; races are git replace refs.
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { tempDir } from "../helpers/book.js";

const BIN = fileURLToPath(new URL("../../dist/cli/index.js", import.meta.url));
const CHILD_MS = 60_000;
const TIMEOUT = 60_000;
const ENTRY = "'core.usereplacerefs=false'";

interface Problem {
  code: string;
  file?: string;
}

/** The runner's env minus every variable that would hide the case under test. */
function childEnv(): NodeJS.ProcessEnv {
  const env = { ...process.env };
  delete env.GIT_NO_REPLACE_OBJECTS;
  delete env.GIT_CONFIG_PARAMETERS;
  delete env.GIT_CONFIG_COUNT;
  return env;
}

function cli(args: string[], env: NodeJS.ProcessEnv = childEnv()) {
  const r = spawnSync(process.execPath, [BIN, ...args], {
    encoding: "utf8",
    env,
    timeout: CHILD_MS,
    killSignal: "SIGKILL",
  });
  expect(r.signal).toBe(null);
  return r;
}

/** git with a given env, replace refs honoured, a fixed identity. */
function gitEnv(
  dir: string,
  env: NodeJS.ProcessEnv,
  ...args: string[]
): string {
  return execFileSync(
    "git",
    [
      "-c",
      "user.name=qe",
      "-c",
      "user.email=qe@localhost.invalid",
      "-C",
      dir,
      ...args,
    ],
    {
      encoding: "utf8",
      env,
      stdio: ["pipe", "pipe", "pipe"],
      timeout: CHILD_MS,
      killSignal: "SIGKILL",
    },
  );
}

function sh(dir: string, ...args: string[]): string {
  return gitEnv(dir, childEnv(), ...args);
}

function lines(file: string): string[] {
  return readFileSync(file, "utf8").split("\n").filter(Boolean);
}

/** A PATH git shim that logs the child's GIT_CONFIG_PARAMETERS, one line per call. */
function shim(): { dir: string; log: string } {
  const real = execFileSync("sh", ["-c", "command -v git"], {
    encoding: "utf8",
    timeout: 5_000,
    killSignal: "SIGKILL",
  }).trim();
  const dir = tempDir();
  const log = path.join(dir, "log");
  writeFileSync(log, "");
  writeFileSync(
    path.join(dir, "git"),
    `#!/bin/sh\nprintf '%s\\n' "\${GIT_CONFIG_PARAMETERS-UNSET}" >> '${log}'\nexec '${real}' "$@"\n`,
  );
  chmodSync(path.join(dir, "git"), 0o755);
  return { dir, log };
}

describe("CAP-116 QE-1: every git child of init, ledger adopt, doctor and positions diff, and both hooks, get the inherited value then the entry", () => {
  const forms: [string, string | undefined][] = [
    ["unset", undefined],
    ["empty", ""],
    ["one old-style pair", "'user.name=x'"],
    ["one new-style quoted pair", "'user.name'='x'"],
    ["two pairs", "'user.name=x' 'user.email=x@example.invalid'"],
  ];
  for (const [name, parent] of forms) {
    it(
      `parent GIT_CONFIG_PARAMETERS ${name}: every shim and hook line is exactly the expected value`,
      () => {
        const want =
          parent === undefined || parent === "" ? ENTRY : `${parent} ${ENTRY}`;
        const s = shim();
        // A configured identity (TL-1), so commitBook adds no -c pairs after the entry.
        const home = tempDir();
        writeFileSync(
          path.join(home, ".gitconfig"),
          "[user]\n\tname = q1\n\temail = q1@example.invalid\n",
        );
        const env = childEnv();
        delete env.GIT_CONFIG_GLOBAL;
        env.HOME = home;
        env.PATH = `${s.dir}:${process.env.PATH ?? ""}`;
        if (parent !== undefined) env.GIT_CONFIG_PARAMETERS = parent;
        const book = tempDir();
        sh(book, "init", "-q");
        const hookLog = path.join(tempDir(), "hook-log");
        writeFileSync(hookLog, "");
        const hookFile = path.join(book, ".git", "hooks", "pre-commit");
        mkdirSync(path.dirname(hookFile), { recursive: true });
        writeFileSync(
          hookFile,
          `#!/bin/sh\nprintf '%s\\n' "\${GIT_CONFIG_PARAMETERS-UNSET}" >> '${hookLog}'\n`,
        );
        chmodSync(hookFile, 0o755);

        const steps: [string[], number][] = [
          [["init", "--book", book, "--json"], 0],
          [
            [
              "ledger",
              "adopt",
              "strategy.md",
              "--approval",
              "qe",
              "--book",
              book,
              "--json",
            ],
            0,
          ],
          [["doctor", "--book", book, "--json"], 0],
          [["positions", "diff", "--book", book, "--json"], 2],
        ];
        for (const [args, status] of steps) {
          if (args[0] === "ledger")
            writeFileSync(path.join(book, "strategy.md"), "# strategy\nedit\n");
          writeFileSync(s.log, "");
          const r = cli(args, env);
          expect([args[0], r.status]).toEqual([args[0], status]);
          const got = lines(s.log);
          expect(got.length).toBeGreaterThanOrEqual(1);
          expect(got.filter((l) => l !== want)).toEqual([]);
        }
        // init and adopt each committed once, through the hook.
        expect(lines(hookLog)).toEqual([want, want]);
        expect(readFileSync(hookLog, "utf8")).not.toContain("undefined");
      },
      TIMEOUT,
    );
  }
});

/** The C1 cloak: HEAD holds `evil: 1` for the ledgered .gitattributes, behind a replace ref. */
function cloakBook(kind: "blob" | "tree"): string {
  const root = tempDir();
  sh(root, "init", "-q");
  expect(cli(["init", "--book", root, "--json"]).status).toBe(0);
  const file = path.join(root, ".gitattributes");
  const ledgered = readFileSync(file, "utf8");
  const ledgeredBlob = sh(root, "rev-parse", "HEAD:.gitattributes").trim();
  const ledgeredTree = sh(root, "rev-parse", "HEAD^{tree}").trim();
  writeFileSync(file, "evil: 1\n");
  sh(root, "add", ".gitattributes");
  sh(root, "commit", "-q", "-m", "out of band");
  writeFileSync(file, ledgered);
  if (kind === "blob") {
    sh(
      root,
      "replace",
      sh(root, "rev-parse", "HEAD:.gitattributes").trim(),
      ledgeredBlob,
    );
  } else {
    sh(
      root,
      "replace",
      sh(root, "rev-parse", "HEAD^{tree}").trim(),
      ledgeredTree,
    );
  }
  // The plant is live before any route is set.
  expect(sh(root, "show", "HEAD:.gitattributes")).toBe(ledgered);
  expect(sh(root, "--no-replace-objects", "show", "HEAD:.gitattributes")).toBe(
    "evil: 1\n",
  );
  return root;
}

function doctor(root: string, env: NodeJS.ProcessEnv) {
  const r = cli(["doctor", "--book", root, "--json"], env);
  const errors = (JSON.parse(r.stdout) as { errors: Problem[] }).errors;
  return { status: r.status, pairs: errors.map((e) => [e.code, e.file]) };
}

describe("CAP-116 QE-2: a malformed inherited GIT_CONFIG_PARAMETERS cannot swallow the entry", () => {
  const malformed: [string, string][] = [
    ["a bare pair", "core.useReplaceRefs=true"],
    ["an unterminated old-style pair", "'core.useReplaceRefs=true"],
    ["an unterminated new-style value", "'core.useReplaceRefs'='true"],
    ["whitespace only", " "],
  ];
  for (const [name, parent] of malformed) {
    it(
      `${name}: doctor on the C1 cloak is GIT_FAILED (exit 1), never clean; the child saw the value, one space and the entry`,
      () => {
        const root = cloakBook("blob");
        const s = shim();
        const env = childEnv();
        env.PATH = `${s.dir}:${process.env.PATH ?? ""}`;
        env.GIT_CONFIG_PARAMETERS = parent;
        const d = doctor(root, env);
        expect(d.status).toBe(1);
        expect(d.pairs.map((p) => p[0])).toContain("GIT_FAILED");
        const got = lines(s.log);
        expect(got.length).toBeGreaterThanOrEqual(1);
        expect(got.filter((l) => l !== `${parent} ${ENTRY}`)).toEqual([]);
      },
      TIMEOUT,
    );
  }
});

describe("CAP-116 QE-3: the C1 cloak is caught under the ADR's other routes and a tree replacement", () => {
  const routes: [
    string,
    "blob" | "tree",
    (root: string, env: NodeJS.ProcessEnv) => void,
  ][] = [
    [
      "includeIf gitdir",
      "blob",
      (root) => {
        const inc = path.join(tempDir(), "inc.cfg");
        writeFileSync(inc, "[core]\n\tuseReplaceRefs = true\n");
        sh(root, "config", `includeIf.gitdir:${root}/.path`, inc);
      },
    ],
    [
      "the global config",
      "blob",
      (_root, env) => {
        const home = tempDir();
        writeFileSync(
          path.join(home, ".gitconfig"),
          "[core]\n\tuseReplaceRefs = true\n",
        );
        delete env.GIT_CONFIG_GLOBAL;
        env.HOME = home;
      },
    ],
    [
      "an inherited new-style quoted pair",
      "blob",
      (_root, env) => {
        env.GIT_CONFIG_PARAMETERS = "'core.useReplaceRefs'='true'";
      },
    ],
    [
      "an inherited new-style implicit bool",
      "blob",
      (_root, env) => {
        env.GIT_CONFIG_PARAMETERS = "'core.useReplaceRefs'=";
      },
    ],
    [
      "an inherited pair naming include.path",
      "blob",
      (_root, env) => {
        const inc = path.join(tempDir(), "inc.cfg");
        writeFileSync(inc, "[core]\n\tuseReplaceRefs = true\n");
        env.GIT_CONFIG_PARAMETERS = `'include.path=${inc}'`;
      },
    ],
    [
      "GIT_CONFIG_COUNT naming include.path",
      "blob",
      (_root, env) => {
        const inc = path.join(tempDir(), "inc.cfg");
        writeFileSync(inc, "[core]\n\tuseReplaceRefs = true\n");
        env.GIT_CONFIG_COUNT = "1";
        env.GIT_CONFIG_KEY_0 = "include.path";
        env.GIT_CONFIG_VALUE_0 = inc;
      },
    ],
    [
      "the repository config, a tree replacement",
      "tree",
      (root) => {
        sh(root, "config", "core.useReplaceRefs", "true");
      },
    ],
  ];
  for (const [name, kind, route] of routes) {
    it(
      `route ${name}: the route is live, and doctor exits 2 with UNCOMMITTED at .gitattributes`,
      () => {
        const root = cloakBook(kind);
        const env = childEnv();
        route(root, env);
        // The route really sets core.useReplaceRefs to true for git in that env.
        expect(
          gitEnv(
            root,
            env,
            "config",
            "--type=bool",
            "--get",
            "core.usereplacerefs",
          ).trim(),
        ).toBe("true");
        const d = doctor(root, env);
        expect(d.status).toBe(2);
        expect(d.pairs).toContainEqual(["UNCOMMITTED", ".gitattributes"]);
      },
      TIMEOUT,
    );
  }
});
