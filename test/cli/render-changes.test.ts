// CAP-046: `render changes [--since <id>|none]` through run() with DEFAULT_COMMANDS.
// Criteria 1, 8 to 12, 14, 15, 17 and 20 (ADR-0010, ADR-0026 gf-arch22, ADR-0036
// decision 4). The runs are made with `run start`, `run finish` and `run abandon`; a
// failed run has a stored artifact whose latest verdict is a FAIL. A damaged manifest
// has one letter changed so that it no longer fits the schema: the reader checks the
// form, not a hash. Synthetic ids and values only.
import {
  chmodSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { run } from "../../src/cli/main.js";
import type { PositionVersion } from "../../src/core/positions/version.js";
import { makeBook, snapshot } from "../helpers/book.js";
import { add, store, verdictOn } from "../helpers/cap025.js";
import {
  AS_OF,
  cashRow,
  exampleBook,
  pos,
  versionOf,
} from "../helpers/compute-book.js";
import { assertDeterministic } from "../helpers/determinism.js";
import { storeLedgered, type Stored } from "../helpers/positions-book.js";
import { assertSafeBody } from "../helpers/render-body.js";
import { io, refused, runJson } from "../helpers/run-book.js";

const NO_BASE = "No earlier status pack; nothing to compare.\n";
const RENDER = ["render", "changes", "--as-of", AS_OF];
const bin = fileURLToPath(new URL("../../dist/cli/index.js", import.meta.url));

interface RenderData {
  kind: string;
  refs: Record<string, string>;
  body: string;
  block: string;
}

const id16 = (id: string) => id.slice(7, 23);

async function changes(root: string, ...extra: string[]) {
  const r = await runJson(root, ...RENDER, ...extra);
  expect(r.body.errors).toEqual([]);
  expect(r.code).toBe(0);
  const data = r.body.data as unknown as RenderData;
  const { block } = data;
  const body = block.slice(
    block.indexOf("\n") + 1,
    block.lastIndexOf("<!-- capdesk:end"),
  );
  return { data, body, base: data.refs.base, warnings: r.body.warnings };
}

/** Opens a run on the current head and closes it; returns its id. */
async function runOf(
  root: string,
  workflow: "status" | "update",
  end: "finished" | "failed" | "abandoned",
): Promise<string> {
  const started = await runJson(
    root,
    ...["run", "start", "--workflow", workflow],
    ...["--dispatch", "role-load", "--as-of", AS_OF],
  );
  expect(started.code).toBe(0);
  const id = String(started.body.data.run);
  if (end === "failed") {
    const file = `reports/status-pack/${id}.md`;
    store(root, id, file, "status-pack", "# Status\n");
    add(root, id, "verdicts", verdictOn(file, "FAIL", ["no source"]));
  }
  const verb = end === "abandoned" ? "abandon" : "finish";
  expect((await runJson(root, "run", verb, id)).code).toBe(0);
  const shown = await runJson(root, "run", "status", id);
  expect(shown.body.data.status).toBe(end);
  return id;
}

const one = (quantity: string): PositionVersion =>
  versionOf([pos("FUND", quantity)], []);

/** A book with no position version, and a way to store the next head. */
function emptyBook() {
  const root = makeBook();
  return { root, head: (q: string): Stored => storeLedgered(root, one(q)) };
}

const manifest = (id: string) => `runs/${id}/manifest.yaml`;

/** Changes one letter of the manifest's `status` value, outside the core. */
function damage(root: string, id: string): void {
  const abs = path.join(root, manifest(id));
  const was = readFileSync(abs, "utf8");
  const now = was.replace(/"status": "./, '"status": "x');
  expect(now).not.toBe(was);
  expect(now).toHaveLength(was.length);
  writeFileSync(abs, now);
}

/** One changed byte near the end of a stored file. */
function flip(root: string, file: string): void {
  const abs = path.join(root, file);
  const bytes = readFileSync(abs);
  bytes.writeUInt8(bytes.readUInt8(bytes.length - 2) ^ 1, bytes.length - 2);
  writeFileSync(abs, bytes);
}

describe("the default base", () => {
  it("criteria 1 and 12: no finished status run: base none, the fixed text, data and the text-mode block", async () => {
    const root = exampleBook();
    const { data, body, base } = await changes(root);
    expect(base).toBe("none");
    expect(body).toBe(NO_BASE);
    expect(Object.keys(data).sort()).toEqual(["block", "body", "kind", "refs"]);
    expect(data.kind).toBe("changes");
    expect(Object.keys(data.refs)).toEqual(["base", "positions"]);
    expect(data.block.split("\n")[0]).toBe(
      `<!-- capdesk:begin v=1 block=changes as-of=${AS_OF} base=none positions=${String(data.refs.positions)} body=${data.body} -->`,
    );
    const text = await run([...RENDER, "--book", root], io);
    expect(text.code).toBe(0);
    expect(text.stdout).toBe(data.block);
  });

  it("criterion 9: a base equal to the head: 'No change since <id16>.' and the full id", async () => {
    const { root, head } = emptyBook();
    const p1 = head("1");
    await runOf(root, "status", "finished");
    const { body, base } = await changes(root);
    expect(body).toBe(`No change since ${id16(p1.id)}.\n`);
    expect(base).toBe(p1.id);
  });

  it("criterion 10: the latest finished status run names the base; --since overrides it", async () => {
    const { root, head } = emptyBook();
    const p1 = head("1");
    await runOf(root, "status", "finished");
    const p2 = head("2");
    await runOf(root, "update", "finished");
    await runOf(root, "status", "failed");
    await runOf(root, "status", "abandoned");
    const p3 = head("3");
    const auto = await changes(root);
    expect(auto.data.refs).toEqual({ base: p1.id, positions: p3.id });
    expect(auto.body).toContain("| changed | A | FUND | 1 -> 3 | 1.00 | EUR |");
    for (const ref of [id16(p2.id), p2.id]) {
      const since = await changes(root, "--since", ref);
      expect(since.base).toBe(p2.id);
      expect(since.body).toContain("| 2 -> 3 |");
    }
    const none = await changes(root, "--since", "none");
    expect([none.base, none.body]).toEqual(["none", NO_BASE]);
    const same = await changes(root, "--since", id16(p3.id));
    expect([same.base, same.body]).toEqual([
      p3.id,
      `No change since ${id16(p3.id)}.\n`,
    ]);
  });

  it("criterion 20: failed runs, a folder with no manifest and a damaged update manifest are passed over", async () => {
    const { root, head } = emptyBook();
    const p1 = head("1");
    await runOf(root, "status", "finished");
    head("2");
    await runOf(root, "status", "failed");
    await runOf(root, "status", "failed");
    const update = await runOf(root, "update", "finished");
    damage(root, update);
    mkdirSync(path.join(root, "runs/0009-status"));
    expect((await changes(root)).base).toBe(p1.id);
  });

  it("criterion 20: a finished run started with no positions head gives base none", async () => {
    const { root, head } = emptyBook();
    await runOf(root, "status", "finished");
    head("1");
    const { base, body } = await changes(root);
    expect([base, body]).toEqual(["none", NO_BASE]);
  });

  it("criterion 20: a damaged status manifest above the finished one refuses; --since reads no manifest", async () => {
    const { root, head } = emptyBook();
    const p1 = head("1");
    await runOf(root, "status", "finished");
    const bad = await runOf(root, "status", "abandoned");
    damage(root, bad);
    const body = await refused(root, ...RENDER);
    expect(body.errors.map((e) => [e.code, e.file])).toEqual([
      ["FILE_MODIFIED", manifest(bad)],
    ]);
    expect(body.data).toEqual({});
    expect((await changes(root, "--since", "none")).base).toBe("none");
    expect((await changes(root, "--since", p1.id)).base).toBe(p1.id);
  });

  it("a runs/ that cannot be listed is 1 FILE_MODIFIED on runs", async () => {
    const { root, head } = emptyBook();
    head("1");
    await runOf(root, "status", "finished");
    const was = snapshot(root);
    chmodSync(path.join(root, "runs"), 0o000);
    const r = await runJson(root, ...RENDER);
    chmodSync(path.join(root, "runs"), 0o755);
    expect(r.code).toBe(2);
    expect(r.body.errors.map((e) => [e.code, e.file])).toEqual([
      ["FILE_MODIFIED", "runs"],
    ]);
    expect(snapshot(root)).toEqual(was);
  });

  it("a base whose file is gone is FILE_MISSING naming the base id", async () => {
    const { root, head } = emptyBook();
    const p1 = head("1");
    await runOf(root, "status", "finished");
    head("2");
    rmSync(path.join(root, p1.file));
    const body = await refused(root, ...RENDER);
    expect(body.errors.map((e) => [e.code, e.field])).toEqual([
      ["FILE_MISSING", "positions"],
    ]);
    expect(body.data).toEqual({ missing: { positions: p1.id } });
  });
});

describe("the body", () => {
  const diffBook = async () => {
    const root = makeBook();
    storeLedgered(
      root,
      versionOf(
        [
          pos("FUND-GONE", "3"),
          pos("FUND-KEEP", "12.5", "A", "100.00"),
          pos("FUND-SAME", "1"),
        ],
        [cashRow("100.00"), cashRow("5.00", "USD")],
      ),
    );
    await runOf(root, "status", "finished");
    storeLedgered(
      root,
      versionOf(
        [
          pos("FUND-KEEP", "13", "A", "104.00"),
          pos("FUND-NEW", "2", "B", "20.00"),
          pos("FUND-SAME", "1"),
        ],
        [cashRow("80.00"), cashRow("7.00", "GBP", "B")],
      ),
    );
    return root;
  };

  it("criterion 17: every added, removed and changed row equals the golden, across the determinism matrix", async () => {
    const root = await diffBook();
    const golden = readFileSync(
      new URL("../fixtures/render/changes-diff.golden.md", import.meta.url),
      "utf8",
    );
    const { data, body } = await changes(root);
    expect(data.block).toBe(golden);
    expect(body.split("\n").filter((l) => /^\| (a|r|c)/.test(l))).toEqual([
      "| added | B | FUND-NEW | 2 | 20.00 | EUR |",
      "| removed | A | FUND-GONE | 3 | 1.00 | EUR |",
      "| changed | A | FUND-KEEP | 12.5 -> 13 | 100.00 -> 104.00 | EUR |",
      "| added | B | GBP | 7.00 |",
      "| removed | A | USD | 5.00 |",
      "| changed | A | EUR | 100.00 -> 80.00 |",
    ]);
    const runs = assertDeterministic(process.execPath, [
      bin,
      ...RENDER,
      "--book",
      root,
    ]);
    expect(runs[0]?.stdout.toString()).toBe(golden);
  }, 60_000);

  it("a later account date alone is no position or cash change", async () => {
    const root = makeBook();
    const p1 = storeLedgered(
      root,
      versionOf([pos("FUND", "1")], [], "2026-11-01"),
    );
    storeLedgered(root, one("1"));
    const { body } = await changes(root, "--since", p1.id);
    expect(body).toBe(`No position or cash change since ${id16(p1.id)}.\n`);
  });

  it("criterion 8: a hostile account id stays in its cell", async () => {
    const account = `a|b${String.fromCodePoint(0x202e)}`;
    const root = makeBook();
    const p1 = storeLedgered(root, versionOf([pos("FUND", "1", account)], []));
    storeLedgered(
      root,
      versionOf([pos("FUND", "2", account)], [cashRow("1", "EUR", account)]),
    );
    const { body } = await changes(root, "--since", p1.id);
    assertSafeBody(body);
    const BS = String.fromCharCode(92);
    expect(body).toContain(
      `| changed | a${BS}|b${BS}u{202e} | FUND | 1 -> 2 |`,
    );
    expect(body).toContain(`| added | a${BS}|b${BS}u{202e} | EUR | 1 |\n`);
  });
});

describe("refusals change no byte", () => {
  it.each([
    ["abc", "REF_MALFORMED"],
    ["00000000deadbeef", "REF_NOT_FOUND"],
  ])("criterion 11: --since %s is 1 %s", async (since, code) => {
    const body = await refused(exampleBook(), ...RENDER, "--since", since);
    expect(body.errors.map((e) => [e.code, e.field])).toEqual([
      [code, "since"],
    ]);
    expect(body.errors[0]?.message).not.toContain(since);
    expect(body.data).toEqual({ refs: { since } });
  });

  it("no positions head comes before a malformed --since", async () => {
    const body = await refused(makeBook(), ...RENDER, "--since", "abc");
    expect(body.errors.map((e) => e.code)).toEqual(["POSITIONS_HEAD_NONE"]);
    expect(body.data).toEqual({});
  });

  it("criterion 14: a damaged --since version is 1 FILE_MODIFIED", async () => {
    const { root, head } = emptyBook();
    const p1 = head("1");
    head("2");
    flip(root, p1.file);
    const since = id16(p1.id);
    const body = await refused(root, ...RENDER, "--since", since);
    expect(body.errors.map((e) => [e.code, e.file])).toEqual([
      ["FILE_MODIFIED", p1.file],
    ]);
    expect(body.data).toEqual({ refs: { since } });
  });

  it("criterion 14: a damaged head refuses whatever the base is; the file gone is 1 FILE_MISSING", async () => {
    const root = exampleBook();
    await runOf(root, "status", "finished"); // the base is the head
    const [name] = readdirSync(path.join(root, "positions"));
    const file = `positions/${String(name)}`;
    flip(root, file);
    for (const extra of [[], ["--since", "none"]]) {
      const body = await refused(root, ...RENDER, ...extra);
      expect(body.errors.map((e) => [e.code, e.file])).toEqual([
        ["FILE_MODIFIED", file],
      ]);
      expect(body.data).not.toHaveProperty("block");
    }
    rmSync(path.join(root, file));
    const gone = await refused(root, ...RENDER, "--since", "none");
    expect(gone.errors.map((e) => e.code)).toEqual(["FILE_MISSING"]);
  });
});

it("criterion 15: compute's out-of-band warnings are on changes too", async () => {
  const root = exampleBook();
  writeFileSync(path.join(root, "strategy.md"), "# edited\n");
  const c = await runJson(root, "compute", "--as-of", AS_OF);
  expect(c.body.warnings.map((w) => w.code)).toEqual(["OUT_OF_BAND_PENDING"]);
  expect((await changes(root)).warnings).toEqual(c.body.warnings);
});
