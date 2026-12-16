// CAP-154 QE gap tests for the T1 selector (scripts/gate-tier.mjs) and the
// CAPDESK_T1_EXCLUDE switch in vitest.config.ts (ADR-0035 §2.2 to §2.5). Each case
// closes a gap that a selector or config mutant survived in gate-tier.test.ts:
// G1 pins the fixed trigger paths to the ADR text, not to the script's own export;
// G2 a renamed or deleted fixed path; G3 a closure path with a space and a non-ASCII
// letter; G4 a GIT_DIR in the caller's env; G5 a run from a subdirectory; G6 the
// three-dot diff; G7 a merge commit; G8 git missing from PATH; G9 the heavy project
// honours the variable; G10 a new import in the real yaml.ts joins all 5 closures.
// No case runs a heavy file or a child vitest. Temporary repositories are removed.
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";
import { HEAVY_TEST_FILES, T1_GATED_FILES } from "../../vitest.config.js";
import {
  closure,
  FIXED_TRIGGERS,
  GATED,
  main,
  select,
} from "../../scripts/gate-tier.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const CASE_TIMEOUT_MS = 60_000;
const YAML = "src/core/model/yaml.ts";
const ALL = [...T1_GATED_FILES];

// ADR-0035 §2.4 item 3, copied from the ADR text.
const ADR_FIXED = [
  "package.json",
  "package-lock.json",
  "tsconfig.json",
  "tsconfig.build.json",
  "vitest.config.ts",
  "test/helpers/build-dist.ts",
  "scripts/gate-tier.mjs",
  "test/build/gate-tier.test.ts",
];

type Tree = { has(p: string): boolean; read(p: string): string };
const realTree: Tree = {
  has: (p) => existsSync(join(root, p)),
  read: (p) => readFileSync(join(root, p), "utf8"),
};
const realClosures = Object.fromEntries(
  GATED.map((g) => [g, closure(g, realTree)]),
);

/** Sets env keys for one call and restores them, even on a throw. */
function withEnv<T>(
  vars: Record<string, string | undefined>,
  body: () => T,
): T {
  const saved = Object.fromEntries(
    Object.keys(vars).map((k) => [k, process.env[k]]),
  );
  const put = (v: Record<string, string | undefined>) => {
    for (const [k, val] of Object.entries(v)) {
      if (val === undefined) delete process.env[k];
      else process.env[k] = val;
    }
  };
  put(vars);
  try {
    return body();
  } finally {
    put(saved);
  }
}

const gitEnv = {
  ...Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !key.startsWith("GIT_")),
  ),
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_CONFIG_NOSYSTEM: "1",
};
const git = (dir: string, ...args: string[]) =>
  execFileSync(
    "git",
    ["-c", "user.name=t", "-c", "user.email=t@example.invalid", ...args],
    { cwd: dir, env: gitEnv, encoding: "utf8", timeout: 10_000 },
  );
const write = (dir: string, p: string, text: string) => {
  mkdirSync(join(dir, dirname(p)), { recursive: true });
  writeFileSync(join(dir, p), text);
};

