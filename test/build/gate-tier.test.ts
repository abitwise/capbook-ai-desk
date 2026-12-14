// ADR-0035 §2.5 (CAP-154): the tier guard. T1, the per-ticket gate, may leave out a
// T1-gated calibration file only through CAPDESK_T1_EXCLUDE, which vitest.config.ts reads
// through t1Exclude onto the heavy project's exclude, and only when scripts/gate-tier.mjs
// finds that none of the file's inputs changed. These cases pin the gated list, the
// throw rules, the selector's pure core (a fast-check property and pinned outputs on the
// real closures), the import-form scan on synthetic sources, and the script's main in
// temporary git repositories. No case runs a heavy file or a child vitest.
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
import fc from "fast-check";
import { configDefaults } from "vitest/config";
import { describe, expect, it } from "vitest";
import config, {
  HEAVY_TEST_FILES,
  T1_GATED_FILES,
  t1Exclude,
} from "../../vitest.config.js";
import {
  closure,
  FIXED_TRIGGERS,
  GATED,
  main,
  select,
} from "../../scripts/gate-tier.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const CASE_TIMEOUT_MS = 60_000;

const P4B2 = "test/core/model/parse-work-calibration-p4b-2.test.ts";
const P4B = "test/core/model/parse-work-calibration-p4b.test.ts";
const CAL = "test/core/model/parse-work-calibration.test.ts";
const CHILDREN = "test/core/model/parse-work-p4b-children.test.ts";
const QE = "test/core/model/parse-work-p4b-qe.test.ts";
const PINNED = [P4B2, P4B, CAL, CHILDREN, QE];
const YAML = "src/core/model/yaml.ts";
const ESCAPE = "src/core/model/escape.ts";
const VERSION = "src/core/positions/version.ts";
const BOOK = "test/helpers/book.ts";

type Tree = { has(p: string): boolean; read(p: string): string };

/** A synthetic tree of path to source. */
function treeOf(files: Readonly<Record<string, string>>): Tree {
  return {
    has: (p) => Object.hasOwn(files, p),
    read: (p) => files[p] ?? "",
  };
}

/** The real checkout. */
const realTree: Tree = {
  has: (p) => existsSync(join(root, p)),
  read: (p) => readFileSync(join(root, p), "utf8"),
};

const realClosures = Object.fromEntries(
  GATED.map((g) => [g, closure(g, realTree)]),
);

describe("the T1-gated list and t1Exclude (ADR-0035 §2.2, §2.3)", () => {
  // c3 to c6 pass "" for "not CI": an explicit undefined takes t1Exclude's default,
  // process.env.GITHUB_ACTIONS, which GitHub Actions sets to "true" on every step.
  it("c1 pins the 5 calibration files, all heavy, mirrored by the selector", () => {
    expect([...T1_GATED_FILES]).toEqual(PINNED);
    const heavy: readonly string[] = HEAVY_TEST_FILES;
    for (const f of T1_GATED_FILES) expect(heavy, f).toContain(f);
    expect(GATED).toEqual([...T1_GATED_FILES]);
  });

  it("c2 an unset or empty value leaves nothing out", () => {
    expect(t1Exclude(undefined, undefined)).toEqual([]);
    expect(t1Exclude("", undefined)).toEqual([]);
  });

  it("c3 one gated name, or all 5, is returned as given", () => {
    expect(t1Exclude(QE, "")).toEqual([QE]);
    expect(t1Exclude(PINNED.join(","), "")).toEqual(PINNED);
  });

  it("c4 a heavy file not gated, or a light file, throws naming it", () => {
    for (const name of [
      "test/cli/run-heap.test.ts",
      "test/build/heavy-files.test.ts",
    ])
      expect(() => t1Exclude(name, "")).toThrow(
        `names "${name}", which is not on T1_GATED_FILES`,
      );
  });

  it("c5 a repeated gated name throws", () => {
    expect(() => t1Exclude(`${CAL},${CAL}`, "")).toThrow(`"${CAL}" twice`);
  });

  it("c6 a trailing comma or a space-padded name throws", () => {
    expect(() => t1Exclude(`${CAL},`, "")).toThrow("not on T1_GATED_FILES");
    expect(() => t1Exclude(` ${CAL}`, "")).toThrow(` ${CAL}`);
  });

  it("c7 any non-empty value under GITHUB_ACTIONS=true throws", () => {
    expect(() => t1Exclude(CAL, "true")).toThrow("GITHUB_ACTIONS=true");
  });

  it("c8 under GITHUB_ACTIONS=true an unset or empty value leaves nothing out", () => {
    expect(t1Exclude(undefined, "true")).toEqual([]);
    expect(t1Exclude("", "true")).toEqual([]);
  });

  it("c9 heavy's exclude is vitest's default plus the variable's list, and nothing else", () => {
    const projects = config.test?.projects as {
      test: { name: string; exclude?: string[] };
    }[];
    const heavy = projects.find((p) => p.test.name === "heavy");
    // In npm test and CI the variable is unset, so this is configDefaults.exclude alone.
    expect(heavy?.test.exclude).toEqual([
      ...configDefaults.exclude,
      ...t1Exclude(process.env["CAPDESK_T1_EXCLUDE"]),
    ]);
  });
});

