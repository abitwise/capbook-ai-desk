// CAP-026 QE (cap026-qe): `context` and `show` through run() where the author's
// files stop: a missing or damaged .capdesk/state.yaml, stored packs edited or
// deleted by hand, roles and runs mixed, a run closed after a store, a failed
// commit and hostile `show` arguments (criteria 1, 4, 7, 14, 19, 21; NFR-01,
// NFR-03, NFR-10, NFR-14). Synthetic data only.
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { PackBuilder } from "../../src/core/context/builders.js";
import {
  git,
  ledger,
  makeBook,
  recordHandEdit,
  snapshot,
} from "../helpers/book.js";
import { AS_OF } from "../helpers/compute-book.js";
import {
  builderOf,
  jsonWith,
  opt,
  part,
  ROLE,
  runWith,
  subjectBuilder,
} from "../helpers/context-builders.js";
import { failingHook } from "../helpers/doctor.js";
import { manifestOf, runJson, start } from "../helpers/run-book.js";

const RUN = "0001-status";
const STATE = ".capdesk/state.yaml";
const OTHER = "test-analyst-2";
const otherBuilder: PackBuilder = {
  ...subjectBuilder,
  role: OTHER,
  kinds: [],
};
const BUILDERS = [subjectBuilder, otherBuilder];

const argv = (subject: string, run: string | null = RUN, role = ROLE) => [
  ...["context", role, "--workflow", "status", "--subject", subject],
  ...["--as-of", AS_OF],
  ...(run === null ? [] : ["--run", run]),
];
const store = (root: string, subject: string, run = RUN, role = ROLE) =>
  jsonWith(BUILDERS, root, argv(subject, run, role));
const codes = (p: { code: string }[]) => p.map((x) => x.code);
const packsOf = (root: string, run = RUN) =>
  (manifestOf(root, run).roles as { role: string; pack: string }[]).map(
    (r) => `${r.role} ${r.pack}`,
  );

async function openRun(): Promise<string> {
  const root = makeBook();
  expect((await start(root)).code).toBe(0);
  return root;
}

describe("cap026-qe: .capdesk/state.yaml missing or damaged", () => {
  // `recorded` writes the damage with a ledger entry, so step 2a finds nothing
  // pending and the command's own read of the heads is what refuses.
  const damages: [string, string | null, string][] = [
    ["missing", null, "FILE_MISSING"],
    ["not YAML", "policy: [\n", "FILE_MODIFIED"],
    ["not a map", '"x"\n', "FILE_MODIFIED"],
    ["no positions key", '"policy": null\n', "FILE_MODIFIED"],
    [
      "a head that is not an id",
      '"policy": "x"\n"positions": null\n',
      "FILE_MODIFIED",
    ],
  ];

  async function damaged(text: string | null, recorded: boolean) {
    const root = await openRun();
    const file = path.join(root, STATE);
    if (text === null) rmSync(file);
    else writeFileSync(file, text);
    if (recorded) recordHandEdit(root, STATE);
    return root;
  }

  it.each(damages)(
    "%s: context with and without --run, and show, refuse with 1 error and write nothing",
    async (_, text, code) => {
      const kinded = builderOf({ sections: () => [opt("a", [part("a")])] });
      for (const recorded of [true, false]) {
        const root = await damaged(text, recorded);
        const was = snapshot(root);
        for (const args of [
          argv("a", null),
          argv("a"),
          ["show", "part:a@0123456789abcdef", "--as-of", AS_OF],
        ]) {
          const r = await jsonWith([kinded], root, args);
          expect(r.code).toBe(2);
          expect(r.body.errors.map((e) => [e.code, e.file])).toEqual([
            [code, STATE],
          ]);
          expect(r.body.data).toEqual({});
          expect(codes(r.body.warnings)).toEqual(
            recorded ? [] : ["OUT_OF_BAND_PENDING"],
          );
        }
        expect(snapshot(root)).toEqual(was);
      }
    },
  );

  it("the role and the record kind are checked before the heads are read", async () => {
    const root = await damaged("policy: [\n", true);
    const c = await jsonWith(BUILDERS, root, argv("a", null, "nobody"));
    expect(codes(c.body.errors)).toEqual(["PACK_UNDEFINED"]);
    const s = await jsonWith(BUILDERS, root, [
      ...["show", "zz:a@0123456789abcdef"],
    ]);
    expect(codes(s.body.errors)).toEqual(["REF_KIND_UNKNOWN"]);
  });
});

