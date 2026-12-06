// CAP-116 (R-111-SEC-1, ADR-0004 gf-arch79): on git 2.19 to 2.41 a
// core.useReplaceRefs=true from any config source turns replacement refs back on
// after GIT_NO_REPLACE_OBJECTS=1, so the built CLI appends the entry
// 'core.usereplacerefs=false' last to GIT_CONFIG_PARAMETERS. N1: every git child
// and the pre-commit hook get the entry last, the inherited value kept first. N2:
// the C1 cloak is caught under 4 config routes (a guard on git 2.42 and later; red
// first only on 2.19 to 2.41). N3: an inherited identity still names the author.
// Every child gets the runner's env minus GIT_NO_REPLACE_OBJECTS. Synthetic temp
// books only; the race is a git replace ref, never a timing loop.
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { tempDir } from "../helpers/book.js";

const BIN = fileURLToPath(new URL("../../dist/cli/index.js", import.meta.url));
const CHILD_MS = 60_000;
const TIMEOUT = 30_000;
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

/** git as the owner's shell runs it: replace refs honoured, a fixed identity. */
function sh(dir: string, ...args: string[]): string {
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
      env: childEnv(),
      stdio: ["pipe", "pipe", "pipe"],
      timeout: CHILD_MS,
      killSignal: "SIGKILL",
    },
  );
}

function lines(file: string): string[] {
  return readFileSync(file, "utf8").split("\n").filter(Boolean);
}

describe("CAP-116 N1: every git child and the hook get the entry last", () => {
  const states: [string, string | undefined][] = [
    ["unset", undefined],
    ["the empty string", ""],
    ["'user.name=x'", "'user.name=x'"],
  ];
  for (const [name, parent] of states) {
    it(
      `parent GIT_CONFIG_PARAMETERS ${name}: init and doctor, shim and hook logs all end with the entry`,
      () => {
        const real = execFileSync("sh", ["-c", "command -v git"], {
          encoding: "utf8",
          timeout: 5_000,
          killSignal: "SIGKILL",
        }).trim();
        const shim = tempDir();
        const shimLog = path.join(shim, "log");
        writeFileSync(shimLog, "");
        writeFileSync(
          path.join(shim, "git"),
          `#!/bin/sh\nprintf '%s\\n' "\${GIT_CONFIG_PARAMETERS-UNSET}" >> ${shimLog}\nexec ${real} "$@"\n`,
        );
        chmodSync(path.join(shim, "git"), 0o755);
        // A configured identity (TL-1): without one, commitBook adds user.* -c
        // pairs after the entry in the hook's value. GIT_CONFIG_GLOBAL is
        // removed so the temp HOME's .gitconfig is read.
        const home = tempDir();
        writeFileSync(
          path.join(home, ".gitconfig"),
          "[user]\n\tname = n1\n\temail = n1@example.invalid\n",
        );
        const env = childEnv();
        delete env.GIT_CONFIG_GLOBAL;
        env.HOME = home;
        env.PATH = `${shim}:${process.env.PATH ?? ""}`;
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

        expect(cli(["init", "--book", book, "--json"], env).status).toBe(0);
        expect(cli(["doctor", "--book", book, "--json"], env).status).toBe(0);

        const shimLines = lines(shimLog);
        const hookLines = lines(hookLog);
        expect(shimLines.length).toBeGreaterThanOrEqual(1);
        expect(hookLines.length).toBeGreaterThanOrEqual(1);
        for (const l of [...shimLines, ...hookLines]) {
          expect(l).not.toBe("UNSET");
          expect(l.endsWith(ENTRY)).toBe(true);
        }
        if (parent === "'user.name=x'") {
          for (const l of [...shimLines, ...hookLines])
            expect(l.startsWith("'user.name=x'")).toBe(true);
        } else {
          expect(shimLines.filter((l) => l !== ENTRY)).toEqual([]);
        }
      },
      TIMEOUT,
    );
  }
});

