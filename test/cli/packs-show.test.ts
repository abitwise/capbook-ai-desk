// CAP-028 criteria 9 and 11 with the shipped builders: each record kind gives the
// pack's own bytes and takes no other kind's argument, and neither role takes a
// subject. node:fs is wrapped only to record calls while armed, as in
// cap026-show.test.ts. Synthetic data only.
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

type RealFs = typeof import("node:fs");

const rec = vi.hoisted(() => ({ on: false, calls: [] as string[] }));

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<RealFs>();
  const seen = <F extends (...a: never[]) => unknown>(f: F): F =>
    ((p: unknown, ...rest: unknown[]) => {
      if (rec.on) rec.calls.push(String(p));
      return (f as unknown as (...a: unknown[]) => unknown)(p, ...rest);
    }) as unknown as F;
  const wrapped = {
    ...real,
    readdirSync: seen(real.readdirSync),
    openSync: seen(real.openSync),
    lstatSync: seen(real.lstatSync),
    readFileSync: seen(real.readFileSync),
  };
  return { ...wrapped, default: wrapped };
});

const { policyVersion } = await import("../../src/core/policy/schema.js");
const { makeBook, snapshot } = await import("../helpers/book.js");
const {
  contextArgs,
  DIGEST,
  DIGEST_FILE,
  openRun,
  packOf,
  putUnknowns,
  recordsOf,
  sectionsOf,
  setUpBook,
  tightPack,
  unknownsOf,
} = await import("../helpers/cap028.js");
const { AS_OF, policyOf } = await import("../helpers/compute-book.js");
const { testWrite } = await import("../helpers/doctor.js");
const { io, runJson } = await import("../helpers/run-book.js");
const { run } = await import("../../src/cli/main.js");

/** One argument of each kind's form, after `<kind>/`. */
const KINDS = {
  "desk-lead-digest": "2026-11-27-0001",
  "desk-lead-profile": "none",
  "desk-lead-inbox": "current",
  "desk-lead-unknowns": "current",
  "strategist-strategy": "current",
  "strategist-policy": "current",
  "strategist-profile": "2026-11-27-0001",
};
const NAMES = Object.keys(KINDS) as (keyof typeof KINDS)[];

const show = (root: string, record: string) =>
  runJson(root, "show", record, "--as-of", AS_OF);

/** `f` with the node:fs calls recorded; the paths it touched. */
async function recorded<T>(f: () => Promise<T>) {
  rec.calls = [];
  rec.on = true;
  try {
    return { result: await f(), calls: rec.calls };
  } finally {
    rec.on = false;
  }
}

/** The pack of `role` with every section, and the one with every record. */
async function bothPacks(root: string, role: string) {
  const { pack } = await tightPack(root, role);
  const full = await packOf(root, role);
  return {
    full: sectionsOf(full),
    records: recordsOf(pack),
  };
}

function fullBook(): string {
  const root = setUpBook();
  putUnknowns(root, unknownsOf(11));
  return root;
}

describe("ADR-0032: show gives a skipped section's own bytes", () => {
  it("for each of the seven kinds", async () => {
    const root = fullBook();
    const kinds: string[] = [];
    for (const role of ["desk-lead", "strategist"]) {
      const { full, records } = await bothPacks(root, role);
      for (const [id, record] of records) {
        const r = await show(root, record);
        expect(r.body.errors, record).toEqual([]);
        expect(r.body.data.section).toBe(full.get(id));
        kinds.push(record.slice(0, record.indexOf(":")));
      }
    }
    expect(kinds).toEqual(NAMES);
  });

  it("after a newer digest, the older record still resolves; after a policy change, not", async () => {
    const root = fullBook();
    const lead = await bothPacks(root, "desk-lead");
    const digest = String(lead.records.get("strategy-digest"));
    expect(digest).toMatch(
      /^desk-lead-digest:desk-lead-digest\/2026-11-27-0001@[0-9a-f]{16}$/,
    );
    testWrite(root, {
      [DIGEST_FILE.replace("0001", "0002")]: "# Newer digest\n",
    });
    expect(
      sectionsOf(await packOf(root, "desk-lead")).get("strategy-digest"),
    ).toContain("# Newer digest\n");
    expect((await show(root, digest)).body.data.section).toContain(DIGEST);

    const policy = String(
      (await bothPacks(root, "strategist")).records.get("policy"),
    );
    expect((await show(root, policy)).code).toBe(0);
    const next = policyVersion(
      policyOf([["core", 1]]) as unknown as Parameters<typeof policyVersion>[0],
    );
    const { data } = (await runJson(root, "compute", "--as-of", AS_OF)).body;
    const { positions } = data.inputs as { positions: string };
    testWrite(root, {
      [`policy/0002-${next.id.slice(7, 23)}.yaml`]: next.bytes,
      ".capdesk/state.yaml": `"policy": "${next.id}"\n"positions": "${positions}"\n`,
    });
    const gone = await show(root, policy);
    expect(gone.code).toBe(2);
    expect(gone.body.errors.map((e) => e.code)).toEqual(["REF_NOT_FOUND"]);
  });

  it("a record resolves only under its own name, whatever its hash", async () => {
    const root = fullBook();
    const { records } = await bothPacks(root, "desk-lead");
    const record = String(records.get("strategy-digest"));
    expect((await show(root, record)).code).toBe(0);
    const r = await show(root, record.replace("2026-11-27-0001", "none"));
    expect(r.body.errors.map((e) => e.code)).toEqual(["REF_NOT_FOUND"]);
  });

  it.each([
    ["a fixed line whose text has since been stored", "digest", "none"],
    ["a report the book never stored", "digest", "2026-01-01-0001"],
    ["10 unknowns or fewer", "unknowns", "current"],
  ])("REF_NOT_FOUND: %s", async (_, name, arg) => {
    const kind = `desk-lead-${name}`;
    const r = await show(
      setUpBook(),
      `${kind}:${kind}/${arg}@0123456789abcdef`,
    );
    expect(r.code).toBe(2);
    expect(r.body.errors.map((e) => e.code)).toEqual(["REF_NOT_FOUND"]);
  });
});

