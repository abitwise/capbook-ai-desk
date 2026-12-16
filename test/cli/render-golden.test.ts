// CAP-030 T9: golden output of `render` (ADR-0003; ADR-0002 rule 6). Criteria 1
// and 3 (each kind equals its golden, twice), 16 (NFR-01: the assertDeterministic
// matrix on the built bin) and 9 (a hostile book through the CLI). The goldens in
// test/fixtures/render/ were generated once from the CLI on the example book and
// checked by hand against test/fixtures/compute/example.golden.txt: every figure
// is the `compute` string, and the policy, positions and prices refs are its
// head ids. Characters outside ASCII are built from code points. Synthetic data.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { run, type Io } from "../../src/cli/main.js";
import { BLOCK_KINDS } from "../../src/core/render/blocks.js";
import { HOST, NOW } from "../helpers/book.js";
import {
  AS_OF,
  before,
  cashRow,
  close,
  computeBook,
  exampleBook,
  pos,
  policyOf,
} from "../helpers/compute-book.js";
import { assertDeterministic } from "../helpers/determinism.js";
import { assertSafeBody } from "../helpers/render-body.js";

const io: Io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};
const bin = fileURLToPath(new URL("../../dist/cli/index.js", import.meta.url));

const golden = (kind: string) =>
  readFileSync(
    new URL(`../fixtures/render/${kind}.golden.md`, import.meta.url),
    "utf8",
  );

const render = (root: string, kind: string) =>
  run(["render", kind, "--book", root, "--as-of", AS_OF], io);

/** The body: everything after the begin line's LF up to the end line. */
const bodyOf = (block: string) =>
  block.slice(block.indexOf("\n") + 1, block.lastIndexOf("<!-- capdesk:end"));

describe("criteria 1 and 3: each kind on the example book equals its golden", () => {
  it.each(BLOCK_KINDS)(
    "%s: two runs, byte-identical, equal to the golden",
    async (kind) => {
      const root = exampleBook();
      const a = await render(root, kind);
      const b = await render(root, kind);
      expect(a.code).toBe(0);
      expect(a.stderr).toBe("");
      expect(b.stdout).toBe(a.stdout);
      expect(a.stdout).toBe(golden(kind));
    },
    20_000,
  );
});

describe("criterion 16: NFR-01, the determinism matrix on the built bin", () => {
  it.each(BLOCK_KINDS)(
    "%s: every run of the matrix gives the golden bytes",
    (kind) => {
      const root = exampleBook();
      const runs = assertDeterministic(process.execPath, [
        bin,
        "render",
        kind,
        "--book",
        root,
        "--as-of",
        AS_OF,
      ]);
      expect(runs).toHaveLength(24);
      expect(runs[0]?.stdout.toString()).toBe(golden(kind));
    },
    60_000,
  );
});

describe("criterion 9: outside text reaches a body only through mdInline", () => {
  const RLO = String.fromCodePoint(0x202e);
  const sleeve = `s|x${RLO}`;
  const account = `a${RLO}|b`;
  const sector = `t|x\ny${RLO}`;
  const hostileBook = () =>
    computeBook({
      instruments: [
        {
          id: "H1",
          name: "pipe | and\nnew line",
          type: "fund",
          currency: "EUR",
          sleeve,
          exposures: {
            sector: { [sector]: 1 },
            country: { [sector]: 1 },
            currency: { EUR: 1 },
          },
        },
        { id: "H2", name: "n", type: "fund", currency: "USD", sleeve },
      ],
      positions: [
        pos("H1", "1", account),
        pos("H2", "1", account, "1.00", "USD"),
      ],
      cash: [cashRow("10.00", "EUR", account), cashRow("5", "USD", account)],
      policy: policyOf([[sleeve, 1]]),
      prices: { [before(1)]: { closes: [close("H1", "90.00")], fx: [] } },
    });

  it.each(BLOCK_KINDS)(
    "%s: table pipes match, one line per row, no raw member; twice byte-equal",
    async (kind) => {
      const root = hostileBook();
      const a = await render(root, kind);
      expect(a.code).toBe(0);
      const body = bodyOf(a.stdout);
      assertSafeBody(body);
      expect((await render(root, kind)).stdout).toBe(a.stdout);
    },
    20_000,
  );

  it("the hostile values are shown escaped where the kind lists them", async () => {
    const root = hostileBook();
    const BS = String.fromCharCode(92);
    const coverage = (await render(root, "coverage")).stdout;
    expect(coverage).toContain(
      `| a${BS}u{202e}${BS}|b | H2 | 1 | 1.00 | USD | PRICE_NEVER |\n`,
    );
    expect(coverage).toContain(
      `| a${BS}u{202e}${BS}|b | USD | 5 | FX_NEVER |\n`,
    );
    const weights = (await render(root, "weights")).stdout;
    expect(weights).toContain(`| s${BS}|x${BS}u{202e} | 100.00% |`);
    const conc = (await render(root, "concentration")).stdout;
    expect(conc).toContain(`| t${BS}|x${BS}x0ay${BS}u{202e} | 90.00% |\n`);
  }, 20_000);
});