describe("the selector's pure core (ADR-0035 §2.4, §2.5)", () => {
  const POOL = [
    ...PINNED,
    YAML,
    ESCAPE,
    VERSION,
    BOOK,
    "src/core/book/read.ts",
    ...FIXED_TRIGGERS,
    "docs/readme.md",
    "memory-bank/plans/board.md",
  ];
  const changedPath = fc.oneof(
    fc.constantFrom(...POOL),
    fc.stringMatching(/^[a-z]{1,8}$/).map((x) => `test/cli/${x}-heap.test.ts`),
    fc.stringMatching(/^[a-z]{1,8}$/).map((x) => `src/core/${x}.ts`),
  );
  const closureArb = fc.oneof(
    fc.constant("a fail-closed reason"),
    fc.subarray(POOL.filter((p) => p.startsWith("src/") || p === BOOK)),
  );

  it("c10 excludes only gated files, partitions them, and only with no trigger hit", () => {
    fc.assert(
      fc.property(
        fc.array(changedPath, { maxLength: 12 }),
        fc.tuple(...GATED.map(() => closureArb)),
        (changed, cs) => {
          const closures = Object.fromEntries(
            GATED.map((g, i) => [g, cs[i] ?? "missing"]),
          );
          const out = select(changed, closures);
          expect(out.exclude.every((g) => GATED.includes(g))).toBe(true);
          expect([...out.run, ...out.exclude].sort()).toEqual(
            [...GATED].sort(),
          );
          expect(out.run).toEqual([...out.run].sort());
          expect(out.exclude).toEqual([...out.exclude].sort());
          for (const g of GATED) {
            const c = closures[g];
            const quiet =
              typeof c !== "string" &&
              !changed.some(
                (p) => p === g || c?.includes(p) || FIXED_TRIGGERS.includes(p),
              );
            expect(out.exclude.includes(g), g).toBe(quiet);
          }
          expect(JSON.stringify(select(changed, closures))).toBe(
            JSON.stringify(out),
          );
        },
      ),
      { numRuns: 300 },
    );
  });

  it("c11 pinned outputs on the real closures", () => {
    const run = (changed: string[]) => select(changed, realClosures).run;
    expect(run([])).toEqual([]);
    expect(run(["docs/x.md", "memory-bank/plans/board.md"])).toEqual([]);
    for (const c of Object.values(realClosures))
      expect(c).not.toContain("src/cli/main.ts");
    expect(run(["src/cli/main.ts"])).toEqual([]);
    for (const p of FIXED_TRIGGERS) expect(run([p]), p).toEqual(PINNED);
    expect(run([YAML])).toEqual(PINNED);
    expect(run([ESCAPE])).toEqual(PINNED);
    expect(run([VERSION])).toEqual([P4B, CHILDREN]);
    expect(run([BOOK])).toEqual([CHILDREN]);
    for (const g of PINNED) expect(run([g]), g).toEqual([g]);
    expect(select([VERSION], realClosures).reasons[P4B]).toEqual([VERSION]);
  });
});

