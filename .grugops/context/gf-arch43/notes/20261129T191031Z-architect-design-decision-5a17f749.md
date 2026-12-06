---
id: 20261129T191031Z-architect-design-decision-5a17f749
kind: decision
by: architect-design
at: 2026-11-29T19:10:31.720Z
verified_by: 
confidence: high
refs:
  - ADR-0006
  - ADR-0001
  - ADR-0026
supersedes: 
seal: sha256:3c688a16a5931950ad5db8c79d580786c606f1f2776ab4bf4a6aa99df45d7b1b
---

Architect gf-arch43: P1 (version write cap) and P2 (aliases refused in every book YAML file) written into the ADRs after the owner approved both (owner decisions, fifteenth set, items 2 and 3; note 20261129T190127Z-orchestrator-decision-2552680b).

Sources: the gf-arch39 note 9e2b9f33 and the Orchestrator's c4c4f2ad; the gf-arch41 note 8472890e; the gf-arch42 note bdf9b805; CAP-010.md (read only); ADR-0001, ADR-0006, ADR-0026; NFR-15. I read code with `git show` and `git grep` only.

**Main moved during this subtask.** Local main went from 58227f0 to a5ee32c at 19:02:39Z (batch 7: CAP-070, CAP-012, CAP-072 and CAP-067 merged). Of the branches named in the task, only CAP-063 (bb0d9cc) still waits. The CAP-010 branch sits at a5ee32c with no commits yet (cap-010-dev). I surveyed 58227f0, a5ee32c, 105f7f0, 2074771, 2d61837, bb0d9cc and 82c1d2b.

Edits: ADR-0001, ADR-0006, ADR-0026 and memory-bank/plans/nfr/NFR-15.md. `node tools/grugops/state-check.js .` reports no findings. I edited no ticket, board, queue or code, and committed nothing.

## P1, the version write cap: ADR lines, each marked "(gf-arch39, owner-approved 2026-11-29)"
- **ADR-0006:**
  - a Status paragraph (gf-arch43);
  - the sub-bullet "The write side is open" is replaced by **"The write cap"**, with six points: Who, The check, When, The refusal, Why, Who is affected;
  - the gf-arch41 NFR-15 line gains one sentence: the cap now bounds the self-parse;
  - one Consequences entry and one Rollback entry.
- **ADR-0026:**
  - a Status paragraph;
  - a new table row `VERSION_TOO_LARGE` (new): every command that writes a stored version (`positions import` and `positions add` through `storeScopedVersion`, and `policy set`), on the apply and the dry run, never `policy validate`;
  - a new section "(gf-arch39) `VERSION_TOO_LARGE`, the version write cap", covering registry, shape, order, dry run, exit, why a new code, and a case table;
  - one Consequences entry and one Rollback entry.
- **The rule:**
  - The writer takes the length of the built bytes, compares it with `VERSION_FILE_MAX_BYTES` (16777216, imported from src/core/book/read.ts, never a second literal) and refuses above it. Exactly 16777216 bytes is accepted.
  - The check runs on the built bytes, before the self-parse and before any write, so a writer never parses more than the read bound (NFR-15).
  - For `policy set` it comes after S4 and before the self-read, the built-id16 lookup and NO_CHANGE. It and NO_CHANGE never both apply, because a version equal to the head was read under the same bound.
  - Refusal: exit 2, exactly one error, nothing written (NFR-10). The dry run refuses the same way, with no bytes, no id and no proposal.
- **The code's fields:**
  - `message: the new version would be larger than 16777216 bytes`, fixed ASCII built from the constant;
  - `hint: a version holds every account's rows, or the whole policy; the limit is 16777216 bytes (16 MiB)`;
  - no `file`, `line` or `field`, no `data` key, and no `data.errors_total`;
  - error, exit 2. The first ticket that emits it registers it (the positions writer-cap ticket or CAP-010).
  - Hint wording: gf-arch39 proposed `a version holds every account's rows; ...`, but one hint per code has to fit `policy set` too, so the text gains ", or the whole policy". The owner's decision named the code and the message, and both are unchanged.
- **NFR-15:** the "Version writers and P1" line now records that P1 was approved, and that the target holds as written for CAP-017, CAP-020 and CAP-010 `policy set`. The "if the owner rejects P1" clause is gone.