describe("cap026-qe: a stored pack changed outside the core", () => {
  it("edited or deleted: every later store is refused, ledger adopt will not take it, git restores it", async () => {
    const root = await openRun();
    const a = (await store(root, "a")).body.data;
    const rel = String(a.path);
    const file = path.join(root, rel);
    for (const harm of [
      () => writeFileSync(file, `${String(a.pack)} `),
      () => rmSync(file),
    ]) {
      harm();
      const was = snapshot(root);
      for (const subject of ["a", "b"]) {
        const r = await store(root, subject);
        expect(r.code).toBe(2);
        expect(r.body.errors.map((e) => e.file)).toEqual([rel]);
        expect(codes(r.body.warnings)).toEqual(["OUT_OF_BAND_PENDING"]);
        expect(r.body.data).toEqual({});
      }
      const adopt = await runJson(
        root,
        ...["ledger", "adopt", rel, "--approval", "ok"],
      );
      expect(codes(adopt.body.errors)).toEqual(["NOT_ADOPTABLE"]);
      expect(snapshot(root)).toEqual(was);
      git(root, "checkout", "--", rel);
      expect((await store(root, "a")).body.data).toEqual(a);
    }
    expect(packsOf(root)).toHaveLength(1);
  });

  it("the stored pack is committed, with exactly its bytes", async () => {
    const root = await openRun();
    const { data } = (await store(root, "xé")).body;
    expect(git(root, "show", `HEAD:${String(data.path)}`)).toBe(data.pack);
    expect(git(root, "status", "--porcelain")).toBe("");
  });
});

describe("cap026-qe: roles and runs mixed", () => {
  it("the no-op looks at the role's own latest entry, and a role whose name extends another's stays apart", async () => {
    const root = await openRun();
    const a1 = (await store(root, "a")).body;
    const x = (await store(root, "a", RUN, OTHER)).body;
    const n = ledger(root).length;
    const again = (await store(root, "a")).body;
    expect(codes(again.warnings)).toEqual(["NO_CHANGE"]);
    expect(again.data).toEqual(a1.data);
    expect(ledger(root)).toHaveLength(n);
    expect(packsOf(root)).toEqual([
      `${ROLE} ${String(a1.data.id)}`,
      `${OTHER} ${String(x.data.id)}`,
    ]);
    expect(x.data.path).toMatch(
      /^runs\/0001-status\/packs\/test-analyst-2-[0-9a-f]{16}\.md$/,
    );
  });

  it("finish closes a run with packs: its own pack again is RUN_NOT_OPEN, not the no-op; a second run stores its own file", async () => {
    const root = await openRun();
    const a = (await store(root, "a")).body.data;
    expect((await runJson(root, "run", "finish", RUN)).code).toBe(0);
    const was = snapshot(root);
    const closed = await store(root, "a");
    expect(closed.code).toBe(2);
    expect(codes(closed.body.errors)).toEqual(["RUN_NOT_OPEN"]);
    expect(closed.body.data).toEqual({ run: RUN });
    expect(snapshot(root)).toEqual(was);

    const second = String((await start(root)).body.data.run);
    expect(second).toBe("0002-status");
    const b = (await store(root, "a", second)).body.data;
    expect(b.id).toBe(a.id);
    expect(b.path).toBe(String(a.path).replace(RUN, second));
    expect(packsOf(root, second)).toEqual([`${ROLE} ${String(a.id)}`]);
    expect(readFileSync(path.join(root, String(b.path)))).toEqual(
      readFileSync(path.join(root, String(a.path))),
    );
  });
});

describe("cap026-qe: the same book gives the same bytes (criterion 1, NFR-01)", () => {
  it("in two directories, with --run and without, the pack and its id are equal", async () => {
    const [one, two] = [await openRun(), await openRun()];
    const got = [
      await store(one, "a"),
      await store(two, "a"),
      await jsonWith(BUILDERS, one, argv("a", null)),
      await jsonWith(BUILDERS, two, argv("a", null)),
    ].map((r) => [r.code, r.body.data.pack, r.body.data.id]);
    expect(got[0]?.[0]).toBe(0);
    for (const g of got) expect(g).toEqual(got[0]);
    expect(String(got[0]?.[1])).not.toContain(one);
  });
});