/** main of a repo holding the 5 gated files (closure: yaml.ts), docs and the fixed paths. */
function withRepo(body: (dir: string) => void, yaml = ""): void {
  const dir = mkdtempSync(join(tmpdir(), "capdesk-gate-tier-qe-"));
  try {
    git(dir, "init", "-q", "-b", "main");
    for (const g of GATED)
      write(dir, g, 'import "../../../src/core/model/yaml.js";\n');
    write(dir, YAML, yaml);
    write(dir, "docs/a.md", "a\n");
    for (const f of ADR_FIXED) write(dir, f, "{}\n");
    git(dir, "add", "-A");
    git(dir, "commit", "-q", "-m", "base");
    git(dir, "checkout", "-q", "-b", "ticket");
    body(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
const decide = (dir: string, base = "main") => {
  const r = main(["--base", base], dir);
  expect(r.code).toBe(0);
  return JSON.parse(r.stdout) as {
    mergeBase: string | null;
    run: string[];
    exclude: string[];
    reasons: Record<string, string[] | string>;
  };
};

describe("QE gaps: fixed triggers (ADR-0035 §2.4 item 3, §2.5 item 5)", () => {
  it("G1 the selector's fixed paths are exactly the ADR's 8, and each alone runs all 5", () => {
    expect([...FIXED_TRIGGERS].sort()).toEqual([...ADR_FIXED].sort());
    for (const p of ADR_FIXED)
      expect(select([p], realClosures).run, p).toEqual(ALL);
  });

  it(
    "G2 a renamed or deleted fixed path runs all 5 (the old path counts)",
    { timeout: CASE_TIMEOUT_MS },
    () => {
      for (const f of ["tsconfig.build.json", "test/helpers/build-dist.ts"]) {
        withRepo((dir) => {
          git(dir, "mv", f, `${f}.moved`);
          git(dir, "commit", "-q", "-m", "rename");
          const out = decide(dir);
          expect(out.exclude, f).toEqual([]);
          expect(out.reasons[ALL[0] ?? ""], f).toEqual([f]);
        });
        withRepo((dir) => {
          git(dir, "rm", "-q", f);
          git(dir, "commit", "-q", "-m", "delete");
          expect(decide(dir).exclude, f).toEqual([]);
        });
      }
    },
  );
});

describe("QE gaps: paths, environment and working directory", () => {
  it(
    "G3 a closure path with a space and a non-ASCII letter is matched when it changes",
    { timeout: CASE_TIMEOUT_MS },
    () => {
      const name = `q ${String.fromCodePoint(0xe9)} x`;
      const mod = `src/core/model/${name}.ts`;
      withRepo((dir) => {
        write(dir, mod, "export const u = 1;\n");
        git(dir, "add", "-A");
        git(dir, "commit", "-q", "-m", "add");
        git(dir, "branch", "-f", "main", "HEAD");
        write(dir, mod, "export const u = 2;\n");
        git(dir, "commit", "-q", "-am", "edit");
        const out = decide(dir);
        expect(out.run).toEqual(ALL);
        expect(out.reasons[ALL[0] ?? ""]).toEqual([mod]);
      }, `import "./${name}.js";\n`);
    },
  );

  it(
    "G4 a GIT_DIR and GIT_WORK_TREE in the caller's env do not redirect the read",
    { timeout: CASE_TIMEOUT_MS },
    () => {
      withRepo((other) => {
        write(other, "docs/a.md", "b\n");
        git(other, "commit", "-q", "-am", "docs");
        withRepo((dir) => {
          write(dir, YAML, "export const x = 1;\n");
          git(dir, "commit", "-q", "-am", "yaml");
          const out = withEnv(
            { GIT_DIR: join(other, ".git"), GIT_WORK_TREE: other },
            () => decide(dir),
          );
          expect(out.run).toEqual(ALL);
          expect(out.reasons[ALL[0] ?? ""]).toEqual([YAML]);
        });
      });
    },
  );

  it(
    "G5 a run from a subdirectory of the repository excludes nothing",
    { timeout: CASE_TIMEOUT_MS },
    () => {
      withRepo((dir) => {
        write(dir, YAML, "export const x = 1;\n");
        git(dir, "commit", "-q", "-am", "yaml");
        const out = decide(join(dir, "src"));
        expect(out.exclude).toEqual([]);
      });
    },
  );

  it(
    "G8 git missing from PATH excludes nothing, exit 0",
    { timeout: CASE_TIMEOUT_MS },
    () => {
      withRepo((dir) => {
        write(dir, "docs/a.md", "b\n");
        git(dir, "commit", "-q", "-am", "docs");
        const out = withEnv({ PATH: join(dir, "no-such-bin") }, () =>
          decide(dir),
        );
        expect(out.exclude).toEqual([]);
        for (const g of ALL) expect(typeof out.reasons[g], g).toBe("string");
      });
    },
  );
});

describe("QE gaps: history shapes (ADR-0035 §2.4 input)", () => {
  it(
    "G6 the diff is from the merge base: a closure change only on an advanced base excludes all 5",
    { timeout: CASE_TIMEOUT_MS },
    () => {
      withRepo((dir) => {
        const fork = git(dir, "rev-parse", "HEAD").trim();
        write(dir, "docs/a.md", "b\n");
        git(dir, "commit", "-q", "-am", "docs");
        git(dir, "checkout", "-q", "main");
        write(dir, YAML, "export const x = 1;\n");
        git(dir, "commit", "-q", "-am", "yaml on main");
        git(dir, "checkout", "-q", "ticket");
        const out = decide(dir);
        expect(out.mergeBase).toBe(fork);
        expect(out.exclude).toEqual(ALL);
      });
    },
  );

  it(
    "G7 a merge commit that brings in a closure change runs all 5, deterministically",
    { timeout: CASE_TIMEOUT_MS },
    () => {
      withRepo((dir) => {
        git(dir, "checkout", "-q", "-b", "side", "main");
        write(dir, YAML, "export const x = 1;\n");
        git(dir, "commit", "-q", "-am", "yaml on side");
        git(dir, "checkout", "-q", "ticket");
        write(dir, "docs/a.md", "b\n");
        git(dir, "commit", "-q", "-am", "docs");
        git(dir, "merge", "-q", "--no-ff", "-m", "merge side", "side");
        const first = main(["--base", "main"], dir);
        expect(decide(dir).run).toEqual(ALL);
        expect(main(["--base", "main"], dir).stdout).toBe(first.stdout);
      });
    },
  );
});

describe("QE gaps: the heavy project's exclude (ADR-0035 §2.3)", () => {
  it("G9 with all 5 named, heavy runs HEAVY_TEST_FILES minus exactly the 5; light and root unchanged", async () => {
    const load = async (value: string | undefined) => {
      vi.resetModules();
      const saved = {
        v: process.env["CAPDESK_T1_EXCLUDE"],
        g: process.env["GITHUB_ACTIONS"],
      };
      try {
        if (value === undefined) delete process.env["CAPDESK_T1_EXCLUDE"];
        else process.env["CAPDESK_T1_EXCLUDE"] = value;
        delete process.env["GITHUB_ACTIONS"];
        const mod = (await import("../../vitest.config.js")) as {
          default: {
            test?: {
              exclude?: string[];
              projects?: { test: { name: string; exclude?: string[] } }[];
            };
          };
        };
        return mod.default.test;
      } finally {
        if (saved.v === undefined) delete process.env["CAPDESK_T1_EXCLUDE"];
        else process.env["CAPDESK_T1_EXCLUDE"] = saved.v;
        if (saved.g === undefined) delete process.env["GITHUB_ACTIONS"];
        else process.env["GITHUB_ACTIONS"] = saved.g;
      }
    };
    const unset = await load(undefined);
    const t1 = await load(ALL.join(","));
    const heavy = (t?: typeof unset) =>
      t?.projects?.find((p) => p.test.name === "heavy")?.test.exclude ?? [];
    const light = (t?: typeof unset) =>
      t?.projects?.find((p) => p.test.name === "light")?.test.exclude;
    const added = heavy(t1).filter((x) => !heavy(unset).includes(x));
    expect(added).toEqual(ALL);
    expect(heavy(unset).every((x) => heavy(t1).includes(x))).toBe(true);
    const heavyList: readonly string[] = HEAVY_TEST_FILES;
    expect(heavyList.filter((f) => !added.includes(f)).length).toBe(
      heavyList.length - ALL.length,
    );
    expect(light(t1)).toEqual(light(unset));
    expect(t1?.exclude).toEqual(unset?.exclude);
  });

  it("G10 a new import in the real yaml.ts joins all 5 real closures", () => {
    const NEW = "src/core/model/qe-newmod.ts";
    const overlay: Tree = {
      has: (p) => p === NEW || realTree.has(p),
      read: (p) =>
        p === NEW
          ? ""
          : p === YAML
            ? `import "./qe-newmod.js";\n${realTree.read(YAML)}`
            : realTree.read(p),
    };
    const closures = Object.fromEntries(
      GATED.map((g) => [g, closure(g, overlay)]),
    );
    for (const g of GATED) expect(closures[g], g).toContain(NEW);
    expect(select([NEW], closures).run).toEqual(ALL);
  });
});