describe("CAP-116 N2: the C1 cloak is caught under 4 routes to core.useReplaceRefs=true", () => {
  /** A clean book whose HEAD holds `evil: 1` for the ledgered .gitattributes, behind a replace ref. */
  function cloakBook(): string {
    const root = tempDir();
    sh(root, "init", "-q");
    expect(cli(["init", "--book", root, "--json"]).status).toBe(0);
    const file = path.join(root, ".gitattributes");
    const ledgered = readFileSync(file, "utf8");
    const ledgeredId = sh(root, "rev-parse", "HEAD:.gitattributes").trim();
    writeFileSync(file, "evil: 1\n");
    sh(root, "add", ".gitattributes");
    sh(root, "commit", "-q", "-m", "out of band");
    const raced = sh(root, "rev-parse", "HEAD:.gitattributes").trim();
    writeFileSync(file, ledgered);
    sh(root, "replace", raced, ledgeredId);
    // The plant is live before any route is set.
    expect(sh(root, "show", "HEAD:.gitattributes")).toBe(ledgered);
    expect(
      sh(root, "--no-replace-objects", "show", "HEAD:.gitattributes"),
    ).toBe("evil: 1\n");
    return root;
  }

  const routes: [string, (root: string, env: NodeJS.ProcessEnv) => void][] = [
    [
      "the repository config",
      (root) => {
        sh(root, "config", "core.useReplaceRefs", "true");
      },
    ],
    [
      "a file named by include.path",
      (root) => {
        const inc = path.join(tempDir(), "include.cfg");
        writeFileSync(inc, "[core]\n\tuseReplaceRefs = true\n");
        sh(root, "config", "include.path", inc);
      },
    ],
    [
      "GIT_CONFIG_COUNT in the parent's env",
      (_root, env) => {
        env.GIT_CONFIG_COUNT = "1";
        env.GIT_CONFIG_KEY_0 = "core.useReplaceRefs";
        env.GIT_CONFIG_VALUE_0 = "true";
      },
    ],
    [
      "an inherited GIT_CONFIG_PARAMETERS",
      (_root, env) => {
        env.GIT_CONFIG_PARAMETERS = "'core.useReplaceRefs=true'";
      },
    ],
  ];
  for (const [name, route] of routes) {
    it(
      `route ${name}: doctor exits 2 and lists UNCOMMITTED at .gitattributes`,
      () => {
        const root = cloakBook();
        const env = childEnv();
        route(root, env);
        const r = cli(["doctor", "--book", root, "--json"], env);
        const errors = (JSON.parse(r.stdout) as { errors: Problem[] }).errors;
        expect(r.status).toBe(2);
        expect(errors.map((e) => [e.code, e.file])).toContainEqual([
          "UNCOMMITTED",
          ".gitattributes",
        ]);
      },
      TIMEOUT,
    );
  }
});

describe("CAP-116 N3: an inherited identity still names the author", () => {
  it(
    "init with only GIT_CONFIG_PARAMETERS naming user.name and user.email: the commit's author is K3 Test",
    () => {
      const env = childEnv();
      for (const k of [
        "GIT_AUTHOR_NAME",
        "GIT_AUTHOR_EMAIL",
        "GIT_COMMITTER_NAME",
        "GIT_COMMITTER_EMAIL",
        "GIT_CONFIG_GLOBAL",
      ])
        delete env[k];
      env.HOME = tempDir();
      env.GIT_CONFIG_PARAMETERS =
        "'user.name=K3 Test' 'user.email=k3@example.invalid'";
      const target = tempDir();
      const r = cli(["init", "--book", target, "--json"], env);
      expect(r.status).toBe(0);
      expect(sh(target, "log", "-1", "--format=%an%n%ae")).toBe(
        "K3 Test\nk3@example.invalid\n",
      );
    },
    TIMEOUT,
  );
});
