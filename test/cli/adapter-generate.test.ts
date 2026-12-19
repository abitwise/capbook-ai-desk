// CAP-041: `adapter generate` through run() with DEFAULT_COMMANDS. Criteria 1 to
// 8, 10 and 12 to 18, the profile and flag refusals, the ADR-0011 scan exemption
// and the record's size. Criterion 9 is in test/core/book/adapter-install.test.ts,
// criterion 11 in adapter-generate-determinism.test.ts. Every book is a temp dir
// outside this repository; every refusal compares file hashes, ledger and HEAD.
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { run } from "../../src/cli/main.js";
import {
  commitCount,
  git,
  ledger,
  makeBook,
  snapshot,
  tempDir,
} from "../helpers/book.js";
import { brief, rewriteLine, sha256Hex, testWrite } from "../helpers/doctor.js";
import {
  io,
  manifestOf,
  refused,
  runJson,
  start,
} from "../helpers/run-book.js";

const REPO = fileURLToPath(new URL("../../", import.meta.url));
const { version: VERSION } = JSON.parse(
  readFileSync(path.join(REPO, "package.json"), "utf8"),
) as { version: string };

const RECORD = ".capdesk/install.json";
const SETTINGS = ".claude/settings.json";
const LEDGER = ".capdesk/ledger.jsonl";
const CHARTER = ".capdesk/kit/charter.md";
const BEGIN = "<!-- capdesk:begin adapter -->";
const END = "<!-- capdesk:end adapter -->";
const GENERATE = ["adapter", "generate", "--harness", "claude-code"];

const text = (root: string, rel: string) =>
  readFileSync(path.join(root, rel), "utf8");
const put = (root: string, rel: string, bytes: string) => {
  mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
  writeFileSync(path.join(root, rel), bytes);
};
const record = (root: string) =>
  JSON.parse(text(root, RECORD)) as Record<string, unknown> & {
    files: { path: string; sha256: string }[];
  };

/** Fails, never skips, when the host's temp dir sits in a governed repository. */
function noGovernedAncestor(root: string): void {
  for (let dir = root; ; dir = path.dirname(dir)) {
    const both = [".grugops", ".git"].every((n) =>
      existsSync(path.join(dir, n)),
    );
    expect(both, `${dir} holds both .grugops and .git`).toBe(false);
    if (path.dirname(dir) === dir) return;
  }
}

/** A generate that must exit 0. */
async function generate(root: string) {
  noGovernedAncestor(root);
  const r = await runJson(root, ...GENERATE);
  expect(r.body.errors).toEqual([]);
  expect(r.code).toBe(0);
  return r.body;
}

/** No adapter file and no install record is in the book. */
function nothingInstalled(root: string): void {
  for (const p of [RECORD, "AGENTS.md", "CLAUDE.md", ".capdesk/kit"])
    expect(existsSync(path.join(root, p)), p).toBe(false);
}

/** A book made by `capdesk init` at `<parent>/book`. */
async function bookUnder(parent: string): Promise<string> {
  const root = path.join(parent, "book");
  expect((await runJson(root, "init")).code).toBe(0);
  return root;
}

/** A temp dir with `.grugops/` and `.git` planted, the latter a directory or a file. */
function governed(gitAs: "dir" | "file"): string {
  const parent = tempDir();
  mkdirSync(path.join(parent, ".grugops"));
  if (gitAs === "dir") mkdirSync(path.join(parent, ".git"));
  else writeFileSync(path.join(parent, ".git"), "gitdir: /nowhere\n");
  return parent;
}

