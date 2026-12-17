// CAP-024 T5: `run start`, `run finish` and `run status` through run() with
// DEFAULT_COMMANDS. Criteria 1 to 3, 5, 7 (first half), 8 to 13 (first half), 16
// (the missing and `0007-x` cases), 17 and the `--dispatch` floor. Every refusal
// carries the NFR-10 compare (file hashes, HEAD, the commit count). Synthetic data.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { run } from "../../src/cli/main.js";
import { runStartCommand } from "../../src/cli/commands.js";
import { readHeads } from "../../src/core/book/versions.js";
import { parseBook } from "../../src/core/model/yaml.js";
import { ledger, makeBook, NOW, snapshot, tempDir } from "../helpers/book.js";
import {
  AS_OF,
  close,
  computeBook,
  policyOf,
  pos,
  putPrices,
} from "../helpers/compute-book.js";
import { testWrite } from "../helpers/doctor.js";
import {
  AFTER,
  crit12Book,
  io,
  manifestOf,
  refused,
  runJson,
  start,
} from "../helpers/run-book.js";

const VERSION = (
  JSON.parse(
    readFileSync(new URL("../../package.json", import.meta.url), "utf8"),
  ) as { version: string }
).version;

const codes = (ps: { code: string }[]) => ps.map((p) => p.code);

describe("criterion 1: run start writes the manifest", () => {
  it("creates runs/0001-status/manifest.yaml equal to the golden, with 1 ledger entry carrying the run id", async () => {
    const root = crit12Book();
    const entries = ledger(root).length;
    const { code, body } = await start(root, "--harness", "claude-code");
    expect(code).toBe(0);
    expect(body.data).toEqual({
      run: "0001-status",
      dispatch_mode: "role-load",
      dispatch_forced: false,
    });
    const text = readFileSync(
      path.join(root, "runs/0001-status/manifest.yaml"),
      "utf8",
    );
    const heads = readHeads(root);
    if (!heads.ok) throw new Error("heads");
    const golden = readFileSync(
      new URL("../fixtures/run/0001-status.manifest.yaml", import.meta.url),
      "utf8",
    )
      .replace("<core_version>", VERSION)
      .replace("<policy>", String(heads.policy))
      .replace("<positions>", String(heads.positions));
    expect(text).toBe(golden);
    const m = manifestOf(root, "0001-status");
    expect(m).toMatchObject({
      status: "open",
      dispatch_mode: "role-load",
      policy: heads.policy,
      positions: heads.positions,
      as_of: AS_OF,
      kit_version: null,
    });
    const after = ledger(root);
    expect(after.length).toBe(entries + 1);
    expect(after.at(-1)).toMatchObject({
      command: "run start",
      run: "0001-status",
      files: [{ op: "write", path: "runs/0001-status/manifest.yaml" }],
    });
  });

  it("text mode prints the run id and the dispatch mode", async () => {
    const root = makeBook();
    const r = await run(
      [
        "run",
        "start",
        "--workflow",
        "setup",
        "--dispatch",
        "spawn",
        "--book",
        root,
      ],
      io,
    );
    expect(r.code).toBe(0);
    expect(r.stdout).toBe("run: 0001-setup\ndispatch mode: spawn\n");
  });
});

