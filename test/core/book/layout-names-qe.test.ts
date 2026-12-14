// CAP-136 QE (NFR-13; ADR-0016 rule 2): the names the core really creates while it
// builds and uses a book are Windows-safe and case-unique. The engineer's test
// reads a listed copy for the names `src` builds inline (version names, the
// import copy, the writer's temp name). This test observes them instead: node:fs
// is wrapped so every path the core creates (a create-open, a mkdir, a rename,
// a write) is recorded, and every writer runs through its real path: init,
// instruments set, positions import, policy set, prices set and run start. A
// rename or a new inline name in `src` that breaks rule 2 fails here by name, with
// no test edit. Synthetic ids and values only; no skip.
import { writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

type RealFs = typeof import("node:fs");

const seen = vi.hoisted(() => ({ paths: [] as string[] }));

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<RealFs>();
  const { O_CREAT } = real.constants;
  const record = (p: unknown) => {
    seen.paths.push(String(p));
  };
  const creates = (flags: unknown): boolean =>
    typeof flags === "number"
      ? (flags & O_CREAT) !== 0
      : typeof flags === "string" && /[wa]/.test(flags);
  const wrapped = {
    ...real,
    openSync: ((p: string, flags?: unknown, mode?: number) => {
      if (creates(flags)) record(p);
      return real.openSync(p, flags as number, mode);
    }) as RealFs["openSync"],
    mkdirSync: ((p: string, opts?: unknown) => {
      record(p);
      return real.mkdirSync(p, opts as undefined);
    }) as RealFs["mkdirSync"],
    renameSync: ((from: string, to: string) => {
      record(from);
      record(to);
      real.renameSync(from, to);
    }) as RealFs["renameSync"],
    writeFileSync: ((p: string, ...rest: unknown[]) => {
      record(p);
      real.writeFileSync(p, ...(rest as [string]));
    }) as RealFs["writeFileSync"],
  };
  return { ...wrapped, default: wrapped };
});

const { run } = await import("../../../src/cli/main.js");
const { tempDir } = await import("../../helpers/book.js");
const { apply, csv, importBook, ioAt, pos } =
  await import("../../helpers/import-book.js");
const { start } = await import("../../helpers/run-book.js");
const { policyText } = await import("../../helpers/policy.js");

/** `name` and each directory above it, book-relative. */
function withAncestors(name: string): string[] {
  const parts = name.split("/");
  return parts.map((_, i) => parts.slice(0, i + 1).join("/"));
}

const parentOf = (name: string): string =>
  name.slice(0, name.lastIndexOf("/") + 1);

/** One book, built and used through every core writer; the names it saw created. */
async function observedNames(): Promise<string[]> {
  seen.paths.length = 0;
  const root = importBook();
  const imported = await apply(
    root,
    csv(
      pos("A", { instrument: "ETF-WORLD" }),
      pos("A", { isin: "ZZ0TEST00029" }),
    ),
    "A",
  );
  if (imported.code !== 0) {
    throw new Error(`positions import: ${JSON.stringify(imported.body)}`);
  }
  const dir = tempDir();
  writeFileSync(path.join(dir, "p.yaml"), policyText());
  const policy = await run(
    ["policy", "set", "p.yaml", "--approval", "yes", "--book", root, "--json"],
    ioAt(dir),
  );
  if (policy.code !== 0) throw new Error(`policy set: ${policy.stdout}`);
  const prices = await run(
    [
      "prices",
      "set",
      "ETF-WORLD",
      "101.25",
      "--date",
      "2026-11-27",
      "--currency",
      "EUR",
      "--book",
      root,
      "--json",
    ],
    ioAt(dir),
  );
  if (prices.code !== 0) throw new Error(`prices set: ${prices.stdout}`);
  const started = await start(root);
  if (started.code !== 0) {
    throw new Error(`run start: ${JSON.stringify(started.body)}`);
  }
  const prefix = `${root}${path.sep}`;
  const names = new Set(
    seen.paths
      .filter((p) => p.startsWith(prefix))
      .map((p) => p.slice(prefix.length).split(path.sep).join("/"))
      .filter((rel) => rel !== ".git" && !rel.startsWith(".git/"))
      .flatMap(withAncestors),
  );
  return [...names].sort();
}

const BAD = new Set(["<", ">", ":", '"', "\\", "|", "?", "*"]);

/** True when a segment holds one of the eight refused characters or a control code. */
const refused = (segment: string): boolean =>
  [...segment].some((ch) => {
    const code = ch.codePointAt(0) ?? 0;
    return BAD.has(ch) || code <= 0x1f || code === 0x7f;
  });

describe("CAP-136 QE: names the core creates in a used book obey ADR-0016 rule 2", () => {
  it("the observed set holds every inline-built name, so the check is not empty", async () => {
    const names = await observedNames();
    const expected = [
      /^\.capdesk\/ledger\.jsonl$/,
      /^\.capdesk\/state\.yaml$/,
      /^\.capdesk\/lock$/,
      /^instruments\.yaml$/,
      /^policy\.yaml$/,
      /^policy\/[0-9]{4,}-[0-9a-f]{16}\.yaml$/,
      /^positions\/[0-9]{4,}-[0-9a-f]{16}\.yaml$/,
      /^imports\/[0-9a-f]{16}\.csv$/,
      /^prices\/2026-11-27\.yaml$/,
      /^runs\/[0-9]{4,}-status$/,
      /^runs\/[0-9]{4,}-status\/manifest\.yaml$/,
      /(^|\/)\.[^/]+\.[0-9]+\.capdesk-tmp$/,
    ];
    const missing = expected.filter((re) => !names.some((n) => re.test(n)));
    expect(missing.map(String)).toEqual([]);
  });

  it("no created name holds a refused character or a control code", async () => {
    const bad = (await observedNames()).filter((n) =>
      n.split("/").some(refused),
    );
    expect(bad).toEqual([]);
  });

  it("no two created names in one directory differ only by case", async () => {
    const names = await observedNames();
    const twins = names.filter((name) =>
      names.some(
        (other) =>
          other !== name &&
          parentOf(other) === parentOf(name) &&
          other.toLowerCase() === name.toLowerCase(),
      ),
    );
    expect(twins).toEqual([]);
  });

  it("the refusal check itself flags each refused character and the control range", () => {
    const samples = [...BAD, "\u0000", "\u0001", "\u001f", "\u007f"].map(
      (ch) => `a${ch}b`,
    );
    expect(samples.filter((s) => !refused(s))).toEqual([]);
    expect(["a b", "a~b", "a.b", "a-b", "\u0080", "é"].filter(refused)).toEqual(
      [],
    );
  });
});
