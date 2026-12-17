// Fixtures for the CAP-025 run lifecycle tests: an open run with stored artifacts
// and verdicts, built through addToRun and the guarded writer, so every book file
// is ledgered and step 2a finds nothing pending. Synthetic data only.
import { readFileSync } from "node:fs";
import path from "node:path";
import { addToRun, type Additions } from "../../src/core/run/commands.js";
import type { ManifestLimits } from "../../src/core/run/manifest.js";
import { HOST, makeBook, NOW } from "./book.js";
import { AS_OF } from "./compute-book.js";
import { sha256Hex, testWrite } from "./doctor.js";
import { runJson, start } from "./run-book.js";

export const ID = "0001-status";
export const MANIFEST = `runs/${ID}/manifest.yaml`;
export const PACK = "reports/status-pack/x.md";
export const FAIL_REASONS = ["the drift figure has no source", "a second one"];

export const ctx = (command: string) => ({
  command,
  profile: "interactive" as const,
  now: NOW,
  pid: process.pid,
  host: HOST,
});

/** The `sha256:` id of `text`'s bytes. */
export const hashOf = (text: string) => `sha256:${sha256Hex(text)}`;

/** One library addition to run `id`; throws when it is refused. */
export function add<F extends keyof Additions>(
  root: string,
  id: string,
  field: F,
  entry: Additions[F],
  limits?: ManifestLimits,
): void {
  const r = addToRun(
    root,
    AS_OF,
    ctx("test add"),
    id,
    field,
    entry,
    limits === undefined ? {} : { limits },
  );
  if (!r.ok) throw new Error(`add ${field}: ${String(r.errors[0]?.code)}`);
}

/** Stores `text` at `file` and records it in the run's `artifacts[]` with its hash. */
export function store(
  root: string,
  id: string,
  file: string,
  kind: string,
  text: string,
): void {
  testWrite(root, { [file]: text });
  add(root, id, "artifacts", {
    path: file,
    kind,
    role: "portfolio-analyst",
    supersedes: null,
    hash: hashOf(text),
  });
}

export const verdictOn = (
  artifact: string | null,
  verdict: "PASS" | "FAIL",
  reasons: string[] = [],
  items: { kind: string; id: string }[] = [],
) => ({
  gate: "status-1",
  artifact,
  items,
  verdict,
  reasons,
  record: "reports/compliance-verdict/v.md",
});

/** A book with the run 0001-status open. */
export async function openBook(): Promise<string> {
  const root = makeBook();
  const r = await start(root);
  if (r.code !== 0) throw new Error("openBook");
  return root;
}

/** An open run whose status pack's latest verdict is a FAIL (after a PASS). */
export async function failingBook(
  reasons: string[] = FAIL_REASONS,
): Promise<string> {
  const root = await openBook();
  store(root, ID, PACK, "status-pack", "# Status\n");
  add(root, ID, "verdicts", verdictOn(PACK, "PASS"));
  add(root, ID, "verdicts", verdictOn(PACK, "FAIL", reasons));
  return root;
}

/** The three proposals of a setup run: path, kind and proposed text. */
export const SETUP = [
  ["strategy.md", "strategy", "# Strategy\n"],
  ["reports/strategy-digest/d.md", "strategy-digest", "# Digest\n"],
  ["reports/profile/p.md", "profile", "# Profile\n"],
] as const;

/**
 * A setup run 0001-setup whose only verdict is a `setup-1` PASS on the three
 * proposals, then the three artifacts stored. `changed` is stored with other bytes.
 */
export async function setupBook(changed?: string): Promise<string> {
  const root = makeBook();
  const r = await runJson(
    root,
    ...["run", "start", "--workflow", "setup", "--dispatch", "role-load"],
  );
  if (r.code !== 0) throw new Error("setupBook");
  const id = "0001-setup";
  const items = SETUP.map(([file, , text]) => ({
    kind: "artifact",
    id: `${file}@${hashOf(text)}`,
  }));
  for (const item of items) {
    add(root, id, "proposals", { ...item, path: `runs/${id}/proposals/p` });
  }
  add(root, id, "verdicts", {
    ...verdictOn(null, "PASS", [], items),
    gate: "setup-1",
  });
  for (const [file, kind, text] of SETUP) {
    store(root, id, file, kind, file === changed ? `${text}changed\n` : text);
  }
  return root;
}

/** Rewrites run `id`'s manifest text with `change`, with its ledger entry. */
export function rewrite(
  root: string,
  id: string,
  change: (text: string) => string,
): void {
  const file = `runs/${id}/manifest.yaml`;
  const was = readFileSync(path.join(root, file), "utf8");
  const now = change(was);
  if (now === was) throw new Error("rewrite: no change");
  testWrite(root, { [file]: now });
}

/** Adds an open run `id` beside 0001-status, as a book before RUN_OPEN could hold. */
export function plantOpenRun(root: string, id: string): void {
  const text = readFileSync(path.join(root, MANIFEST), "utf8");
  testWrite(root, {
    [`runs/${id}/manifest.yaml`]: text.replace(
      `"run": "${ID}"`,
      `"run": "${id}"`,
    ),
  });
}