describe("criterion 1: the target", () => {
  it("(a) a non-book directory of this repository is NOT_A_BOOK and stays as it is", async () => {
    const status = () =>
      execFileSync("git", ["-C", REPO, "status", "--porcelain"], {
        encoding: "utf8",
      });
    const before = status();
    for (const dir of [REPO, path.join(REPO, "docs")]) {
      const { code, body } = await runJson(dir, ...GENERATE);
      expect(code).toBe(2);
      expect(body.errors.map((e) => e.code)).toEqual(["NOT_A_BOOK"]);
      expect(body.warnings).toEqual([]);
    }
    expect(status()).toBe(before);
  });

  it.each(["dir", "file"] as const)(
    "(b) a book under a planted .grugops/ and a .git %s is ADAPTER_TARGET_REFUSED",
    async (gitAs) => {
      const parent = governed(gitAs);
      const root = await bookUnder(parent);
      const body = await refused(root, ...GENERATE);
      expect(body.errors).toEqual([
        {
          code: "ADAPTER_TARGET_REFUSED",
          message:
            "the book is inside a directory that holds both .grugops and .git",
          file: parent,
          hint: "make the book in a directory outside any grugops-governed repository",
        },
      ]);
      nothingInstalled(root);

      writeFileSync(path.join(parent, "AGENTS.md"), "# theirs\n");
      const again = await refused(root, ...GENERATE);
      expect(brief(again.errors)).toEqual([`ADAPTER_TARGET_REFUSED ${parent}`]);
      expect(brief(again.warnings)).toContain(
        `ADAPTER_ANCESTOR_FILE ${path.join(parent, "AGENTS.md")}`,
      );
    },
  );

  it("the book root itself counts, and the nearest directory is named", async () => {
    const root = await bookUnder(governed("dir"));
    mkdirSync(path.join(root, ".grugops"));
    const body = await refused(root, ...GENERATE);
    expect(brief(body.errors)).toEqual([`ADAPTER_TARGET_REFUSED ${root}`]);
  });
});

describe("criteria 2 and 8: owner text in the marker files", () => {
  it("AGENTS.md: the owner's bytes are kept around one section", async () => {
    const root = makeBook();
    put(root, "AGENTS.md", `before\n${BEGIN}\nold\n${END}\nafter \t\n`);
    await generate(root);
    const now = text(root, "AGENTS.md");
    expect(now.startsWith(`before\n${BEGIN}\n## Capbook AI Desk\n`)).toBe(true);
    expect(now.endsWith(`${END}\nafter \t\n`)).toBe(true);
    expect(now.split(BEGIN)).toHaveLength(2);
    expect(now).not.toContain("old");
  });

  it("CLAUDE.md: the import goes inside the markers, and the file is listed", async () => {
    const root = makeBook();
    put(root, "CLAUDE.md", "# mine\n");
    await generate(root);
    expect(text(root, "CLAUDE.md")).toBe(
      `# mine\n${BEGIN}\n@AGENTS.md\n${END}\n`,
    );
    expect(record(root).files.map((f) => f.path)).toContain("CLAUDE.md");
  });

  it("no CLAUDE.md: the file is exactly @AGENTS.md and LF", async () => {
    const root = makeBook();
    await generate(root);
    expect(text(root, "CLAUDE.md")).toBe("@AGENTS.md\n");
  });
});

describe("criteria 3, 10, 13, 14 and 15: a generated book", () => {
  it("3: every generated file is listed with its hash and doctor exits 0", async () => {
    const root = makeBook();
    const before = snapshot(root).files;
    const body = await generate(root);
    const files = Object.entries(snapshot(root).files)
      .filter(([p, hash]) => !p.endsWith("/") && before[p] !== hash)
      .filter(([p]) => p !== RECORD && p !== ".capdesk/ledger.jsonl");
    expect(record(root).files).toEqual(
      files.map(([p, sha256]) => ({ path: p, sha256 })),
    );
    expect(files.map(([p]) => p)).toEqual(
      expect.arrayContaining([
        "AGENTS.md",
        "CLAUDE.md",
        SETTINGS,
        ".claude/agents/capdesk-desk-lead.md",
        ".capdesk/kit/charter.md",
      ]),
    );
    expect(body.data).toEqual({
      harness: "claude-code",
      written: [RECORD, ...files.map(([p]) => p)].sort(),
      removed: [],
    });
    expect(await runJson(root, "doctor")).toMatchObject({ code: 0 });
  });

  it("10 and 15: an edited settings file is one INSTALL_DRIFT, and a second generate refuses it", async () => {
    const root = makeBook();
    await generate(root);
    put(root, SETTINGS, '{\n  "permissions": {}\n}\n');
    const was = snapshot(root);
    const { code, body } = await runJson(root, "doctor");
    expect(code).toBe(2);
    expect(
      brief(body.errors.filter((e) => e.code === "INSTALL_DRIFT")),
    ).toEqual([`INSTALL_DRIFT ${SETTINGS}`]);
    expect(snapshot(root)).toEqual(was);

    const again = await refused(root, ...GENERATE);
    expect(again.errors).toEqual([
      {
        code: "ADAPTER_FILE_CONFLICT",
        message: "the file was changed since capdesk wrote it",
        file: SETTINGS,
        hint: "move the file out of the book and run the command again",
      },
    ]);
  });

  it("13: a second generate changes nothing, adds no ledger entry and no commit", async () => {
    const root = makeBook();
    await generate(root);
    const was = snapshot(root);
    const entries = ledger(root).length;
    expect((await generate(root)).data).toEqual({
      harness: "claude-code",
      written: [],
      removed: [],
    });
    expect(snapshot(root)).toEqual(was);
    expect(ledger(root)).toHaveLength(entries);
  });

  it("14: a deleted kit file comes back with its recorded bytes", async () => {
    const root = makeBook();
    await generate(root);
    const file = ".capdesk/kit/roles/desk-lead.md";
    const listed = record(root).files.find((f) => f.path === file);
    const was = snapshot(root).files[file];
    rmSync(path.join(root, file));
    expect((await generate(root)).data).toMatchObject({
      written: [RECORD, file],
    });
    expect(sha256Hex(text(root, file))).toBe(was);
    expect(listed?.sha256).toBe(was);
    expect(record(root).files).toContainEqual(listed);
    expect(await runJson(root, "doctor")).toMatchObject({ code: 0 });
  });
});

