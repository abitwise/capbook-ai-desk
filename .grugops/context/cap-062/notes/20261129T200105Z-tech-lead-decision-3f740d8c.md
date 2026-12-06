---
id: 20261129T200105Z-tech-lead-decision-3f740d8c
kind: decision
by: tech-lead
at: 2026-11-29T20:01:05.818Z
verified_by: 
confidence: high
refs:
  - CAP-062
  - NFR-15
  - NFR-14
  - NFR-10
  - NFR-01
supersedes: 
seal: sha256:eaf3eee17dc3cf2731398d0f4cbff2f969110f7f3303bb1f7fb6538904a6c36b
---

Tech Lead plan for CAP-062 (`positions diff`). Subtask cap-062-tl, Workflow 04 step 2. Scored against local main 46df4f9 (batches 1 to 8; CAP-015, CAP-067, CAP-072 and CAP-012 are on it). I read the code with `git show main:<path>`. The `versions.ts` and `read.ts` the ticket names live in `src/core/book/`, not `src/core/positions/`.

## Readiness facts checked
- Merge-order dependencies are Done: CAP-015, CAP-007 and CAP-012. The hard prerequisite CAP-067 is Done too. On main: `readHeads` and `readVersion` (versions.ts:90, :206), `diffVersions` (positions/diff.ts), `parseVersion` (positions/version.ts), `test/helpers/versions.ts` (v1, storeVersion, writeState), the `APPROVAL_NOT_APPLICABLE` stage, and `CHECK_ERRORS_MAX`.
- CAP-009 is in Backlog, so CAP-062 merges first. Its tests assert every non-**[scan]** part of criteria 6, 7 and 12. They assert none of the **[scan]** clauses, and nothing is skipped, marked pending or loosened (CAP-055 pattern).
- `REF_AMBIGUOUS` is not in src, docs or tests on main. CAP-046 is not in flight, so CAP-062 registers it.
- Data keys, from the CAP-015 plan (context cap-015, note 20261128T234714Z-tech-lead-decision-36c74e48):
  - `data.refs[<field>]` holds the argument as given;
  - `data.candidates[<field>]` holds REF_AMBIGUOUS's sorted full ids;
  - `data.missing[<field>]` comes from readVersion, unchanged;
  - the spec field is `positionals.counts`.

## Everything the change touches
- `src/cli/main.ts` stage 3, the arity block (main:322-335). Every command goes through it. Commands without `counts` keep today's behaviour byte for byte.
- `CommandSpec.positionals` in `src/cli/commands.ts` gains an optional field. It is used by init, version, help, CAP-010's three policy specs and CAP-008's doctor, and by about 20 test files that build probe specs. Because the field is optional, none of them changes.
- `src/core/book/versions.ts`: readVersion's candidate loop is shared with the new resolveRef.
  - Callers on main: `store.ts:57`. On branches: CAP-010's policy reader. Later: CAP-017, CAP-020 and CAP-046.
  - readVersion's signature and results stay byte-identical.
- The registry (`codes.ts`, `docs/commands.md`, `codes.test.ts`) and `DEFAULT_COMMANDS` (asserted in `test/cli/book.test.ts:153`).
- `src/index.ts` exports nothing and stays that way.

## Dev tasks
Red first in each task: write the failing test, then the minimal code, then refactor.

T1. Count set in usage stage 3.
- Files:
  - `src/cli/commands.ts`: `positionals: { min: number; max: number; counts?: readonly number[] }`, with a doc comment citing ADR-0007 gf-arch22.
  - `src/cli/main.ts`: after the existing min/max check, when the count is within min..max, `counts` is declared, and the count is not in it, push `ARGUMENT_MISSING` with the message `${name} takes ${counts.join(" or ")} arguments, got ${n}`. That text holds the registry name and numbers only; for [0, 2] it reads "positions diff takes 0 or 2 arguments, got 1".
  - `docs/commands.md` "Usage checks" item 2 is widened to match.
