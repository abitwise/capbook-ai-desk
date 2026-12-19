// CAP-050 (NFR-01): the three gated dry runs with `--run` under the 24-run TZ x
// locale x clock matrix (test/helpers/determinism.ts), each run on its own copy of
// one book, record byte-identical proposals and give the same data. The import gets
// --as-of, because its default is the local date. Synthetic data only.
import { cpSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { tempDir } from "../helpers/book.js";
import { assertDeterministic, MATRIX } from "../helpers/determinism.js";
import { AS_OF, cash, csv, importBook, pos } from "../helpers/import-book.js";
import { gapFree, listText } from "../helpers/instruments.js";
import { policyText } from "../helpers/policy.js";
import { manifestOf, start } from "../helpers/run-book.js";

const MAIN = fileURLToPath(new URL("../../dist/cli/main.js", import.meta.url));
const RUN = "0001-status";

// Takes the next unused book from the list file, then runs each command of the
// commands file on it through the built CLI and prints its data. The matrix runs
// the same argv 24 times on 24 books.
const WRAPPER = `
import { readFileSync, writeFileSync } from "node:fs";
const [list, commands, main] = process.argv.slice(2);
const [book, ...rest] = readFileSync(list, "utf8").split("\\n");
writeFileSync(list, rest.join("\\n"));
const { run } = await import(main);
for (const argv of JSON.parse(readFileSync(commands, "utf8"))) {
  const r = await run([...argv, "--dry-run", "--run", "${RUN}", "--book", book, "--json"], {
    now: new Date(), env: process.env, cwd: process.cwd(), host: "test-host", pid: process.pid });
  const { data, errors, warnings } = JSON.parse(r.stdout);
  console.log(r.code, JSON.stringify({ data, errors, warnings }));
}
`;

it("24 runs on 24 copies of one book record the same bytes", async () => {
  const dir = tempDir();
  const put = (name: string, text: string) => {
    writeFileSync(path.join(dir, name), text);
    return path.join(dir, name);
  };
  const root = importBook();
  expect((await start(root)).code).toBe(0);
  const books = MATRIX.map((_run, i) => path.join(dir, `book-${String(i)}`));
  for (const book of books) cpSync(root, book, { recursive: true });
  const list = put("books", books.join("\n"));
  const rows = csv(
    pos("A", { symbol: "EMKT" }, "3.5", "1234.50"),
    pos("A", { instrument: "ETF-WORLD" }),
    cash("A", "7.50"),
  );
  const commands = put(
    "commands",
    JSON.stringify([
      // Names that a locale-aware sort would order differently.
      [
        ...["instruments", "set"],
        put(
          "i.yaml",
          listText(["Z-1", "I-1", "A_1", "A-1"].map((id) => gapFree(id))),
        ),
      ],
      ["policy", "set", put("p.yaml", policyText())],
      [
        ...["positions", "import", put("a.csv", rows)],
        ...["--account", "A", "--as-of", AS_OF],
      ],
    ]),
  );

  const runs = assertDeterministic(process.execPath, [
    put("wrapper.mjs", WRAPPER),
    list,
    commands,
    MAIN,
  ]);
  expect(readFileSync(list, "utf8")).toBe("");
  expect(runs[0]?.stdout.toString("utf8").match(/^0 /gm)).toHaveLength(3);

  const [first = "", ...others] = books;
  const proposals = manifestOf(first, RUN).proposals as {
    kind: string;
    path: string;
  }[];
  expect(proposals.map((p) => p.kind)).toEqual([
    "instruments",
    "policy",
    "positions",
  ]);
  const files = [`runs/${RUN}/manifest.yaml`, ...proposals.map((p) => p.path)];
  for (const book of others) {
    for (const p of files) {
      const same = readFileSync(path.join(book, p)).equals(
        readFileSync(path.join(first, p)),
      );
      expect(same, p).toBe(true);
    }
  }
}, 120_000);
