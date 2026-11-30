// CAP-103 criterion 8 (guard): no core-written file moves under P4b (ADR-0001
// "YAML parse work (P4)" P4b pins; ADR-0006 "The write cap", gf-arch65). The
// builder is CAP-094 criterion 4's cash builder (parse-work-write.test.ts),
// copied so that file stays unedited: a head of 14 one-character accounts a..n
// with 17576 cash rows each, plus k cash rows on the one account ZZMARK, every
// row distinct, amount "1", built with the real serializer. k is the largest row
// count whose built version counts at most PARSE_WORK_MAX, solved with the
// exported counter. The builder only builds and counts (no parse), in a child
// (heap 4096 MiB, kill timer). The store and its refusal at k + 1 stay covered
// by the unedited parse-work-write.test.ts. The ADR's byte figure, 15272191,
// is the canonical cash-only version of one-character accounts a..z (gf-arch65,
// CAP-094 QE G3); the builder also builds that version at 258835 and 258836
// rows. The writer's builder writes "ZZMARK" on its k rows, so its bytes differ
// and its counts do not (no string there is over 128 characters).
import { execFileSync } from "node:child_process";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";

const DIST = (rel: string) =>
  pathToFileURL(path.resolve(import.meta.dirname, "../../../dist", rel)).href;

const BUILDER = `
const [{ serializeVersion, buildScoped }, { parseWork, PARSE_WORK_MAX }] = await Promise.all([
  import(${JSON.stringify(DIST("core/positions/version.js"))}),
  import(${JSON.stringify(DIST("core/model/yaml.js"))})]);
const { mark } = JSON.parse(process.argv[1]);
const L = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const CURRENCIES = [];
for (const a of L) for (const b of L) for (const c of L) CURRENCIES.push(a + b + c);
const FILE = "sha256:" + "1".repeat(64);
const changeOf = (account, n, source) => ({ account, asOf: "2026-11-03", positions: [],
  cash: Array.from({ length: n }, (_, i) => ({ account, currency: CURRENCIES[i], amount: "1" })),
  origin: { kind: "import", account, file: FILE, format: "csv", source } });
const accounts = [..."abcdefghijklmn"];
const cash = [];
for (const a of accounts) for (const c of CURRENCIES) cash.push({ account: a, currency: c, amount: "1" });
const head = { schema: 1, parent: null, as_of: "2026-11-02",
  origin: { kind: "import", account: "a", file: FILE, format: "csv", source: "x" },
  accounts: accounts.map((a) => ({ account: a, as_of: "2026-11-02" })), positions: [], cash };
const h = serializeVersion(head);
const text = (n, source = "x") => {
  const b = buildScoped(head, h.id, changeOf(mark, n, source));
  if (b.kind !== "version") throw new Error("builder: not a version");
  return new TextDecoder().decode(serializeVersion(b.version).bytes);
};
const count = (n) => parseWork(text(n), Number.POSITIVE_INFINITY);
// The count is linear in the change's rows: solve from 1 and 2, then check.
const c1 = count(1);
const per = count(2) - c1;
let k = 1 + Math.floor((PARSE_WORK_MAX - c1) / per);
while (count(k) > PARSE_WORK_MAX) k--;
while (count(k + 1) <= PARSE_WORK_MAX) k++;
const tk = text(k), tk1 = text(k + 1);
// The canonical cash-only version: accounts a..z, 17576 rows each, in order.
const all = [..."abcdefghijklmnopqrstuvwxyz"];
const canonical = (n) => {
  const rows = [];
  for (let i = 0; i < n; i++) rows.push({ account: all[Math.floor(i / CURRENCIES.length)],
    currency: CURRENCIES[i % CURRENCIES.length], amount: "1" });
  return new TextDecoder().decode(serializeVersion({ schema: 1, parent: null, as_of: "2026-11-02",
    origin: { kind: "import", account: "a", file: FILE, format: "csv", source: "x" },
    accounts: all.slice(0, Math.ceil(n / CURRENCIES.length)).map((a) => ({ account: a, as_of: "2026-11-02" })),
    positions: [], cash: rows }).bytes);
};
const c0 = canonical(258835), c1n = canonical(258836);
process.stdout.write(JSON.stringify({ k, headRows: cash.length,
  bytesK: Buffer.byteLength(tk), countK: parseWork(tk, Number.POSITIVE_INFINITY),
  bytesK1: Buffer.byteLength(tk1), countK1: parseWork(tk1, Number.POSITIVE_INFINITY),
  canonicalBytes: Buffer.byteLength(c0), canonicalCount: parseWork(c0, Number.POSITIVE_INFINITY),
  canonicalCount1: parseWork(c1n, Number.POSITIVE_INFINITY) }));
`;

describe("criterion 8: the writer's cash builder under P4b", () => {
  it("258835 rows count 144178931 (15272191 bytes in the canonical version); 258836 rows count 144179488", ({
    annotate,
  }) => {
    const built = JSON.parse(
      execFileSync(
        process.execPath,
        [
          "--max-old-space-size=4096",
          "--input-type=module",
          "-e",
          BUILDER,
          JSON.stringify({ mark: "ZZMARK" }),
        ],
        {
          encoding: "utf8",
          timeout: 240_000,
          killSignal: "SIGKILL",
          maxBuffer: 1 << 20,
        },
      ),
    ) as {
      k: number;
      headRows: number;
      bytesK: number;
      countK: number;
      bytesK1: number;
      countK1: number;
      canonicalBytes: number;
      canonicalCount: number;
      canonicalCount1: number;
    };
    void annotate(JSON.stringify(built));
    expect(built.headRows + built.k).toBe(258835);
    // the k rows' account is ZZMARK, 5 bytes longer than one character
    expect(built.bytesK).toBe(15336125);
    expect(built.countK).toBe(144178931);
    expect(built.countK1).toBe(144179488);
    expect(built.countK).toBeLessThanOrEqual(144179200);
    expect(built.countK1).toBeGreaterThan(144179200);
    expect(built.canonicalBytes).toBe(15272191);
    expect(built.canonicalCount).toBe(144178931);
    expect(built.canonicalCount1).toBe(144179488);
  }, 300_000);
});