- Test: new `test/cli/positionals-counts.test.ts`, using a probe spec with `{min:0,max:2,counts:[0,2]}`, `opensBook: true`.
  - G probe, W argv `p x --json` in a book, T exit 2, exactly 1 `ARGUMENT_MISSING`, the message equals "p takes 0 or 2 arguments, got 1", and the message holds no `x`.
  - G a dir that is not a book, W the same argv, T the same single `ARGUMENT_MISSING`, not `NOT_A_BOOK`.
  - W `p x y z`, T `ARGUMENT_UNEXPECTED`.
  - W 0 or 2 args, T the handler runs.
  - G a spec without counts and `{min:1,max:2}`, T today's messages, unchanged.

T2. Caller references in `src/core/book/versions.ts` (no second reader).
- Move readVersion's loop into one private helper. The helper keeps:
  - one `candidates()` listing;
  - listing order;
  - the 200 cap and its count problem, with today's messages;
  - `readListedFile` only on names from that same listing;
  - `opts.sha256`.
- readVersion calls the helper, and its results stay byte-identical.
- New exports:
  - `checkRef(root, kind, arg, field)`, the reference check:
    - `REF_MALFORMED` unless `arg` matches `^(sha256:[0-9a-f]{64}|[0-9a-f]{16})$`;
    - otherwise `REF_NOT_FOUND` when no listed `<NNNN>-<id16>.yaml` name carries its id16;
    - it opens no file.
  - `resolveRef(root, kind, arg, field, opts)`, the read check, through the helper:
    - `FILE_MODIFIED` for each candidate that is not intact, capped;
    - then, only when every candidate is intact: `REF_NOT_FOUND` when a full id matches no intact candidate, or `REF_AMBIGUOUS` when an id16 matches 2 or more distinct full ids, with the ids sorted with `byCodeUnit`;
    - otherwise ok, with id, file and bytes;
    - it keeps the bytes of the first intact candidate per full id only, and of none once two distinct full ids are seen.
- Shape of the REF_* errors:
  - `field` is a or b; no `file` or `line`;
  - fixed ASCII message;
  - REF_MALFORMED hint "pass sha256:<64 hex> or its first 16 hex, in lower case";
  - REF_AMBIGUOUS hint "give the full id".
- Put the new hint constants beside resolveRef, not at main:53-56, where CAP-010 exports HINT_MISSING. That keeps the merge clean.
- Do not import core readVersion into `src/cli/commands.ts`, which has a local `readVersion()` for the package version.
- Test: new `test/core/book/resolve-ref.test.ts`:
  - G V1 stored, W checkRef with each of `HEAD`, V1's id16 upper-cased, V1's 64 hex without `sha256:`, `""`, `0001`, `none`, T `REF_MALFORMED`, `field` a, no file or line, and the message holds no argument.
  - W a stored policy version's id16 and an unmatched id16, T `REF_NOT_FOUND`.
  - W resolveRef with V1's full id and V1's id16, T the same id, file and bytes.
  - G two intact files with one id16 and different bytes under an injected `sha256`, T `REF_AMBIGUOUS` with both full ids sorted.
  - G a byte-identical copy under a second `<NNNN>`, T ok (one version).
  - G one changed byte in V1, T only `FILE_MODIFIED` naming V1's path, and no REF_*.
  - G a full id whose id16 candidate is intact under a different full id (injected hash), T `REF_NOT_FOUND`.
  - G 201 broken candidates with one id16, T 200 problems plus the gf-arch41 count problem (`file: positions`).
- Existing tests stay unedited and green: `versions.test.ts`, `versions-bounds.test.ts`, `cap067-*.test.ts`, `cap015-qe*.test.ts`, `store*.test.ts`.

T3. Registry.
- `src/core/codes.ts` adds `REF_AMBIGUOUS: usage` with the comment `// ADR-0026 gf-arch22 item 3 (CAP-062).`
- `docs/commands.md`:
  - the `REF_AMBIGUOUS` row (error, 2, `positions diff`; `render changes --since` later);
  - the Commands column of `REF_MALFORMED`, `REF_NOT_FOUND` and `POSITIONS_HEAD_NONE` widens with `positions diff`;
  - prettier on the file.