describe("criteria 2 and 3: run finish and run status", () => {
  it("finish sets status finished and finished_at; status reports finished and no verified artifact", async () => {
    const root = makeBook();
    await start(root);
    const entries = ledger(root).length;
    const fin = await runJson(root, "run", "finish", "0001-status");
    expect(fin.code).toBe(0);
    expect(fin.body.data).toEqual({
      run: "0001-status",
      status: "finished",
      finished_at: NOW,
    });
    expect(manifestOf(root, "0001-status")).toMatchObject({
      status: "finished",
      finished_at: NOW,
    });
    expect(ledger(root).length).toBe(entries + 1);
    expect(ledger(root).at(-1)).toMatchObject({
      command: "run finish",
      run: "0001-status",
    });
    const st = await runJson(root, "run", "status", "0001-status");
    expect(st.code).toBe(0);
    expect(st.body.data).toEqual({
      run: "0001-status",
      workflow: "status",
      status: "finished",
      started_at: NOW,
      finished_at: NOW,
      outcome_reasons: [],
      reason: null,
      verified_artifact: false,
    });
    const t = await run(["run", "status", "0001-status", "--book", root], io);
    expect(t.stdout).toBe(
      "run: 0001-status\nstatus: finished\nverified artifact: no\n",
    );
    const two = makeBook();
    await start(two);
    const f = await run(["run", "finish", "0001-status", "--book", two], io);
    expect(f.stdout).toBe("run: 0001-status\nstatus: finished\n");
  });

  it("run status with no id lists the run ids by number; an empty book lists none", async () => {
    const root = makeBook();
    expect((await runJson(root, "run", "status")).body.data).toEqual({
      runs: [],
    });
    expect((await run(["run", "status", "--book", root], io)).stdout).toBe(
      "no runs\n",
    );
    await start(root);
    await runJson(root, "run", "finish", "0001-status");
    await runJson(
      root,
      "run",
      "start",
      "--workflow",
      "setup",
      "--dispatch",
      "spawn",
    );
    const { code, body } = await runJson(root, "run", "status");
    expect(code).toBe(0);
    expect(body.data).toEqual({ runs: ["0001-status", "0002-setup"] });
    expect((await run(["run", "status", "--book", root], io)).stdout).toBe(
      "0001-status\n0002-setup\n",
    );
  });
});

describe("criterion 5: the ADR-0020 dispatch table through run()", () => {
  it.each([
    ["auto", ["--dispatch", "spawn"], "spawn", false, []],
    ["auto", ["--dispatch", "role-load"], "role-load", false, []],
    [
      "role-load",
      ["--dispatch", "spawn"],
      "role-load",
      true,
      ["DISPATCH_FORCED"],
    ],
    ["role-load", ["--dispatch", "role-load"], "role-load", false, []],
    ["role-load", [], "role-load", false, []],
  ])(
    "config %s, flags %j: mode %s, forced %s, warnings %j",
    async (setting, flags, mode, forced, warnings) => {
      const root = makeBook(setting);
      const { code, body } = await runJson(
        root,
        "run",
        "start",
        "--workflow",
        "status",
        ...flags,
      );
      expect(code).toBe(0);
      expect(body.data).toEqual({
        run: "0001-status",
        dispatch_mode: mode,
        dispatch_forced: forced,
      });
      expect(codes(body.warnings)).toEqual(warnings);
      expect(manifestOf(root, "0001-status")).toMatchObject({
        dispatch_mode: mode,
        dispatch_forced: forced,
      });
    },
  );

  it("config auto, --dispatch omitted: exit 2, DISPATCH_REQUIRED only, the book unchanged", async () => {
    const root = makeBook("auto");
    const body = await refused(root, "run", "start", "--workflow", "status");
    expect(body.errors).toEqual([
      {
        code: "DISPATCH_REQUIRED",
        message:
          "the book's dispatch setting is auto, so run start needs --dispatch",
        field: "dispatch",
        hint: "pass --dispatch spawn or --dispatch role-load",
      },
    ]);
  });

  it("the forced warning carries its fixed text", async () => {
    const root = makeBook("role-load");
    const { body } = await runJson(
      root,
      "run",
      "start",
      "--workflow",
      "status",
      "--dispatch",
      "spawn",
    );
    expect(body.warnings).toEqual([
      {
        code: "DISPATCH_FORCED",
        message: "the book's dispatch setting forces role-load mode",
        field: "dispatch",
      },
    ]);
  });
});

