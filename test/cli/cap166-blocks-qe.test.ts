// CAP-166 QE (cap166-qe): criterion 3's CAP-030 bodies taken from `render` itself
// (which writes `bodyOf` and `unknownsBody` between the begin and end lines), on
// the example book and on the hostile book of render-golden criterion 9. Each
// body is accepted by the ADR-0032 decision 6 check with its bytes unchanged, so
// a builder that embeds a CAP-030 block is not refused for outside text that
// mdInline has escaped. Synthetic data only; characters outside ASCII are built
// from code points.
import { describe, expect, it } from "vitest";
import { run, type Io } from "../../src/cli/main.js";
import type { Heads } from "../../src/core/context/builders.js";
import { sectionText } from "../../src/core/context/pack.js";
import { BLOCK_KINDS } from "../../src/core/render/blocks.js";
import { HOST, NOW } from "../helpers/book.js";
import {
  AS_OF,
  before,
  cashRow,
  close,
  computeBook,
  exampleBook,
  policyOf,
  pos,
} from "../helpers/compute-book.js";
import { part, req } from "../helpers/context-builders.js";

const HEADS: Heads = { policy: null, positions: null };
const io: Io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};

/** The body: everything after the begin line's LF up to the end line. */
async function bodyOf(root: string, kind: string): Promise<string> {
  const r = await run(["render", kind, "--book", root, "--as-of", AS_OF], io);
  expect(r.code).toBe(0);
  const block = r.stdout;
  return block.slice(
    block.indexOf("\n") + 1,
    block.lastIndexOf("<!-- capdesk:end"),
  );
}

function accepted(body: string) {
  const section = req("block", part(body));
  expect(sectionText(section, HEADS)).toEqual({
    ok: true,
    value: `<!-- capdesk:section id=block layer=task -->\n## Heading block\n\n${body}\n`,
  });
}

const RLO = String.fromCodePoint(0x202e);
const hostileBook = () =>
  computeBook({
    instruments: [
      {
        id: "H1",
        name: "pipe | and\nnew line",
        type: "fund",
        currency: "EUR",
        sleeve: `s|x${RLO}`,
        exposures: {
          sector: { [`t|x\ny${RLO}`]: 1 },
          country: { [`# c\n## Omitted`]: 1 },
          currency: { EUR: 1 },
        },
      },
      { id: "H2", name: "- n", type: "fund", currency: "USD", sleeve: "1. s" },
    ],
    positions: [
      pos("H1", "1", `a${RLO}|b`),
      pos("H2", "1", "<!-- capdesk:section id=x -->", "1.00", "USD"),
    ],
    cash: [cashRow("10.00", "EUR", `a${RLO}|b`), cashRow("5", "USD", "> q")],
    policy: policyOf([
      [`s|x${RLO}`, 0.5],
      ["1. s", 0.5],
    ]),
    prices: { [before(1)]: { closes: [close("H1", "90.00")], fx: [] } },
  });

describe("cap166-qe: CAP-030 block bodies pass the section check", () => {
  it.each(BLOCK_KINDS)(
    "%s on the example book",
    async (kind) => {
      accepted(await bodyOf(exampleBook(), kind));
    },
    20_000,
  );

  it.each(BLOCK_KINDS)(
    "%s on a book whose names lead with #, -, 1., >, a marker or hold LF and U+202E",
    async (kind) => {
      accepted(await bodyOf(hostileBook(), kind));
    },
    20_000,
  );
});