- Declared edit to `test/core/codes.test.ts`:
  - a new group `CAP062 = ["REF_AMBIGUOUS"]`;
  - the count goes from 49 to 50 on this branch (the sum at merge, below);
  - one case: G the registry, T `REF_AMBIGUOUS` is `{kind:"error",exit:2}` and documented exactly once.

T4. Core command, new `src/core/positions/commands.ts`.
- It exports `diffPositions(root, asOf, positionals, opts?: {sha256})`, which returns a CliResult. Following the CAP-010 `policy/commands.ts` precedent, `opts` is for tests only and the CLI never passes it.
- No-argument form:
  1. readHeads. On failure, its errors.
  2. `positions: null` gives `POSITIONS_HEAD_NONE`, hint naming `positions import`.
  3. readVersion of the head (`field` positions).
  4. parseVersion. On failure, one `FILE_MODIFIED` (R1).
  5. When `parent` is not null: readVersion of the parent (`field` parent), then parseVersion.
  6. `diffVersions(parent|null, head)`.
- Two-argument form:
  1. checkRef a, then b. Any fault ends the command, with `data.refs`.
  2. resolveRef a, then b. Drop a `FILE_MODIFIED` whose `file` was already reported (a file is reported once, at its first reference). Any fault ends the command, with `data.refs`, plus `data.candidates` for REF_AMBIGUOUS.
  3. Parse a, then b. When both resolved to the same file, parse once.
  4. `diffVersions(a, b)`. a is the base (`data.from`), b is `data.to`.
- Memory rule (NFR-15):
  - parse one version completely and keep only the returned `PositionVersion`; then parse the next;
  - never hold a decoded text or parse result across the next parse;
  - no lock and no write.
- Test: new `test/core/positions/diff-command.test.ts`:
  - G two intact files with one id16 and different bytes (injected sha256), W `diffPositions(root, asOf, [id16, V2id16], {sha256})`, T exactly 1 `REF_AMBIGUOUS`, `field` a, `data.candidates.a` holds both full ids sorted, the hint says give the full id. This is criterion 6, first case.
  - G V1 with one changed byte, W `[V1 id16, V1 full id]`, T exactly 1 `FILE_MODIFIED` (deduped), no REF_* (gf-arch25).
  - G an intact V1 that fails schema 1, W the no-argument form with V2 as head, T 1 `FILE_MODIFIED` naming V1's path, and no diff in `data`.
  - G both refs fail, T 2 errors, a first.

T5. CLI spec in `src/cli/commands.ts`.
- `positionsDiffCommand`:
  - name `positions diff`, a summary;
  - `takesAsOf: false`, `opensBook: true`, `mutates: false`, no `gated`;
  - `options: {}`;
  - `positionals: {min:0,max:2,counts:[0,2]}`;
  - `run` calls diffPositions;
  - no refusalText (dropped, below).
- `text` renderer: one line per change, in data order (positions, cash, accounts; added, removed, changed); every value goes through escapeValue. Fixed starts:
  - `positions added: account: <a>, instrument: <i>, quantity: <q>, cost_basis: <c>, currency: <cur>`, and `positions removed: ...` the same;
  - `positions changed: account: <a>, instrument: <i>, quantity: <from> -> <to>, ...`, where a field that did not change shows its value once;
  - `cash added|removed|changed: account: <a>, currency: <c>, amount: ...`;
  - `accounts added|removed|changed: account: <a>, as_of: ...`;
  - an empty diff is exactly `no changes\n`. No header line (criterion 10: "no other line").
- Register the spec in `DEFAULT_COMMANDS`.
- Declared edit to `test/cli/book.test.ts:153`: the registry list gains `["positions diff", true, false]`, in whatever form main has at rebase. CAP-010 changes that assertion to map predicate `mutates`.