describe("cap026-qe: a commit that fails", () => {
  it("is GIT_FAILED with the pack and its entry recorded; the same command again is the no-op", async () => {
    const root = await openRun();
    const hook = failingHook(root);
    const n = ledger(root).length;
    const r = await store(root, "a");
    expect(r.code).toBe(1);
    expect(codes(r.body.errors)).toEqual(["GIT_FAILED"]);
    expect(r.body.data).toEqual({});
    expect(ledger(root)).toHaveLength(n + 1);
    expect(packsOf(root)).toHaveLength(1);
    rmSync(hook);
    const again = await store(root, "a");
    expect(again.code).toBe(0);
    expect(codes(again.body.warnings)).toContain("NO_CHANGE");
    expect(ledger(root)).toHaveLength(n + 1);
    expect(packsOf(root)).toHaveLength(1);
  });
});

describe("cap026-qe: show with hostile arguments (criterion 19, NFR-14)", () => {
  const H = "0123456789abcdef";
  it.each([
    "",
    "@",
    ":@",
    `:a@${H}`,
    `part:@${H}`,
    `part:.@${H}`,
    `part:..@${H}`,
    `part:a/../../../../etc/passwd@${H}`,
    `part:a/@${H}`,
    `part:a\\b@${H}`,
    `part:a%2e%2e@${H}`,
    `part:a\u0000@${H}`,
    `part:a:b@${H}`,
    `part:a@b@${H}`,
    `part:a@${H}0`,
    ` part:a@${H}`,
    `part:a@${H} `,
    `part:a@${H}\r`,
    `part:ａ@${H}`,
    `рart:a@${H}`, // Cyrillic er
    `part:a@０123456789abcde`,
    `$(id):a@${H}`,
    `part:\u001b[2J\u202e@${H}`,
    `part:\uD800@${H}`,
    `${"k".repeat(33)}:a@${H}`,
    `part:${"a/".repeat(500_000)}a@${H}`,
  ])(
    "REF_MALFORMED for case %#, with the argument in data only",
    async (record) => {
      const root = makeBook();
      const was = snapshot(root);
      const r = await jsonWith([subjectBuilder], root, ["show", record]);
      expect(r.code).toBe(2);
      expect(codes(r.body.errors)).toEqual(["REF_MALFORMED"]);
      expect(Object.keys(r.body.errors[0] ?? {}).sort()).toEqual([
        "code",
        "field",
        "hint",
        "message",
      ]);
      expect(r.body.errors[0]?.message).toBe(
        "the record is not in the form <kind>:<arg>@<16 hex digits>",
      );
      expect(r.body.data).toEqual({ record });
      const text = await runWith([subjectBuilder], root, ["show", record]);
      expect([text.code, text.stdout]).toEqual([2, ""]);
      expect(text.stderr).toBe(
        "capdesk: REF_MALFORMED: the record is not in the form <kind>:<arg>@<16 hex digits> (field: record)\n" +
          "  hint: build the pack again with capdesk context and use a record from its Omitted list\n",
      );
      expect(snapshot(root)).toEqual(was);
    },
  );

  it.each(["constructor", "tostring", "hasownproperty"])(
    "a kind named like an Object member (%s) is REF_KIND_UNKNOWN",
    async (kind) => {
      const r = await jsonWith([subjectBuilder], makeBook(), [
        ...["show", `${kind}:a@${H}`],
      ]);
      expect(codes(r.body.errors)).toEqual(["REF_KIND_UNKNOWN"]);
    },
  );

  it("takes no --run, no second record and no flag-like record, and refuses each before the book is read", async () => {
    const root = makeBook();
    const rec = `part:a@${H}`;
    for (const [args, code] of [
      [["show", rec, "--run", RUN], "FLAG_UNKNOWN"],
      [["show", rec, rec], "ARGUMENT_UNEXPECTED"],
      [["show"], "ARGUMENT_MISSING"],
      [["show", "--part"], "FLAG_UNKNOWN"],
    ] as const) {
      const r = await jsonWith([subjectBuilder], root, args);
      expect([r.code, codes(r.body.errors)]).toEqual([2, [code]]);
    }
  });
});