describe("criteria 7 and 13: a missing head records null and reads no input", () => {
  it("criterion 7: a fresh book records policy, positions and prices null", async () => {
    const root = makeBook();
    const { code } = await runJson(
      root,
      "run",
      "start",
      "--workflow",
      "setup",
      "--dispatch",
      "spawn",
    );
    expect(code).toBe(0);
    expect(manifestOf(root, "0001-setup")).toMatchObject({
      policy: null,
      positions: null,
      prices: null,
    });
  });

  it("criterion 13: a policy head alone, and a positions head alone, record prices null", async () => {
    const polOnly = computeBook({ policy: policyOf([["equity", 1]]) });
    const posOnly = computeBook({ positions: [pos("EQ-A", "1")] });
    for (const [root, key] of [
      [polOnly, "positions"],
      [posOnly, "policy"],
    ] as const) {
      const heads = readHeads(root);
      if (!heads.ok) throw new Error("heads");
      const { code } = await start(root);
      expect(code).toBe(0);
      expect(manifestOf(root, "0001-status")).toMatchObject({
        policy: heads.policy,
        positions: heads.positions,
        [key]: null,
        prices: null,
      });
    }
  });
});

describe("criterion 8: --workflow is required", () => {
  it("no --workflow: exit 2, exactly FLAG_MISSING field workflow, the book unchanged", async () => {
    const root = makeBook();
    const body = await refused(root, "run", "start", "--dispatch", "spawn");
    expect(body.errors).toEqual([
      expect.objectContaining({ code: "FLAG_MISSING", field: "workflow" }),
    ]);
  });
});

describe("criterion 9: the config check in the write order", () => {
  it("an unadopted hand edit of the config gives OUT_OF_BAND_PENDING naming it, no config or dispatch code", async () => {
    const root = makeBook("auto");
    writeFileSync(
      path.join(root, ".capdesk/config.yaml"),
      "schema: 1\napproval_mode: chat\ndispatch: always\ngit:\n  autocommit: true\n",
    );
    const body = await refused(root, "run", "start", "--workflow", "status");
    expect(codes(body.warnings)).toEqual(["OUT_OF_BAND_PENDING"]);
    expect(body.errors).toEqual([
      expect.objectContaining({
        code: "FILE_MODIFIED",
        file: ".capdesk/config.yaml",
      }),
    ]);
    expect(codes(body.errors)).not.toContain("DISPATCH_SETTING_INVALID");
    expect(codes(body.errors)).not.toContain("DISPATCH_REQUIRED");
  });

  it("a ledgered config holding dispatch: always gives DISPATCH_SETTING_INVALID, no DISPATCH_REQUIRED", async () => {
    const root = makeBook("auto");
    testWrite(root, {
      ".capdesk/config.yaml":
        "schema: 1\napproval_mode: chat\ndispatch: always\ngit:\n  autocommit: true\n",
    });
    const body = await refused(root, "run", "start", "--workflow", "status");
    expect(codes(body.errors)).toEqual(["DISPATCH_SETTING_INVALID"]);
    expect(body.errors[0]?.file).toBe(".capdesk/config.yaml");
  });
});

describe("criterion 10: --profile stays the global flag", () => {
  it("the run start spec declares no profile option", () => {
    expect(Object.keys(runStartCommand.options)).toEqual([
      "workflow",
      "dispatch",
      "harness",
    ]);
  });

  it.each([
    [["--profile", "interactive", "--profile", "readonly"], []],
    [
      ["--profile", "interactive"],
      ["--profile", "readonly"],
    ],
  ])(
    "profiles %j before and %j: PROFILE_DENIED, the book unchanged",
    async (pre, post) => {
      const root = makeBook();
      const was = snapshot(root);
      const order =
        post.length === 0
          ? ["run", "start", ...pre]
          : ["--profile", "readonly", "run", "start", ...pre];
      const r = await run(
        [
          ...order,
          "--workflow",
          "status",
          "--dispatch",
          "role-load",
          "--book",
          root,
          "--json",
        ],
        io,
      );
      expect(r.code).toBe(2);
      expect(
        codes((JSON.parse(r.stdout) as { errors: { code: string }[] }).errors),
      ).toEqual(["PROFILE_DENIED"]);
      expect(snapshot(root)).toEqual(was);
    },
  );
});