T6. CLI acceptance and golden tests.
- New helper `test/helpers/positions-book.ts`:
  - `makeBook()` (init), then V1 and V2 stored through `applyChanges` as one change set each (version file plus `state.yaml`), so they are ledgered and still clean when CAP-009 lands;
  - V1 = `v1()` from `test/helpers/versions.ts` (A and B, parent null);
  - V2 = `buildScoped` scoped to A: adds one position, removes one, changes one quantity, changes one cash amount, and moves A's `as_of` later.
- New `test/cli/positions-diff.test.ts`: criteria 1 to 12, in-process `run()` with `NOW`, and the NFR-10 `snapshot()` (file hashes, HEAD, commit count) equal before and after in every case. G/W/T are the ticket's own, each asserted as written:
  - c1: `<V1 full> <V2 full> --json` on a changed V1 gives exit 2, exactly 1 `FILE_MODIFIED` with `file` V1's path, no REF_*, and no diff keys in `data`.
  - c2: byte-identical stdout on two runs; across environments through `assertDeterministic` (`test/helpers/determinism.ts`, built dist), JSON and text.
  - c3: `x` gives `ARGUMENT_MISSING` with the fixed message, no `x`; the same in a dir that is not a book; `x y z` gives `ARGUMENT_UNEXPECTED`.
  - c4: after init, no args gives `POSITIONS_HEAD_NONE` with a hint naming `positions import`; two id16s give 2 `REF_NOT_FOUND`, a then b, and no `POSITIONS_HEAD_NONE`.
  - c5: the six malformed `<a>` values give `REF_MALFORMED`, `field` a, `data.refs.a` = the argument, which is not in the message. A policy id16 and an unmatched id16 give `REF_NOT_FOUND`. Both failing give 2 errors, a first. V1 full against V1 id16 gives exit 0 with identical stdout.
  - c6 second case: a byte-identical copy gives exit 0. The REF_AMBIGUOUS registry and docs half is in T3. [scan] not asserted.
  - c7, the bullets except [scan]:
    - a changed V1 gives `FILE_MODIFIED`;
    - V1 deleted gives `FILE_MISSING`, `field` parent, `data.missing.parent`;
    - V2 deleted gives `field` positions;
    - `positions: "abc"` gives `FILE_MODIFIED` with `file` `.capdesk/state.yaml` and `field` positions;
    - `state.yaml` deleted gives `FILE_MISSING` with that `file`;
    - `<V1 id16> <V1 full>` on a changed V1 gives exactly 1 `FILE_MODIFIED`.
  - c8: the full `data` assertions, and the swap for `<V2> <V1>`.
  - c9: V2 full against V2 id16 gives 9 empty lists, empty errors and warnings; the text is exactly `no changes\n`.
  - c10: a V1-only book gives `from` null, everything in added, the same key set as c8; the text has one line per added entry and no other line.
  - c11: an account id built with `String.fromCodePoint(0x202e)` gives no raw U+202E in text stdout, every line starts with a fixed label, no line starts with `capdesk:`; with `--json` the parsed id equals the original, and no `message` or `hint` holds book text.
  - c12:
    - `--as-of` gives `FLAG_NOT_APPLICABLE`;
    - `--approval x` in a book and in a dir that is not a book gives exactly 1 `APPROVAL_NOT_APPLICABLE`;
    - no flags in a dir that is not a book gives `NOT_A_BOOK`;
    - `--profile readonly` gives the same `data`;
    - the `state.yaml` hand edit to V1's id gives exit 0 with `from` null. Its [scan] half is not asserted.
- New `test/cli/positions-diff-golden.test.ts`: text and JSON goldens for c8, c9 and c10, inline, following the CAP-010 policy-golden precedent.