describe("cap026-qe: show builds the section the pack would hold, or says why not", () => {
  // A section that prints the as-of and needs the policy head, over the budget.
  const wide = (asOf: string) => `${asOf}\n${"w".repeat(3000)}\n`;
  const dated: PackBuilder = builderOf({
    budgetBytes: 2048,
    sections: ({ asOf }) => [
      opt("dated", [part("figures", ["policy"]), part(wide(asOf))]),
    ],
  });
  const listed = async (root: string, ...flags: string[]) => {
    const r = await jsonWith([dated], root, [
      ...["context", ROLE, "--workflow", "status", ...flags],
    ]);
    const call = /`capdesk (show '([^']+)' --as-of (\S+))`/.exec(
      String(r.body.data.pack),
    );
    if (call === null) throw new Error("no Omitted line");
    return { record: String(call[2]), asOf: String(call[3]) };
  };

  it("the listed call gives it; one hash digit off, another as-of or no --as-of on another day does not", async () => {
    const root = makeBook();
    const { record, asOf } = await listed(root, "--as-of", AS_OF);
    expect(asOf).toBe(AS_OF);
    const ok = await jsonWith([dated], root, ["show", record, "--as-of", asOf]);
    expect(ok.code).toBe(0);
    expect(ok.body.data.section).toBe(
      `<!-- capdesk:section id=dated layer=situation -->\n## Heading dated\n\nNot available: no policy version yet.\n${wide(AS_OF)}\n`,
    );
    const off = `${record.slice(0, -1)}${record.endsWith("0") ? "1" : "0"}`;
    for (const args of [
      ["show", off, "--as-of", AS_OF],
      ["show", record, "--as-of", "2026-11-26"],
      ["show", record],
    ]) {
      const r = await jsonWith([dated], root, args);
      expect(codes(r.body.errors)).toEqual(["REF_NOT_FOUND"]);
      expect(r.body.data).toEqual({ record: args[1] });
    }
  });

  it("a fault the kind or the render gives is the only error, with its data", async () => {
    const fault = {
      ok: false as const,
      errors: [
        { code: "FILE_MISSING" as const, message: "gone", file: "x.yaml" },
      ] as [{ code: "FILE_MISSING"; message: string; file: string }],
      data: { missing: "x" },
    };
    const base = builderOf({
      sections: () => [opt("a", [{ heads: [], render: () => fault }])],
    });
    const [kind] = base.kinds;
    if (kind === undefined) throw new Error("no kind");
    const early = { ...base, kinds: [{ ...kind, section: () => fault }] };
    for (const builder of [base, early]) {
      const r = await jsonWith([builder], makeBook(), [
        ...["show", "part:a@0123456789abcdef"],
      ]);
      expect([r.code, r.body.errors, r.body.data]).toEqual([
        2,
        fault.errors,
        fault.data,
      ]);
    }
  });
});

describe("cap026-qe: the front matter names the build", () => {
  it("core_version is the one --version prints", async () => {
    const version = (await runWith([], makeBook(), ["--version"])).stdout;
    const { body } = await jsonWith(BUILDERS, makeBook(), argv("a", null));
    const line = /^"core_version": "([^"]+)"$/m.exec(String(body.data.pack));
    expect(version).toContain(String(line?.[1]));
    expect(line?.[1]).toMatch(/^\d+\.\d+\.\d+/);
  });
});

describe("cap026-qe: the omitted list in the manifest (criterion 2, with --run)", () => {
  it("holds the skipped ids in fill order, as data and the stored pack list them", async () => {
    const wide = [part("w".repeat(3000))];
    const builder = builderOf({
      budgetBytes: 2048,
      sections: () => [
        opt("z", wide),
        opt("fits", [part("x")]),
        opt("b", wide),
      ],
    });
    const root = await openRun();
    const r = await jsonWith([builder], root, argv("a"));
    expect(r.code).toBe(0);
    expect(r.body.data.omitted).toEqual(["z", "b"]);
    expect(manifestOf(root, RUN).roles).toEqual([
      {
        role: ROLE,
        pack: r.body.data.id,
        pack_bytes: r.body.data.bytes,
        omitted: ["z", "b"],
      },
    ]);
    const stored = readFileSync(
      path.join(root, String(r.body.data.path)),
      "utf8",
    );
    expect(
      [...stored.matchAll(/^- (\S+) \(\d+ bytes\)/gm)].map((m) => m[1]),
    ).toEqual(["z", "b"]);
  });
});