describe("criterion 11: --harness is written escaped and read back exactly", () => {
  it("U+202E, U+200B and U+0085 are escaped and read back; NO is double-quoted", async () => {
    const harness = "a\u202Eb\u200Bc\u0085d";
    const one = makeBook();
    expect((await start(one, "--harness", harness)).code).toBe(0);
    const text = readFileSync(
      path.join(one, "runs/0001-status/manifest.yaml"),
      "utf8",
    );
    for (const cp of ["\u202E", "\u200B", "\u0085"]) {
      expect(text.includes(cp)).toBe(false);
    }
    const parsed = parseBook(text);
    expect(parsed.ok && (parsed.value as { harness: string }).harness).toBe(
      harness,
    );
    const two = makeBook();
    await start(two, "--harness", "NO");
    const t2 = readFileSync(
      path.join(two, "runs/0001-status/manifest.yaml"),
      "utf8",
    );
    expect(t2).toContain('"harness": "NO"\n');
    expect(manifestOf(two, "0001-status").harness).toBe("NO");
  });
});

describe("criterion 12: prices equals compute's selection id", () => {
  it("equals compute --json data.inputs.prices, and a later close leaves it unchanged", async () => {
    const root = crit12Book();
    const c = await runJson(root, "compute", "--as-of", AS_OF);
    expect(c.code).toBe(0);
    const want = (c.body.data.inputs as { prices: string }).prices;
    expect((await start(root)).code).toBe(0);
    expect(manifestOf(root, "0001-status").prices).toBe(want);
    expect((await runJson(root, "run", "finish", "0001-status")).code).toBe(0);
    putPrices(root, "2026-11-29", {
      closes: [close("EQ-B", "77.00")],
      fx: [],
    });
    expect((await start(root)).code).toBe(0);
    expect(manifestOf(root, "0002-status").prices).toBe(want);
    expect(AFTER > AS_OF).toBe(true);
  });
});

describe("criterion 16: the run number", () => {
  it("a missing runs/ gives 0001; 0001-status plus an empty dir 0007-x gives 0008", async () => {
    const root = makeBook();
    expect((await start(root)).body.data.run).toBe("0001-status");
    await runJson(root, "run", "finish", "0001-status");
    mkdirSync(path.join(root, "runs/0007-x"));
    const { code, body } = await start(root);
    expect(code).toBe(0);
    expect(body.data.run).toBe("0008-status");
  });
});

describe("criterion 17: --workflow takes only the M0 names", () => {
  it.each(["a/b", "Setup", "../runs"])(
    "%s: exactly FLAG_VALUE_INVALID field workflow, no argv text, no runs/ entry",
    async (w) => {
      const root = makeBook();
      const body = await refused(
        root,
        "run",
        "start",
        "--workflow",
        w,
        "--dispatch",
        "role-load",
      );
      expect(body.errors).toEqual([
        {
          code: "FLAG_VALUE_INVALID",
          message: "--workflow must be setup, update or status",
          field: "workflow",
        },
      ]);
      const nonBook = tempDir();
      const nb = await runJson(
        nonBook,
        "run",
        "start",
        "--workflow",
        w,
        "--dispatch",
        "role-load",
      );
      expect(nb.code).toBe(2);
      expect(codes(nb.body.errors)).toEqual(["FLAG_VALUE_INVALID"]);
    },
  );

  it("floor: --dispatch other is FLAG_VALUE_INVALID field dispatch", async () => {
    const root = makeBook();
    const body = await refused(
      root,
      "run",
      "start",
      "--workflow",
      "status",
      "--dispatch",
      "other",
    );
    expect(body.errors).toEqual([
      {
        code: "FLAG_VALUE_INVALID",
        message: "--dispatch must be spawn or role-load",
        field: "dispatch",
      },
    ]);
  });
});