describe("the closure scan (ADR-0035 §2.4)", () => {
  const G = "test/core/model/g.test.ts";
  const scan = (source: string, more: Record<string, string> = {}) =>
    closure(G, treeOf({ [G]: source, [YAML]: "", ...more }));
  // Recorded from main and from CAP-151 (d32c3710), which moves parseWork into DIST.
  const DIST_FN =
    'const DIST = (rel: string) =>\n  pathToFileURL(path.resolve(import.meta.dirname, "../../../dist", rel)).href;\n';
  const DIST_CONST =
    'const DIST = pathToFileURL(\n  path.resolve(import.meta.dirname, "../../../dist/core/model/yaml.js"),\n);\n';

  it("c12 each recognised form resolves to its src file", () => {
    const forms = [
      'import { PARSE_WORK_MAX, parseWork } from "../../../src/core/model/yaml.js";\n',
      'import {\n  PARSE_WORK_MAX,\n} from "../../../src/core/model/yaml.js";\n',
      'export { parseWork } from "../../../src/core/model/yaml.js";\n',
      'import "../../../src/core/model/yaml.js";\n',
      'const m = await import("../../../src/core/model/yaml.js");\n',
      `${DIST_FN}const C = \`\nconst { parseBook } = await import(\${JSON.stringify(DIST("core/model/yaml.js"))});\n\`;\n`,
      `${DIST_FN}const C = \`\nconst { parseWork, PARSE_WORK_MAX } = await import(\${JSON.stringify(DIST("core/model/yaml.js"))});\n\`;\n`,
      `${DIST_CONST}const C = \`\nconst { parseBook } = await import(\${JSON.stringify(DIST)});\n\`;\n`,
    ];
    for (const source of forms)
      expect(scan(source), source).toEqual([YAML, G].sort());
    // node: and bare specifiers are not files; prose "import (" is not a call
    expect(
      scan(
        'import { spawnSync } from "node:child_process";\nimport { Lexer } from "yaml";\n// an import (CAP-017)\nconst o = { kind: "import", file: "x" };\n',
      ),
    ).toEqual([G]);
  });

  it("c12 each unrecognised or unresolved form fails closed with a reason", () => {
    const failed: [string, string][] = [
      ["const m = await import(name);\n", "unrecognised import( form"],
      [
        `${DIST_FN}const C = \`await import(\${JSON.stringify(DIST("core/model/gone.js"))})\`;\n`,
        "has no src/core/model/gone.ts",
      ],
      ['import "./gone.js";\n', "unresolved import ./gone.js"],
      [
        'const D = [\n  "a/dist/core/model/yaml.js",\n  "b/dist/core/model/escape.js",\n];\nconst C = `await import(${JSON.stringify(D)})`;\n',
        "unrecognised import( form",
      ],
      [
        'const D = "x";\nconst C = `await import(${JSON.stringify(D)})`;\n',
        "unrecognised import( form",
      ],
    ];
    for (const [source, reason] of failed) {
      const c = scan(source, { [ESCAPE]: "" });
      expect(typeof c, source).toBe("string");
      expect(c, source).toContain(reason);
      const out = select([], { ...realClosures, [P4B2]: c });
      expect(out.run, source).toEqual([P4B2]);
      expect(out.reasons[P4B2]).toBe(c);
    }
  });

  it("c12 a new import in yaml.ts joins the closure and fires the trigger", () => {
    const NEW = "src/core/model/newmod.ts";
    const tree = treeOf({
      [P4B2]: 'import { parseWork } from "../../../src/core/model/yaml.js";\n',
      [YAML]: 'import "./newmod.js";\nimport { esc } from "./escape.js";\n',
      [ESCAPE]: "",
      [NEW]: "",
    });
    const c = closure(P4B2, tree);
    expect(c).toEqual([YAML, ESCAPE, NEW, P4B2].sort());
    const out = select([NEW], { ...realClosures, [P4B2]: c });
    expect(out.run).toEqual([P4B2]);
    expect(out.reasons[P4B2]).toEqual([NEW]);
  });

  it("c13 each real gated file scans clean and holds its pinned minimum", () => {
    const minimum: Record<string, string[]> = {
      [P4B2]: [YAML, ESCAPE],
      [P4B]: [YAML, ESCAPE, VERSION],
      [CAL]: [YAML, ESCAPE],
      [CHILDREN]: [YAML, ESCAPE, VERSION, BOOK],
      [QE]: [YAML, ESCAPE],
    };
    for (const g of GATED) {
      const c = realClosures[g];
      expect(Array.isArray(c), `${g}: ${String(c)}`).toBe(true);
      for (const f of minimum[g] ?? ["no minimum"]) expect(c, g).toContain(f);
    }
  });
});