## P2, aliases in every book YAML file: ADR lines, each marked "(gf-arch42, owner-approved 2026-11-29)"
- **ADR-0001:**
  - a Status paragraph;
  - the "YAML" row gains "No aliases, in every book file";
  - the aliases row is renamed "YAML aliases (gf-arch42)" and now covers config.yaml, state.yaml, instruments.yaml, stored position and policy versions, and the three input files. Later book-YAML readers inherit the rule. There is no mode that resolves aliases, so the gf-arch42 seam is not built. It lists the codes per caller and says the old "too many YAML aliases" reason is unreachable;
  - one Rollback sentence.
- **ADR-0006:**
  - a Status paragraph;
  - item 4's `state.yaml` bullet: one `FILE_MODIFIED`, `file: .capdesk/state.yaml`, message `the heads file is not valid YAML`, no field and no line;
  - the gf-arch25 bullet: an alias in a version of any kind is one `FILE_MODIFIED`. The position message stays `the stored version is not a valid position version`;
  - the instruments.yaml paragraph: one `FILE_MODIFIED`, `file: instruments.yaml`;
  - one Consequences entry and one Rollback entry.
- **ADR-0026:**
  - a Status paragraph;
  - the `FILE_MODIFIED` table row: an alias in state.yaml, a stored version or instruments.yaml;
  - the gf-arch10 config line: `CONFIG_INVALID` with `file` and the alias's `line`, no `field`;
  - the policy check codes table: the `YAML_MALFORMED` row says the alias limit is no longer reachable, and the instruments.yaml `FILE_MODIFIED` row names an alias;
  - R1: an alias in a stored version of any kind;
  - one Consequences entry.
- **Codes per caller at a5ee32c** (no new code):
  - config.yaml: `CONFIG_INVALID`, `file: .capdesk/config.yaml`, `line` L, message `the config file is not valid YAML: YAML aliases (*name) are not allowed`;
  - state.yaml: `FILE_MODIFIED` as above;
  - a stored position version: `FILE_MODIFIED` naming its path;
  - a stored policy version: `FILE_MODIFIED` (CAP-010 criterion 25);
  - instruments.yaml: `FILE_MODIFIED`, `file: instruments.yaml` (first reader: CAP-010);
  - input files: `YAML_MALFORMED`.
- No other ADR mentions YAML aliases (checked with grep). ADR-0018 and ADR-0020 need no edit.

## One correction, marked "(gf-arch43, correction)" in ADR-0001
- gf-arch42 said the alias check "runs in the same pass as the tag and merge-key checks" and that "the CAP-072 order holds". On a5ee32c, `parseBook` runs pass 1 (tags and `<<`), then pass 2 (unpaired surrogates), then `toJS`.
- If the alias check went into pass 1, `"a": &x "\uD800"\n"b": *x\n` would be refused at the alias on line 2. That breaks two merged CAP-072 tests: test/core/model/yaml-surrogate.test.ts:64 ("refuses an anchored surrogate at the anchor, before the alias") and test/core/model/yaml-surrogate-qe.test.ts:36 ("names the anchor line, not the alias line").
- Ruling: the alias check runs after the surrogate pass and before `toJS`. The order is a tag or merge key, then a surrogate, then the first alias in document order. Nothing is expanded, and every existing test keeps its expectation.
- This is not a rule change. It fixes the placement only, and no input changes outcome other than as P2 decides.

## Test survey (git grep: alias and anchor syntax and words in test/ and src/, YAML fixtures, the old reason)
- No test on any surveyed ref parses an alias in config.yaml, state.yaml, instruments.yaml or a stored version.
- No test expects an alias to parse ok.
- The only YAML fixture, test/fixtures/positions/version-escape.yaml, holds no alias.
- No test asserts `the file uses too many YAML aliases`.
- Alias-syntax tests that exist (on a5ee32c; the CAP-072 two came from 2074771):
  - test/core/model/yaml.test.ts:73, the merge-key case `b: &a {k: 1}\nc:\n  <<: *a\n` (line 3, toMatchObject): unchanged, because pass 1 wins at line 3.
  - test/core/model/yaml.test.ts:79, "refuses an alias bomb instead of expanding it" (toMatchObject ok:false): stays green. The P2 ticket tightens it to the exact alias reason at line 2. Tightening only; it is never loosened.
  - yaml-surrogate.test.ts:64 and yaml-surrogate-qe.test.ts:36: unchanged under the order above. Do not edit them.
