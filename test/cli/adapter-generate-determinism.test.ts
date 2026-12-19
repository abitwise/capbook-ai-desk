// CAP-041 criterion 11 (NFR-01): `adapter generate` under the 24-run TZ x locale x
// clock matrix (test/helpers/determinism.ts), each run on its own fresh book,
// gives byte-identical files, record and output.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { makeBook, tempDir } from "../helpers/book.js";
import { assertDeterministic, MATRIX } from "../helpers/determinism.js";

const BIN = fileURLToPath(new URL("../../dist/cli/index.js", import.meta.url));
const RECORD = ".capdesk/install.json";

// Takes the next unused book from the list file, then runs the built CLI on it,
// so the matrix runs the same argv 24 times on 24 books.
const WRAPPER = `
import { readFileSync, writeFileSync } from "node:fs";
const [list, bin] = process.argv.slice(2);
const [book, ...rest] = readFileSync(list, "utf8").split("\\n");
writeFileSync(list, rest.join("\\n"));
process.argv = [process.argv[0], bin, "adapter", "generate", "--harness", "claude-code", "--book", book];
await import(bin);
`;

it("criterion 11: 24 runs on 24 fresh books write the same bytes", () => {
  const dir = tempDir();
  const list = path.join(dir, "books");
  const wrapper = path.join(dir, "wrapper.mjs");
  const books = MATRIX.map(() => makeBook());
  writeFileSync(list, books.join("\n"));
  writeFileSync(wrapper, WRAPPER);

  // Text mode: the JSON envelope's as_of defaults to the local date (ADR-0007).
  assertDeterministic(process.execPath, [wrapper, list, BIN]);
  expect(readFileSync(list, "utf8")).toBe("");

  const [first = "", ...others] = books;
  const record = readFileSync(path.join(first, RECORD));
  const { files } = JSON.parse(record.toString("utf8")) as {
    files: { path: string }[];
  };
  expect(files.length).toBeGreaterThan(0);
  for (const book of others) {
    for (const p of [RECORD, ...files.map((f) => f.path)]) {
      const same = readFileSync(path.join(book, p)).equals(
        readFileSync(path.join(first, p)),
      );
      expect(same, p).toBe(true);
    }
  }
}, 120_000);