describe("main, in a temporary git repository (ADR-0035 §2.4)", () => {
  // GIT_* is stripped so a hook-set GIT_DIR cannot redirect these commands; no global or
  // system config, and a fixed identity.
  const env = {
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
      { cwd: dir, env, encoding: "utf8", timeout: 10_000 },
    );
  const write = (dir: string, p: string, text: string) => {
    mkdirSync(join(dir, dirname(p)), { recursive: true });
    writeFileSync(join(dir, p), text);
  };

  /** A repo whose main holds the 5 gated files (yaml-only closures) and docs/a.md. */
  function withRepo(body: (dir: string) => void): void {
    const dir = mkdtempSync(join(tmpdir(), "capdesk-gate-tier-"));
    try {
      git(dir, "init", "-q", "-b", "main");
      for (const g of GATED)
        write(dir, g, 'import "../../../src/core/model/yaml.js";\n');
      write(dir, YAML, "");
      write(dir, "docs/a.md", "a\n");
      git(dir, "add", "-A");
      git(dir, "commit", "-q", "-m", "base");
      git(dir, "checkout", "-q", "-b", "ticket");
      body(dir);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
  const json = (stdout: string) =>
    JSON.parse(stdout) as {
      base: string;
      mergeBase: string | null;
      head: string | null;
      run: string[];
      exclude: string[];
      reasons: Record<string, string[] | string>;
    };

  it(
    "c14 a clean docs-only ticket excludes all 5, byte-identically, and as a list",
    { timeout: CASE_TIMEOUT_MS },
    () => {
      withRepo((dir) => {
        write(dir, "docs/a.md", "b\n");
        git(dir, "commit", "-q", "-am", "docs");
        const first = main(["--base", "main"], dir);
        expect(first.code).toBe(0);
        expect(first.stderr).toBe("");
        const out = json(first.stdout);
        expect(out.exclude).toEqual(PINNED);
        expect(out.run).toEqual([]);
        expect(out.base).toBe("main");
        expect(out.mergeBase).toBe(git(dir, "rev-parse", "main").trim());
        expect(out.head).toBe(git(dir, "rev-parse", "HEAD").trim());
        expect(main(["--base", "main"], dir).stdout).toBe(first.stdout);
        expect(main(["--exclude-list", "--base", "main"], dir)).toEqual({
          code: 0,
          stdout: `${PINNED.join(",")}\n`,
          stderr: "",
        });
      });
    },
  );

  it(
    "c14 a commit to a closure file runs every gated file that reads it",
    { timeout: CASE_TIMEOUT_MS },
    () => {
      withRepo((dir) => {
        write(dir, YAML, "export const x = 1;\n");
        git(dir, "commit", "-q", "-am", "yaml");
        const out = json(main(["--base", "main"], dir).stdout);
        expect(out.run).toEqual(PINNED);
        expect(out.reasons[CAL]).toEqual([YAML]);
        expect(main(["--base", "main", "--exclude-list"], dir).stdout).toBe(
          "\n",
        );
      });
    },
  );

  it(
    "c14 dirty tracked files, an unknown base, or no merge base exclude nothing, exit 0",
    { timeout: CASE_TIMEOUT_MS },
    () => {
      withRepo((dir) => {
        write(dir, "docs/a.md", "dirty\n");
        const dirty = main(["--base", "main"], dir);
        expect(dirty.code).toBe(0);
        expect(json(dirty.stdout).exclude).toEqual([]);
        expect(json(dirty.stdout).reasons[QE]).toBe("tracked files are dirty");
        git(dir, "checkout", "-q", "--", "docs/a.md");

        const unknown = main(["--base", "no-such-ref"], dir);
        expect(unknown.code).toBe(0);
        expect(json(unknown.stdout).exclude).toEqual([]);
        expect(json(unknown.stdout).reasons[P4B]).toBe(
          "base does not resolve: no-such-ref",
        );

        git(dir, "checkout", "-q", "--orphan", "lone");
        git(dir, "commit", "-q", "-m", "lone");
        const lone = json(main(["--base", "main"], dir).stdout);
        expect(lone.exclude).toEqual([]);
        expect(lone.reasons[CHILDREN]).toMatch(/^git error: /);
      });
    },
  );

  it("c14 a missing --base or an unknown argument is a usage error", () => {
    for (const args of [
      [],
      ["--exclude-list"],
      ["--base"],
      ["--base", "main", "--fast"],
      ["--base", "main", "--base", "main"],
    ]) {
      const r = main(args, root);
      expect(r.code, args.join(" ")).toBe(2);
      expect(r.stdout).toBe("");
      expect(r.stderr).toContain("usage: node scripts/gate-tier.mjs");
    }
  });
});