describe("criteria 4, 5, 7 and 17: refusals before the target check", () => {
  it("4: no --harness is FLAG_MISSING", async () => {
    const root = makeBook();
    const body = await refused(root, "adapter", "generate");
    expect(body.errors).toHaveLength(1);
    expect(body.errors[0]).toMatchObject({
      code: "FLAG_MISSING",
      field: "harness",
    });
  });

  it("5: an unknown config key is CONFIG_INVALID naming it", async () => {
    const root = makeBook();
    put(
      root,
      ".capdesk/config.yaml",
      `${text(root, ".capdesk/config.yaml")}harness: "x"\n`,
    );
    const body = await refused(root, ...GENERATE);
    expect(body.errors).toHaveLength(1);
    expect(body.errors[0]).toMatchObject({
      code: "CONFIG_INVALID",
      field: "harness",
    });
    nothingInstalled(root);
  });

  it("7: a missing config is CONFIG_INVALID with no field", async () => {
    const root = makeBook();
    rmSync(path.join(root, ".capdesk/config.yaml"));
    const body = await refused(root, ...GENERATE);
    expect(brief(body.errors)).toEqual(["CONFIG_INVALID .capdesk/config.yaml"]);
    expect(body.errors[0]).not.toHaveProperty("field");
    nothingInstalled(root);
  });

  it("7: an invalid config under a governed directory stops before the target check", async () => {
    const parent = governed("dir");
    writeFileSync(path.join(parent, "AGENTS.md"), "# theirs\n");
    const root = await bookUnder(parent);
    put(
      root,
      ".capdesk/config.yaml",
      `${text(root, ".capdesk/config.yaml")}harness: "x"\n`,
    );
    const body = await refused(root, ...GENERATE);
    expect(body.errors.map((e) => e.code)).toEqual(["CONFIG_INVALID"]);
    expect(body.warnings).toEqual([]);
  });

  it("17: antigravity is HARNESS_UNAVAILABLE, from argv alone", async () => {
    const argv = ["adapter", "generate", "--harness", "antigravity"];
    const root = makeBook();
    const { errors } = await refused(root, ...argv);
    expect(errors).toEqual([
      {
        code: "HARNESS_UNAVAILABLE",
        message: "this harness is not available in this version of capdesk",
        field: "harness",
        hint: "use --harness claude-code",
      },
    ]);
    expect((await runJson(tempDir(), ...argv)).body.errors).toEqual(errors);
  });

  it.each(["codex", "Claude-Code", "\ud800"])(
    "another --harness value is FLAG_VALUE_INVALID with no argv text",
    async (value) => {
      const root = makeBook();
      const body = await refused(root, ...GENERATE.slice(0, 3), value);
      expect(body.errors).toEqual([
        {
          code: "FLAG_VALUE_INVALID",
          message: "--harness must be claude-code or antigravity",
          field: "harness",
        },
      ]);
    },
  );

  it("--profile readonly is PROFILE_DENIED", async () => {
    const root = makeBook();
    const body = await refused(root, ...GENERATE, "--profile", "readonly");
    expect(body.errors.map((e) => e.code)).toEqual(["PROFILE_DENIED"]);
  });
});