- P1, tests that change:
  - test/core/codes.test.ts:122 `expect(keys).toHaveLength(49)` and the group lists: +1 for VERSION_TOO_LARGE;
  - docs/commands.md: +1 row and its hint.
- P1, tests that do not change: no store test builds a version above 16 MiB. store.test.ts, store-guard.test.ts, cap015-qe.test.ts, cap015-qe2.test.ts, ledger-surrogate-qe.test.ts, writer-roundtrip-qe.test.ts and writer-approval-unchanged*.test.ts stay green, because the lone-surrogate TypeError guard still runs on small versions. The CAP-067 criterion 4 test (test/core/positions/version-size.test.ts, 6291456 bytes per input) is unaffected.
- CAP-063 bb0d9cc touches only eslint.config.js, test/build/* and test/lint/*: no overlap.

## Wording for BA/PM: the P1 ticket (positions half), new, size XS to S
Scope:
- src/core/positions/store.ts: the comparison after `serializeVersion`, before the self-parse;
- src/core/codes.ts, docs/commands.md, test/core/codes.test.ts;
- one new test file.

ADR-0006 "The write cap" and ADR-0026 gf-arch39. NFR-10, NFR-15.

Criteria:
1. **(Refused at the real bound)**
   - **Given:**
     - (a) a book made by `init` with `positions: null`;
     - (b) the same book after one version for account A was stored with `storeScopedVersion`;
     - in each, a `ScopedChange` for account B whose built version is between 16777217 and 17825792 bytes. The test measures this with `buildScoped` and `serializeVersion` and asserts it before the call.
   - **When** `storeScopedVersion` runs, **then** it returns `ok: false` with exactly 1 error and `warnings: []`. The error is:
     - `code: VERSION_TOO_LARGE`;
     - `message: the new version would be larger than 16777216 bytes`;
     - `hint: a version holds every account's rows, or the whole policy; the limit is 16777216 bytes (16 MiB)`;
     - no `file`, `line` or `field`, and the result has no `data`.
   - The book is byte-identical to before:
     - no new file under `positions/`;
     - `.capdesk/state.yaml` and `.capdesk/ledger.jsonl` keep their bytes;
     - git HEAD is unchanged and `git status --porcelain` is empty;
     - no temp file is left behind.
2. **(The boundary, at the real constant)**
   - **Given** a change whose built version is exactly 16777217 bytes (one ASCII field padded; the test asserts the length), **then** the criterion 1 refusal.
   - **Given** exactly 16777216 bytes, **then** `ok: true`, and the stored file is 16777216 bytes long.
   - The accepted case parses a 16 MiB version (about 1.1 GB of heap, about 4.4 s in gf-arch39).
     - It may run in a child `node --max-old-space-size=1536`. If it does, it also counts as the NFR-15 evidence for the store path's self-parse.
     - Its timeout is declared, at most 60 s. Wall time is never asserted, and the case is never skipped.
3. **(Before the self-parse)** **Given** a change over 16777216 bytes that would also fail the self-parse (a code-built lone-surrogate account, as in ledger-surrogate-qe.test.ts), **then** the result is `VERSION_TOO_LARGE`, and no `TypeError` is thrown.
4. **(Registry)** `VERSION_TOO_LARGE` is in CODES as `{kind: "error", exit: 2}` and in docs/commands.md:
   - its command column is "every command that writes a stored version";
   - its source is ADR-0026 (gf-arch39);
   - the hint is listed as above.
   - codes.test.ts holds the count +1 over its base (49 at a5ee32c) and fails if the two lists differ. If CAP-010 lands first and registers it, this criterion is met by that entry, and only the reference stays.
5. **(No file text)** In criterion 1, the account id and every instrument id of the change carry a marker string (for example `ZZMARK`). `JSON.stringify(result)` does not contain it.
6. **Review item:** the comparison and the message use `VERSION_FILE_MAX_BYTES` imported from src/core/book/read.ts. No second literal `16777216`, `16 * 1024 * 1024` or `1 << 24` appears in src outside read.ts.
- **Red first.**
  - Criteria 1 to 5 are committed as failing tests before the fix. At a5ee32c, criteria 1 and 2 store the oversized version, criterion 3 throws the TypeError, and criterion 4 fails the count.
- **Test integrity.**
  - No skip or todo.
  - No existing assertion is loosened or removed, and the store tests listed above stay unchanged.
  - Fixtures are built at test time in temporary books and never committed (16 MiB files). Data is synthetic only.
  - Timeouts are declared per block, as CAP-067 did.
- **Not in this ticket:** the CLI dry run. CAP-017 and CAP-020 each gain one criterion at their next touch:
  - **Given** a head built at test time through `storeScopedVersion`, so that the command's built version is over 16777216 bytes (for CAP-017, about 3 maximum one-account imports, then a 4th account; gf-arch39 carry-forward);
  - **when** the command runs with `--dry-run --json` and then applies,
  - **then** each exits 2 with exactly 1 `VERSION_TOO_LARGE` as above, and the book is byte-identical.
- **CAP-010 criterion 23:** strike "only if the owner approves P1" and the closing "If the owner rules P1 no..." sentence. Replace "The Tech Lead proposes the message ...; the Architect's P1 amendment ... fixes the final text" with: "The error is `VERSION_TOO_LARGE` with `message: the new version would be larger than 16777216 bytes` and the ADR-0026 gf-arch39 hint, no `file`, `line` or `field`, and no `data.errors_total`; `policy validate <file>` of the same file does not run the check." The test notes keep the bound-as-parameter seam (T5b), with the review item on the imported default. That is the precedent for the policy half only, where no 1 MiB file reaches the bound.

## Wording for BA/PM: the P2 ticket, new, size XS
Scope:
- src/core/model/yaml.ts: one alias check after the surrogate pass, before `toJS`;
- tests in test/core/model, test/core/book and test/core/positions;
- no new code, and no change to docs/commands.md.

ADR-0001 "YAML aliases (gf-arch42)", ADR-0006, ADR-0026 R1.

Criteria:
1. **(parseBook)** Each of these is an exact `toEqual`:
   - `a: &x 1\nb: *x\n` gives `{ok: false, reason: "YAML aliases (*name) are not allowed", line: 2}`;
   - an alias in a flow sequence on line 3 gives line 3;
   - two aliases give the first one's line;
   - an alias used as a map key gives its line;
   - the existing alias bomb (yaml.test.ts:79) gives the alias reason at line 2. This tightens the existing test;
   - `a: &x 1\nb: 2\n` (an anchor with no alias) gives `{ok: true, value: {a: 1, b: 2}}`;
   - `"a": &x "\uD800"\n"b": *x\n` still gives the surrogate reason at line 1 (the CAP-072 test, unedited);
   - `x: !!str &a v\ny: *a\n` gives the tag reason at line 1;
   - the merge-key case gives the merge reason at line 3;
   - with the anchor named `secretname`, the reason does not contain `secretname`.
2. **(config.yaml)**
   - **Given** a book made by `init` whose `.capdesk/config.yaml` keeps its valid keys but holds an anchor and an alias, with the alias on line L, **when** `loadConfig` runs, **then** it returns exactly 1 error:
     - `CONFIG_INVALID`, `file: .capdesk/config.yaml`, `line: L`, no `field`;
     - `message: the config file is not valid YAML: YAML aliases (*name) are not allowed`.
   - The same error stops a write at the step 1 config check, and nothing is written.
3. **(state.yaml)**
   - **Given** `.capdesk/state.yaml` written by the test as `policy: &n null\npositions: *n\n` (it resolves to two valid nulls), **when** `readHeads` runs, **then** it returns `ok: false` with exactly 1 error:
     - `FILE_MODIFIED`, `file: .capdesk/state.yaml`, no `field` and no `line`;
     - `message: the heads file is not valid YAML`.
   - At a5ee32c this returns both heads `null`, so the test is red first.
4. **(A stored position version)**
   - **Given** a position version file written by the test from `serializeVersion` output, with one repeated value (for example the currency `"USD"` of two rows) rewritten as `&c "USD"` and `*c`. The file is named `positions/0001-<id16>.yaml` from its own SHA-256, and the positions head in `state.yaml` is its full id.
   - **When** `readVersion` and then `parseVersion` read it, **then** exactly 1 error:
     - `FILE_MODIFIED`, naming `positions/0001-<id16>.yaml`;
     - `message: the stored version is not a valid position version`, no `field` and no `line`.
   - **When** `storeScopedVersion` runs on that head, **then** it returns the same one error and writes nothing.
   - At a5ee32c the version parses, so the test is red first.
5. **(Files the core writes still parse)** Each of these gives `ok: true`:
   - every YAML file `init` writes;
   - a version written by `storeScopedVersion`;
   - `stringifyBook` of an object holding one sub-object twice, which writes no anchor (yaml.test.ts:42), parsed back with `parseBook`.
6. **(No file text)** In criteria 2 to 4, the anchor name carries a marker (for example `ZZMARK`). It does not appear in `JSON.stringify(result)`.
- **Not here:**
  - instruments.yaml and the stored policy version have no reader at a5ee32c. CAP-010 builds the first: its criterion 25 covers the stored policy version, and BA/PM adds one case for an `instruments.yaml` with an alias: one `FILE_MODIFIED`, `file: instruments.yaml`, no `field` or `line`, `data.errors_total` 1 (C5).
  - CAP-020 (trade batch) and CAP-011 (`instruments set` file) each carry one `YAML_MALFORMED` alias criterion at their next touch (gf-arch42 routing).
- **Red first:** criteria 1 (the alias cases), 2, 3 and 4 fail at a5ee32c and are committed before the fix.
- **Test integrity.**
  - yaml-surrogate.test.ts:64, yaml-surrogate-qe.test.ts:36 and yaml.test.ts:73 are not edited and stay green.
  - yaml.test.ts:79 is only tightened.
  - No skip, and no assertion loosened.
  - Fixtures are written at test time, synthetic.
- **Dead code:** with every alias refused, the `catch` that returns `the file uses too many YAML aliases` cannot be reached through an alias. This change makes it unused, so the ticket removes it, unless the Tech Lead shows that `toJS` can still throw without an alias. No test asserts that reason today.

## One ticket or two: TWO
- They touch disjoint files: store.ts, codes.ts, docs/commands.md and the codes test, against yaml.ts and parse tests.
- Their deadlines differ: P1 is due before CAP-017 or CAP-020 is pulled, and P2 before CAP-017, CAP-020 or CAP-011.
- Their reviews differ: the writer and the registry, against the parse contract.
- Each reverts on its own.
- P2 should land early, ideally before CAP-010 touches yaml.ts (below).
- One combined ticket would still be S. BA/PM may merge them if the Orchestrator prefers one slot, but then a delay on either delays both.

## Merge-order notes
- **CAP-012, CAP-072, CAP-067, CAP-070:** already on local main a5ee32c, so there is nothing to order. Both tickets branch from a5ee32c or later. P2 needs CAP-072's surrogate pass, and P1 needs CAP-067's `VERSION_FILE_MAX_BYTES` in read.ts. Both are there.
- **CAP-063 bb0d9cc:** no shared file. Any order.
- **P2 against CAP-010 (In Development, branch at a5ee32c):** both touch src/core/model/yaml.ts.
  - Preferred: P2 merges first. CAP-010 then calls plain `parseBook` for the policy file and the stored policy version, builds no seam, and its criterion 25 passes through the global check.
  - Fallback, if CAP-010 reaches yaml.ts first: CAP-010 makes the alias check unconditional in `parseBook` (no seam, no mode). That is safe by the survey, because no test parses an alias and expects ok. The P2 ticket then shrinks to criteria 2 to 6 (caller tests only).
  - Either way, no alias-resolving mode is built. The Orchestrator should tell the cap-010 Tech Lead and engineer now.
- **P1 against CAP-010:** both may register `VERSION_TOO_LARGE` in codes.ts, docs/commands.md and codes.test.ts.
  - The second to merge rebases, drops its duplicate entry, and sets the count to the sum: 49 + 6 (CAP-010 T5) + 1 = 56.
  - The conflict is textual, at codes.test.ts `toHaveLength` and the group lists.
- **P1 and P2:** no shared file. Any order between them.
- **Deadlines:**
  - P1 merged before CAP-017 or CAP-020 is pulled;
  - P2 merged before the first of CAP-017, CAP-020 or CAP-011 is pulled;
  - neither blocks CAP-010.

## Parts that are and are not rule changes
- P1 and P2: owner-made rule changes, approved on 2026-11-29 and recorded.
- Two parts are not rule changes:
  - the gf-arch43 pass-order correction: placement only;
  - the hint's added clause "or the whole policy": wording that makes one hint fit both writers.

## Routing
- BA/PM: cut the two tickets above. Strike the condition from CAP-010 criterion 23 and apply its final wording. Add the instruments.yaml alias case to CAP-010. Carry the dry-run criteria to CAP-017 and CAP-020 at their next touch.
- Orchestrator: tell cap-010 about the P2 yaml.ts order and the shared `VERSION_TOO_LARGE` registration.
- Tech Lead (each ticket): plan the criteria above.
