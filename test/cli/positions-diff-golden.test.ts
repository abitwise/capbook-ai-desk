// CAP-062 T6: golden output of `positions diff` for criteria 8, 9 and 10, text
// and JSON, inline (Test notes: "Golden output"). The envelope as_of is the
// injected clock's date, since the command takes no --as-of. The ids are the
// core serializer's hashes of the synthetic V1 and V2 (test/helpers/positions-book.ts).
import { describe, expect, it } from "vitest";
import { run, type Io } from "../../src/cli/main.js";
import { HOST, NOW } from "../helpers/book.js";
import { bookV1, bookV1V2 } from "../helpers/positions-book.js";

const io: Io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};

const V1 =
  "sha256:2bbe6c59ec1ff50b4fe01551855b84b29db5b8bb6b2f568be0b8301ecefe3a3b";
const V2 =
  "sha256:38c41da12b8327d5310a78c1d906b2225404fddb2732fc670fa3b34fd504c257";

function diff(root: string, ...args: string[]) {
  return run(["positions", "diff", ...args, "--book", root], io);
}

describe("positions diff golden output", () => {
  it("criterion 8: V1 against V2, no argument", async () => {
    const { root, s1, s2 } = bookV1V2();
    expect([s1.id, s2.id]).toEqual([V1, V2]);
    const json = await diff(root, "--json");
    expect(json.code).toBe(0);
    expect(json.stdout).toBe(
      '{"as_of":"2026-11-28","command":"positions diff","data":{"accounts":{"added":[],"changed":[{"account":"A","from":{"account":"A","as_of":"2026-11-01"},"to":{"account":"A","as_of":"2026-11-05"}}],"removed":[]},"cash":{"added":[],"changed":[{"account":"A","currency":"EUR","from":{"account":"A","amount":"500.00","currency":"EUR"},"to":{"account":"A","amount":"450.00","currency":"EUR"}}],"removed":[]},"from":{"as_of":"2026-11-02","id":"sha256:2bbe6c59ec1ff50b4fe01551855b84b29db5b8bb6b2f568be0b8301ecefe3a3b","parent":null},"positions":{"added":[{"account":"A","cost_basis":"310.00","currency":"EUR","instrument":"GOLD-ETC","quantity":"2"}],"changed":[{"account":"A","from":{"account":"A","cost_basis":"1234.56","currency":"EUR","instrument":"ETF-WORLD","quantity":"12.5"},"instrument":"ETF-WORLD","to":{"account":"A","cost_basis":"1234.56","currency":"EUR","instrument":"ETF-WORLD","quantity":"13"}}],"removed":[{"account":"A","cost_basis":"80.00","currency":"EUR","instrument":"ETF-EM","quantity":"4"}]},"to":{"as_of":"2026-11-05","id":"sha256:38c41da12b8327d5310a78c1d906b2225404fddb2732fc670fa3b34fd504c257","parent":"sha256:2bbe6c59ec1ff50b4fe01551855b84b29db5b8bb6b2f568be0b8301ecefe3a3b"}},"errors":[],"ok":true,"warnings":[]}\n',
    );
    const text = await diff(root);
    expect(text.code).toBe(0);
    expect(text.stderr).toBe("");
    expect(text.stdout).toBe(
      [
        "positions added: account: A, instrument: GOLD-ETC, quantity: 2, cost_basis: 310.00, currency: EUR\n",
        "positions removed: account: A, instrument: ETF-EM, quantity: 4, cost_basis: 80.00, currency: EUR\n",
        "positions changed: account: A, instrument: ETF-WORLD, quantity: 12.5 -> 13, cost_basis: 1234.56, currency: EUR\n",
        "cash changed: account: A, currency: EUR, amount: 500.00 -> 450.00\n",
        "accounts changed: account: A, as_of: 2026-11-01 -> 2026-11-05\n",
      ].join(""),
    );
  });

  it("criterion 9: V2 against itself", async () => {
    const { root, s2 } = bookV1V2();
    const json = await diff(root, s2.id, s2.id.slice(7, 23), "--json");
    expect(json.code).toBe(0);
    expect(json.stdout).toBe(
      '{"as_of":"2026-11-28","command":"positions diff","data":{"accounts":{"added":[],"changed":[],"removed":[]},"cash":{"added":[],"changed":[],"removed":[]},"from":{"as_of":"2026-11-05","id":"sha256:38c41da12b8327d5310a78c1d906b2225404fddb2732fc670fa3b34fd504c257","parent":"sha256:2bbe6c59ec1ff50b4fe01551855b84b29db5b8bb6b2f568be0b8301ecefe3a3b"},"positions":{"added":[],"changed":[],"removed":[]},"to":{"as_of":"2026-11-05","id":"sha256:38c41da12b8327d5310a78c1d906b2225404fddb2732fc670fa3b34fd504c257","parent":"sha256:2bbe6c59ec1ff50b4fe01551855b84b29db5b8bb6b2f568be0b8301ecefe3a3b"}},"errors":[],"ok":true,"warnings":[]}\n',
    );
    const text = await diff(root, s2.id, s2.id.slice(7, 23));
    expect(text.stdout).toBe("no changes\n");
  });

  it("criterion 10: V1 alone, an empty base", async () => {
    const { root, s1 } = bookV1();
    expect(s1.id).toBe(V1);
    const json = await diff(root, "--json");
    expect(json.code).toBe(0);
    expect(json.stdout).toBe(
      '{"as_of":"2026-11-28","command":"positions diff","data":{"accounts":{"added":[{"account":"A","as_of":"2026-11-01"},{"account":"B","as_of":"2026-11-02"}],"changed":[],"removed":[]},"cash":{"added":[{"account":"A","amount":"500.00","currency":"EUR"},{"account":"B","amount":"10","currency":"USD"}],"changed":[],"removed":[]},"from":null,"positions":{"added":[{"account":"A","cost_basis":"80.00","currency":"EUR","instrument":"ETF-EM","quantity":"4"},{"account":"A","cost_basis":"1234.56","currency":"EUR","instrument":"ETF-WORLD","quantity":"12.5"},{"account":"B","cost_basis":"300.00","currency":"EUR","instrument":"BOND-EU","quantity":"3"}],"changed":[],"removed":[]},"to":{"as_of":"2026-11-02","id":"sha256:2bbe6c59ec1ff50b4fe01551855b84b29db5b8bb6b2f568be0b8301ecefe3a3b","parent":null}},"errors":[],"ok":true,"warnings":[]}\n',
    );
    const text = await diff(root);
    expect(text.code).toBe(0);
    expect(text.stdout).toBe(
      [
        "positions added: account: A, instrument: ETF-EM, quantity: 4, cost_basis: 80.00, currency: EUR\n",
        "positions added: account: A, instrument: ETF-WORLD, quantity: 12.5, cost_basis: 1234.56, currency: EUR\n",
        "positions added: account: B, instrument: BOND-EU, quantity: 3, cost_basis: 300.00, currency: EUR\n",
        "cash added: account: A, currency: EUR, amount: 500.00\n",
        "cash added: account: B, currency: USD, amount: 10\n",
        "accounts added: account: A, as_of: 2026-11-01\n",
        "accounts added: account: B, as_of: 2026-11-02\n",
      ].join(""),
    );
  });
});