describe("criterion 6: .grugops/ with no .git beside it", () => {
  it("does not refuse", async () => {
    const parent = tempDir();
    mkdirSync(path.join(parent, ".grugops"));
    for (let dir = parent; ; dir = path.dirname(dir)) {
      expect(existsSync(path.join(dir, ".git")), dir).toBe(false);
      if (path.dirname(dir) === dir) break;
    }
    const root = await bookUnder(parent);
    await generate(root);
    expect(existsSync(path.join(root, RECORD))).toBe(true);
    expect(existsSync(path.join(root, "AGENTS.md"))).toBe(true);
  });

  it("an ancestor CLAUDE.md is a warning on a success too", async () => {
    const parent = tempDir();
    writeFileSync(path.join(parent, "CLAUDE.md"), "# theirs\n");
    const root = await bookUnder(parent);
    const { warnings } = await generate(root);
    expect(brief(warnings)[0]).toBe(
      `ADAPTER_ANCESTOR_FILE ${path.join(parent, "CLAUDE.md")}`,
    );
  });
});

describe("criteria 12 and 16: files already in the book", () => {
  it("12: a settings file capdesk did not write is the one conflict", async () => {
    const root = makeBook();
    put(root, SETTINGS, '{ "model": "mine" }\n');
    const body = await refused(root, ...GENERATE);
    expect(body.errors).toEqual([
      {
        code: "ADAPTER_FILE_CONFLICT",
        message: "the file is present and was not written by capdesk",
        file: SETTINGS,
        hint: "move the file out of the book and run the command again",
      },
    ]);
    nothingInstalled(root);
  });

  it("16: a begin marker with no end marker is the one conflict", async () => {
    const root = makeBook();
    put(root, "AGENTS.md", `# mine\n${BEGIN}\nx\n`);
    const body = await refused(root, ...GENERATE);
    expect(brief(body.errors)).toEqual(["ADAPTER_FILE_CONFLICT AGENTS.md"]);
    expect(existsSync(path.join(root, RECORD))).toBe(false);
    expect(existsSync(path.join(root, "CLAUDE.md"))).toBe(false);
  });
});

describe("criterion 18: the install record", () => {
  it("has the four keys, one ledger entry and one commit, and run start reads its kit version", async () => {
    const root = makeBook();
    const [entries, commits] = [ledger(root).length, commitCount(root)];
    await generate(root);
    const { files, ...rest } = record(root);
    expect(files.length).toBeGreaterThan(0);
    expect(rest).toEqual({
      core_version: VERSION,
      harness: "claude-code",
      kit_version: VERSION,
    });
    const size = readFileSync(path.join(root, RECORD)).length;
    expect(size).toBeLessThanOrEqual(65536);
    expect(ledger(root)).toHaveLength(entries + 1);
    expect(ledger(root).at(-1)).toMatchObject({
      command: "adapter generate",
      run: null,
      files: [{ op: "write", path: RECORD }],
    });
    expect(commitCount(root)).toBe(commits + 1);
    expect(git(root, "log", "-1", "--format=%s")).toBe(
      "capdesk: adapter generate\n",
    );

    const started = await start(root);
    expect(started.code).toBe(0);
    expect(started.body.warnings).toEqual([]);
    expect(manifestOf(root, "0001-status").kit_version).toBe(VERSION);
  });

  it("a ledgered record whose kit_version is not a string: null in the manifest, INSTALL_DRIFT in doctor", async () => {
    const root = makeBook();
    testWrite(root, { [RECORD]: '{"files":[],"kit_version":5}\n' });
    expect((await start(root)).code).toBe(0);
    expect(manifestOf(root, "0001-status").kit_version).toBeNull();
    const { body } = await runJson(root, "doctor");
    expect(brief(body.errors)).toEqual([`INSTALL_DRIFT ${RECORD}`]);
  });
});