T7. NFR-15 measurement, new `test/cli/positions-diff-heap.test.ts`, following the CAP-010 `policy-heap.test.ts` pattern.
- Child `node --max-old-space-size=1536` running dist `run()`. Build first; the `npm test` flow already does this through `test/helpers/build-dist.ts`.
- Fixtures:
  - V1 and V2 are each the largest version at or below `VERSION_FILE_MAX_BYTES` (imported, never a literal) in the NFR-15 gf-arch44 shape: cash rows only, one-character account ids (each with its accounts entry), three-letter currencies, `amount: "1"`, every row distinct. Built with `serializeVersion`;
  - assert `bound - perRow < size <= bound`, which gives at least 16000000 at today's bound;
  - disjoint (account, currency) keys, for example V1 on accounts a to m and V2 on n to z, so every row is in added or removed: the largest `data` and output;
  - V2's parent is V1, and V2 is the head;
  - `state.yaml` and `config.yaml` padded to 65536 bytes;
  - files placed by hand.
- Cases:
  - H1: `positions diff --json`, the no-argument form, which parses the head and then the parent;
  - H2: `positions diff <V1 full> <V2 id16>` in text mode.
- Pass: the child exits 0 and `run` returns 0. maxRSS and wall time are recorded (console and annotate) and never asserted. Timeout 600000. Never skipped.

T8. `docs/commands.md` section `### positions diff [<a> <b>]`:
- the forms and the reference forms;
- the check order (usage, `NOT_A_BOOK`, config, then the head or reference checks);
- the `data` shape;
- `data.refs`, `data.candidates` and `data.missing` on a refusal;
- the text lines and the empty line;
- no `--as-of`, `--profile readonly` allowed, not gated, no lock.

## Scores (complexity rubric)
- F1 files = 2. 15 files:
  - src and docs (6): `src/cli/main.ts`, `src/cli/commands.ts`, `src/core/book/versions.ts`, `src/core/codes.ts`, `src/core/positions/commands.ts` (new), `docs/commands.md`;
  - tests (9): `test/cli/positionals-counts.test.ts`, `test/core/book/resolve-ref.test.ts`, `test/core/positions/diff-command.test.ts`, `test/cli/positions-diff.test.ts`, `test/cli/positions-diff-golden.test.ts`, `test/cli/positions-diff-heap.test.ts`, `test/helpers/positions-book.ts` (all new), plus `test/core/codes.test.ts` and `test/cli/book.test.ts` (declared edits).
- F2 spec = 0. Exact files, changes and test cases are named. ADR-0006/0007/0026 gf-arch22 and gf-arch25 and the CAP-015 plan fix the approach and the data keys. gf-arch44 set T7's shape and kept the bound. Only the owner's P3 could change T7's bound or the merge order (below), not the approach.
- F3 risk = 2. Security tags:
  - argv references at a trust boundary;
  - book text in stdout (NFR-14 escaping);
  - CONFIDENTIAL financial data (positions, cash) printed for agents to quote (CAP-015 Security C5);
  - a new public CLI command and a new spec field.
- F4 novelty = 1. A new mix of known patterns: CAP-010's spec plus core-commands split (branch dddab88), `init`'s spec, readVersion's loop, and CAP-010/CAP-074's child-heap test. The count set is new but small.
- F5 tests = 2. Core unit, CLI, golden, the cross-environment determinism matrix on built dist, and a child-process heap test; new fixture helper.
- F6 blast = 2. A shared contract across modules:
  - usage stage 3 runs for every command;
  - `CommandSpec` is built by 6 specs on main and branches and by about 20 test files;
  - readVersion's internals are shared with `store.ts` and CAP-010's policy reader;
  - the registry.
- Sum 9. Rules that fired: 6 (8-12 gives senior) and 7 (F3 = 2 gives at least mid). **Level: senior. Adapter: grugops-software-engineer-senior.** Not XL, and one PR.

## Dropped options (nobody asked)
- A one-argument form (ADR-0007 rejected it).
- A text-mode refusalText for `data.refs`, `data.candidates` and `data.missing`. JSON carries them, and an id16 collision needs crafted files. So C3 in `stderr-lines.test.ts` needs no row.
- A header line in the text output.
- Computed deltas, decimal normalisation, and diffs of policy or import versions.
- A cap on intact copies.
- A lighter or streaming parser.
- Asserting the [scan] clauses.
- Changing the existing `ARGUMENT_UNEXPECTED` message, which echoes `positionals[max]`, value-escaped, since CAP-006.