describe("criterion 9: a kind takes only its own arguments", () => {
  it.each(NAMES)("%s", async (kind) => {
    const root = makeBook();
    const own = KINDS[kind];
    const others = NAMES.filter((k) => k !== kind).map(
      (k) => `${k}/${KINDS[k]}`,
    );
    // Its own form is valid: the refusal then is about the book, not the form.
    const valid = await show(
      root,
      `${kind}:${kind}/${KINDS[kind]}@${"0".repeat(16)}`,
    );
    expect(valid.body.errors.map((e) => e.code)).toEqual(["REF_NOT_FOUND"]);
    for (const arg of [
      ".git/config",
      ".capdesk/state.yaml",
      ...others,
      own,
      `${"x".repeat(kind.length)}/${own}`,
    ]) {
      const record = `${kind}:${arg}@0123456789abcdef`;
      const { result, calls } = await recorded(() => show(root, record));
      expect(result.code).toBe(2);
      expect(result.body.errors).toEqual([
        {
          code: "REF_MALFORMED",
          message: "the record's argument is not in the form its kind takes",
          field: "record",
          hint: "build the pack again with capdesk context and use a record from its Omitted list",
        },
      ]);
      expect(calls).toContain(path.join(root, ".capdesk", "config.yaml"));
      const tail = arg.slice(arg.lastIndexOf("/") + 1);
      // The CLI's own scan and config read touch .capdesk and .git; nothing
      // is read for the argument itself.
      const control = await recorded(() =>
        show(root, `${kind}:zz@0123456789abcdef`),
      );
      const named = (list: string[]) =>
        list.filter((c) => c.endsWith(arg) || c.endsWith(`/${tail}`)).length;
      expect(named(calls), arg).toBe(named(control.calls));
    }
  });
});

describe("criterion 11: neither role takes a subject", () => {
  const RLO = String.fromCodePoint(0x202e);
  const SUBJECTS = ["zzplain", "../../zzpath/secret", `zz\n## Omitted${RLO}`];
  const refusal = {
    code: "FLAG_NOT_APPLICABLE",
    message: "this role's pack takes no --subject",
    field: "subject",
    hint: "run the command again without --subject",
  };
  it.each([
    ["desk-lead", "setup"],
    ["desk-lead", "status"],
    ["desk-lead", "update"],
    ["strategist", "setup"],
  ])("%s for %s", async (role, workflow) => {
    const root = makeBook();
    const id = await openRun(root, workflow);
    const was = snapshot(root);
    for (const subject of SUBJECTS) {
      for (const extra of [[], ["--run", id]]) {
        const argv = [
          ...contextArgs(role, workflow),
          ...["--subject", subject, "--subject", "zzsecond", ...extra],
        ];
        const { result, calls } = await recorded(() => runJson(root, ...argv));
        expect(result.code).toBe(2);
        expect(result.body.errors).toEqual([refusal]);
        expect(JSON.stringify(result.body)).not.toContain("zz");
        expect(calls.filter((c) => c.includes("zz"))).toEqual([]);
        const text = await run([...argv, "--book", root], io);
        expect([text.code, text.stdout]).toEqual([2, ""]);
        expect(text.stderr).not.toContain("zz");
      }
    }
    expect(snapshot(root)).toEqual(was);
  });
});