/** Breaks the chain in three ways; each leaves a ledger that differs from HEAD's. */
const BREAKS: [string, (root: string) => void][] = [
  [
    "the last entry's approval text changed, its hash recomputed",
    (root) => {
      rewriteLine(root, ledger(root).length, (entry) => ({
        ...entry,
        approval: {
          ...(entry["approval"] as object),
          instruction: "something the owner never said",
        },
      }));
    },
  ],
  [
    "the last entry removed",
    (root) => {
      const lines = text(root, LEDGER).split("\n");
      put(root, LEDGER, `${lines.slice(0, -2).join("\n")}\n`);
    },
  ],
  ["a ledger of 0 bytes", (root) => put(root, LEDGER, "")],
];

/** A book, generated first or not, whose last ledger entry is an owner approval. */
async function approvedBook(generated: boolean): Promise<string> {
  const root = makeBook();
  if (generated) await generate(root);
  testWrite(root, { "strategy.md": "# one\n" });
  put(root, "strategy.md", "# two\n");
  const adopt = ["ledger", "adopt", "strategy.md", "--approval", "adopt it"];
  expect((await runJson(root, ...adopt)).code).toBe(0);
  expect(ledger(root).at(-1)).toMatchObject({
    approval: { instruction: "adopt it" },
  });
  return root;
}

/** The one CHAIN_BROKEN that doctor gives. */
async function chainBroken(root: string) {
  const { body } = await runJson(root, "doctor");
  const found = body.errors.filter((e) => e.code === "CHAIN_BROKEN");
  expect(found).toHaveLength(1);
  return found;
}

describe("a broken ledger refuses it (D-041-1, Security S-1)", () => {
  const cases = BREAKS.flatMap(([name, damage]) =>
    [false, true].map((generated) => ({ name, damage, generated })),
  );
  it.each(cases)(
    "$name (generated before: $generated): nothing is written and doctor still reports it",
    async ({ damage, generated }) => {
      const root = await approvedBook(generated);
      damage(root);
      if (generated) rmSync(path.join(root, CHARTER));
      const found = await chainBroken(root);
      const body = await refused(root, ...GENERATE);
      expect(body.errors).toEqual(found);
      expect(body.warnings).toEqual([]);
      expect(existsSync(path.join(root, ".capdesk/lock"))).toBe(false);
      expect(await chainBroken(root)).toEqual(found);
    },
  );

  it("the ledger restored from HEAD: generate repairs the book and doctor is clean", async () => {
    const root = await approvedBook(true);
    BREAKS[0]?.[1](root);
    rmSync(path.join(root, CHARTER));
    await refused(root, ...GENERATE);
    git(root, "checkout", "HEAD", "--", LEDGER);
    expect((await generate(root)).data).toMatchObject({
      written: [RECORD, CHARTER],
    });
    const { code, body } = await runJson(root, "doctor");
    expect(code).toBe(0);
    expect(body.errors).toEqual([]);
  });

  it("comes before the config check", async () => {
    const root = await approvedBook(false);
    BREAKS[0]?.[1](root);
    rmSync(path.join(root, ".capdesk/config.yaml"));
    const body = await refused(root, ...GENERATE);
    expect(body.errors.map((e) => e.code)).toEqual(["CHAIN_BROKEN"]);
    expect(body.warnings).toEqual([]);
  });

  it("comes also when there is nothing to write", async () => {
    const root = await approvedBook(true);
    expect((await generate(root)).data).toMatchObject({ written: [] });
    BREAKS[0]?.[1](root);
    const found = await chainBroken(root);
    expect((await refused(root, ...GENERATE)).errors).toEqual(found);
  });
});

describe("the step 2a exemption (ADR-0011) and text mode", () => {
  it("a pending OWNER_EDIT does not stop it and is left pending", async () => {
    const root = makeBook();
    testWrite(root, { "strategy.md": "# one\n" });
    put(root, "strategy.md", "# two\n");
    const { warnings } = await generate(root);
    expect(warnings.map((w) => w.code)).not.toContain("OUT_OF_BAND_PENDING");
    expect(text(root, "strategy.md")).toBe("# two\n");
    const { body } = await runJson(root, "doctor");
    expect(brief(body.errors)).toEqual(["OWNER_EDIT strategy.md"]);
  });

  it("prints the two counts", async () => {
    const root = makeBook();
    await generate(root);
    const r = await run([...GENERATE, "--book", root], io);
    expect(r.code).toBe(0);
    expect(r.stdout).toBe("adapter generated: 0 files written, 0 removed\n");
  });
});