## Floor (never cut)
- The form regex runs before any I/O. An argv reference never becomes a path; it only filters listed names.
- Every book value goes through the value escape in text output, and none appears in a message or hint (NFR-14).
- No figure from a file that is not intact or does not parse.
- The book is unchanged in every case (NFR-10).
- The 200 cap per read.
- Deterministic bytes (NFR-01).
- The NFR-15 test is never skipped.

## Two parsed versions and NFR-15
- Yes, diff holds two parsed versions at once. `diffVersions(base, other)` takes both `PositionVersion`s, and its result points at rows of both, so that is inherent.
- It never holds two parse peaks, and the order allows parse, reduce, drop, then parse the next:
  - parseVersion drops the decoded text and YAML Document when it returns;
  - the no-argument form must parse the head before it knows the parent anyway;
  - the two-argument form holds both byte buffers (external memory, not V8 heap) and then parses a, then b.
- My measurement, light (main's code bundled, Node 26.12.1, `--expose-gc`, short rows, disjoint):
  - a parsed version keeps about 0.75 to 1.0 MiB of heap per MB of file (2 MB: 2 MiB; 4 MB: 3 MiB);
  - both versions, the diff and the canonical JSON keep about 3.75 times one file (4 MB: 15 MiB; JSON 6.3 MB).
  - At 16 MiB that projects to about 60 MiB on top of one parse peak, or a little more for cash rows (more rows per byte).
- gf-arch44 measured the same hold directly (ADR-0006 gf-arch44 sub-bullet, written while I planned): "Holding one parsed 16 MiB cash version while parsing a second, as the store path does, also completes (maxRSS 1549 MiB)." One cash-only parse of 16777149 bytes completes under 1280 MiB and aborts under 1152 MiB.
  - So the two-version hold is not what breaks NFR-15; one parse peak is.
  - The headroom left for diff's output building (the diff, canonical JSON or text lines of about 300000 rows) is about 250 MiB, after the parse transients are freed.
  - Whether H1 and H2 pass at full size is `UNKNOWN - verify` until T7 runs.

## gf-arch44 dependency (Architect)
gf-arch44 has landed in the ADR and in NFR-15: ADR-0006 gf-arch44 sub-bullet, and NFR-15 lines "Why 1536 MiB", "Verified by" and "Known gap". Its note was not yet readable in context `gf-arch44` when I wrote this.

What it rules for CAP-062:
- No lower read bound: "The bounds and NFR-15 stay as written until the owner rules P3."
- The measurement shape for positions is cash rows only, not the gf-arch39 short rows. T7 above uses it.
- The "Known gap" (a hand-placed file in any YAML style, for example flow style, aborts `parseBook` above about 3 MiB) is the owner's proposal P3. It is out of CAP-062's scope:
  - T7 uses canonical files built by the core serializer;
  - CAP-062 adds no test for a hand-placed flow-style file;
  - the gap is listed for Security/NFR (item 5).

If the owner rules P3 as a lower read bound (all kinds, or a positions constant):
- T7 builds from the imported constant, so only the import changes if a new constant is named, and the fixture range follows the amended NFR-15;
- the bound change lands in its own ticket, which the Orchestrator makes a merge-order dependency of CAP-062. That is a dependency edit; no criterion changes.

If T7 aborts at today's bound in the cash shape:
- the engineer does not skip or loosen the test, and reports the finding as CAP-010 did;
- the Orchestrator holds the merge for the owner's P3, or, by an explicit decision, uses CAP-010's record-only precedent.

If a ruling ever said a command may hold only one parsed version, `diffVersions`' signature could not meet it: F2 = 2, back to In Design. gf-arch44 did not rule that.

## In-flight branches, merge-tree and merge order
- Each of CAP-075 (0da8e12), CAP-010 (dddab88) and CAP-008 (2af47cd) merges cleanly into main (`git merge-tree --write-tree`, exit 0). All three are based on a5ee32c, 8 behind main.
- CAP-010 against CAP-008: conflicts in exactly 6 files: `docs/commands.md`, `src/cli/commands.ts`, `src/cli/main.ts`, `src/core/codes.ts`, `test/cli/book.test.ts`, `test/core/codes.test.ts`. These are the 6 files CAP-062 shares, so expect the same append-point conflicts.
- CAP-075 against either: clean. CAP-074 has no branch yet (`store.ts`, `codes.ts`).
- Predicted conflicts for CAP-062:
  - `codes.ts`: the tail of the list;
  - `codes.test.ts`: the group list and the count;
  - `DEFAULT_COMMANDS` and the import block in `commands.ts`;
  - the registry list in `book.test.ts`;
  - `docs/commands.md`: CAP-010 re-pads the Global flags and Codes tables. Take main, re-add CAP-062's rows, run prettier.
- Expected clean:
  - the `main.ts` stage 3 hunk, which is apart from the bookGate and run-args hunks;
  - the `CommandSpec.positionals` line, which is one unchanged line from CAP-010's `mutates` hunk and two from CAP-008's `diagnoses`;
  - `versions.ts`, as long as the new hints stay away from line 56.
- **Merge order:** CAP-075, CAP-074, CAP-010, CAP-008, then CAP-062. The first four follow the CAP-074 plan (note 90247024).
- CAP-062 is not pulled yet, with In Development at 3/3. If possible, pull it after CAP-010 and CAP-008 merge, so the branch starts with them. Otherwise branch from 46df4f9 and rebase before QE.
- Code count:
  - main 46df4f9 = 49.
  - CAP-075 adds 0.
  - CAP-074 adds 1 (`VERSION_TOO_LARGE`), giving 50.
  - CAP-010 adds 7 and drops its duplicate `VERSION_TOO_LARGE`, so +6, giving 56.
  - CAP-008 adds 5, giving 61.
  - CAP-062 adds 1 (`REF_AMBIGUOUS`), giving **62**.
  - On its own branch from 46df4f9: 50.
  - General: 49 + 1 + [VERSION_TOO_LARGE on main: 1] + [CAP-010: 6] + [CAP-008: 5]. If CAP-046 registers `REF_AMBIGUOUS` first, CAP-062 adds 0.

## CAP-064 match list and caller watch (re-run on main 46df4f9)
- Trigger (a) grep: the 4 known hits (init.ts:176 and :189, store.ts:45 and :52). CAP-062 adds no writer call.
- (b) `opensBook: false`: 3 hits, all with `mutates` false except init. The diff spec has `opensBook: true` and `mutates: false`.
- (c): no unattended run. R-067-5 needs no re-rating.
- (d): `src/index.ts` is unchanged.
- Path trigger: no write.
- Verdict: **no match**, so CAP-062 does not wait for CAP-064.
- Reader watch, `readListedFile(`: 2 hits on main (read.ts:161, versions.ts:241). With T2's shared helper it stays 2: one definition and one call in the helper, whose names come from the same call's `candidates()` listing. If the engineer adds a third call, it is a new caller, and Security/NFR reviews it.
- Ledger-append watch, `appendEntry(`: 2 hits on main (ledger.ts:152, writer.ts:260). CAP-062 adds none.
- The engineer re-runs all of these on the branch and records the counts in the dev note.

## Full gate (Workflow 05, from the repository root)
- `npm ci`
- `npm run typecheck`
- `npx eslint . --ignore-pattern '.claude/'`
- `npx prettier --check <changed files>`
- `npm test` (coverage threshold)
- `npm run build`
- `node scripts/check-licences.mjs` (no dependency change)
- `npx vitest run --reporter=json --outputFile=<f>`, then `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count <N>`. N must stay 0.
- The CAP-064 greps above.
- Single files while iterating: `npx vitest run test/cli/positions-diff.test.ts` and the others.

## Security/NFR review list (triggered: F3 = 2)
1. NFR-14 output:
   - the c11 U+202E case;
   - every text line starts with a fixed label;
   - a `message` or `hint` holds no argv or book text; references go to `data.refs`.
2. The argv reference is checked by the form regex before any listing and never joined into a path. `readListedFile` only takes names from the same call's listing (R-067-3 row: record the hit count).
3. The cap: 200 plus 1 per read through the shared helper. The two-argument form can return up to 2 × 201 problems, one capped read per reference, deduped by `file`. Confirm that "per read" (gf-arch41) is acceptable here.
4. R-067-5: intact copies are not capped. resolveRef keeps the bytes of at most one candidate per reference. There is no unattended run.
5. NFR-15: the T7 evidence (maxRSS, wall time) in the gf-arch44 cash shape, and the parse-peak order of T4. The NFR-15 "Known gap": a hand-placed non-canonical version can abort `positions diff` with a V8 out-of-memory crash and no JSON result. Nothing is written. It waits for the owner's P3; CAP-062 does not close it.
6. NFR-10: read-only, no lock, `snapshot()` equal in every case; `--profile readonly` allowed.
7. NFR-01: the determinism matrix (c2).
8. CAP-015 Security C5 (advisory): diff stdout is CONFIDENTIAL financial data that agents quote to the model provider. The free-text origin fields `source` and `format` are not in the diff `data`, which holds only ids, parents, `as_of`s and rows.
9. The CAP-064 greps: no match. The appendEntry and readListedFile counts as recorded.

## Declared edits to existing tests
- Only `test/core/codes.test.ts` (the CAP062 group, the count, one case) and `test/cli/book.test.ts` (the registry list).
- Any other existing test that fails is a regression to fix in code, not a test to edit. The versions, store and cap067 tests are listed under T2.

## Tech Lead plan (for the Orchestrator to paste into the ticket)
- Level senior, adapter grugops-software-engineer-senior. Sum 9: F1 2, F2 0, F3 2, F4 1, F5 2, F6 2. Rules 6 and 7. Note: this decision note (context cap-062).
- Scope:
  - T1: count set `positionals.counts` in usage stage 3 (`src/cli/commands.ts`, `src/cli/main.ts`).
  - T2: `checkRef` and `resolveRef` in `src/core/book/versions.ts`, on readVersion's shared loop. readVersion stays byte-identical.
  - T3: `REF_AMBIGUOUS`.
  - T4: core `src/core/positions/commands.ts` `diffPositions`.
  - T5: CLI spec and text lines.
  - T6: CLI acceptance and golden tests (ledgered V1/V2 helper).
  - T7: NFR-15 child test (1536 MiB, gf-arch44 cash shape, two 16 MiB versions, H1 `--json` with no arguments, H2 two arguments in text mode, exit 0 asserted, maxRSS recorded).
  - T8: the docs section.
  - The [scan] clauses are not asserted; CAP-009 carries them.
- Declared test edits: `test/core/codes.test.ts` (group and count) and `test/cli/book.test.ts` (registry list) only.
- Dropped: a one-argument form, a text refusalText, a header line, deltas, normalisation, diffs of other kinds, a copy cap, a lighter parser.
- Floor: the form check before I/O and never a path; value escape on every book value (NFR-14); no figure from a file that is not intact; book unchanged (NFR-10); the 200 cap per read; deterministic bytes; the NFR-15 test never skipped.
- Merge order: CAP-075, CAP-074, CAP-010, CAP-008, then CAP-062. Code count 49, 50, 56, 61, then 62; 50 on its own branch from 46df4f9.
- CAP-064: no match. `readListedFile(` and `appendEntry(` stay at 2 hits each.
- gf-arch44: no lower bound, cash-rows shape, two-version hold measured as completing. The owner's P3 (hand-placed files) is open, and a P3 bound ticket would become a merge-order dependency.
