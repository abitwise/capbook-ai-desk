---
id: 20261129T194040Z-software-engineer-decision-063a3f62
kind: decision
by: software-engineer
at: 2026-11-29T19:40:40.529Z
verified_by: 
confidence: high
refs:
  - CAP-010
supersedes: 
seal: sha256:9ac45612561049043714ca054d78119eb4461681cc833bfacd2ba819b929c89e
---

Software Engineer (senior), subtask cap-010-dev, CAP-010 "Policy schema 1 with policy validate, show and set". Plan: Tech Lead note 20261129T182034Z-tech-lead-decision-f5c64622. Branch grugops/ticket-to-pr-CAP-010, cut base a5ee32c (local main, integration batch 7). Not pushed; main not touched. Board, tickets and queue not edited.

## Result
DONE, criteria 1 to 25, with the [scan] clauses of criteria 16 and 20 not asserted (CAP-009 is not on main; CAP-055 pattern, gf-plan20). Gate green. One FINDING for Architect and Security: NFR-15 is not met for `policy show` and `policy validate` (no file) on a hand-placed 16 MiB stored policy version (details below). Recorded and not asserted, as the dispatch said.

## Commits (on grugops/ticket-to-pr-CAP-010)
- 1546343 T1-T3, T5, T7: yaml alias seam, policy schema, policy check, instrument master read, 6 codes, replay kind check
- 00a2d3d T4, T6, T8: core commands, CLI specs, test/cli/policy.test.ts, declared edits to book.test.ts and stderr-lines.test.ts
- 1bf8503 T9 and docs: golden show, criterion 24 size test, NFR-15 measurement, readStoredPolicy narrowed, docs section, a lint fix
- dddab88 criterion 23: VERSION_TOO_LARGE (P1, owner-approved)
Head: dddab88.

## Files (29: 10 src, 1 docs, 18 test)
- src new: src/core/policy/schema.ts, src/core/policy/check.ts, src/core/policy/commands.ts, src/core/instruments/master.ts
- src edited: src/core/codes.ts (+7 codes), src/cli/commands.ts (3 specs, `mutates` predicate type, `cwd` in CommandArgs), src/cli/main.ts (bookGate evaluates the predicate, passes cwd), src/core/model/yaml.ts (parseBookNoAliases), src/core/book/versions.ts (HINT_MISSING exported, one word)
- docs: docs/commands.md (policy commands section, 7 Codes rows, POLICY_HEAD_NONE, FILE_MISSING and FILE_MODIFIED command columns, the --approval "gated so far" sentence)
- tests new: test/core/policy/{schema,check,commands,version-size}.test.ts, test/core/instruments/master.test.ts, test/core/model/yaml-alias.test.ts, test/cli/policy.test.ts, test/cli/policy-golden.test.ts, test/cli/policy-heap.test.ts, test/helpers/ledger-replay-kind.test.ts, test/helpers/policy.ts
- fixtures new: test/fixtures/policy/{valid.yaml, defaults-omitted.yaml, show.golden.txt, show.golden.json}
- declared test edits: exactly 4 (below)

## Criteria to tests
1 policy.test.ts "criterion 1"; check.test.ts "criterion 1"
2 policy.test.ts "criterion 2" (text mode, field drift_bnad)
3 policy.test.ts "criterion 3"; schema.test.ts "criterion 3"
4 policy.test.ts "criterion 4"
5 policy.test.ts "criterion 5 (R-a, criterion-1 form)": exactly 1 APPROVAL_REQUIRED, NFR-10 compare, run() with DEFAULT_COMMANDS
6 policy.test.ts "criterion 6"
7 policy.test.ts "criterion 7" (line 3); check.test.ts S2 rows
8 policy.test.ts "criterion 8" (validate with and without <file>, data.sleeves_in_use, text pair line)
9 policy.test.ts "criterion 9"; check.test.ts EXCESS row
10 policy.test.ts "criterion 10" (2 rows)
11 policy.test.ts "criterion 11"
12 policy.test.ts "criterion 12" (validate and set --dry-run; too large, ENOENT, folder)
13 policy.test.ts "criterion 13" (validate and dry run: 200 in order, errors_total 250, byte-identical rerun, one `  shown:` line; 1 fault gives 1; valid has none); check.test.ts cap rows
14 policy.test.ts "criterion 14" (NO and U+202E, the schema accepts it)
15 policy.test.ts "criterion 15"
16 policy.test.ts "criterion 16" (fresh book and hand-copied policy.yaml; validate <file> exits 0). [scan] clauses not asserted.
17 policy.test.ts "criterion 17" (F and V's file; no approval gives only APPROVAL_REQUIRED, no NO_CHANGE)
18 policy.test.ts "criterion 18"
19 policy.test.ts "criterion 19" (A, B, A dry run and apply; 2 files; 1 entry writing .capdesk/state.yaml and policy.yaml with {policy, A}; replay rule; C as 0003)
20 policy.test.ts "criterion 20" (policy.yaml edit; changed byte; head deleted; policy "abc"; state.yaml deleted). [scan] clauses and the OUT_OF_BAND_PENDING refusal not asserted.
21 policy.test.ts "criterion 21 (R-a, criterion-2 form)": instruction verbatim, items exactly [{policy, id}], mode chat, hash covers it, unapprovedEntries 0
22 ledger-replay-kind.test.ts (7 wrong-kind rows incl. probe P3, the duplicate row, 8 correct rows); the c19 and c21 replays return 0
23 commands.test.ts "criterion 23" (apply and dry run: one byte over gives exactly VERSION_TOO_LARGE, data {}, book byte-identical; exactly the bound is accepted; order after S4 and before the id16 lookup)
24 version-size.test.ts (6 shapes)
25 policy.test.ts "criterion 25" (alias at line 9 on validate, dry run, apply; written-out copy passes; alias in a self-named stored head gives one FILE_MODIFIED); yaml-alias.test.ts; schema.test.ts R1 alias row

## Declared test edits (exactly 4; `git diff --diff-filter=M a5ee32c HEAD -- test` lists only these)
- test/cli/book.test.ts, lines 152-155: the registry assertion maps `mutates` through the predicate when it is a function and now expects [init,false,true], [policy validate,true,false], [policy show,true,false], [policy set,true,[true,false]]. Line 196: the mutating names become ["init","policy set","test write"].
- test/cli/stderr-lines.test.ts: two C3 rows added, "policy validate" (errors_total 250, a forged-text pair) and "policy set" (errors_total 201, a pair with LF). Additive only.
- test/core/codes.test.ts: CAP010 list (7 codes), count 49 to 56, the union, one new case for the 7 codes' kinds and docs rows. Deviation inside the declared file: the existing warnings-list assertion gained EXCESS_LABELS_UNAVAILABLE (it lists every warning, so a new warning must change it).
- test/helpers/ledger-replay.ts: nameFor returns {kind, id} per ADR-0012 and ADR-0006 gf-arch37; an entry is returned when a gated file has no item with that kind and id, or when one item appears twice. No src change; buildApproval does not dedupe.
The existing ledger-replay.test.ts, ledger-replay-qe.test.ts, ledger-replay-arch37.test.ts and approval-qe.test.ts pass unedited.

## Red-first evidence
- yaml-alias.test.ts: 5 failed before parseBookNoAliases.
- codes.test.ts: 3 failed before the 6 codes; 2 failed before VERSION_TOO_LARGE.
- schema, master, check, core commands tests: failed to load (module absent) before each module.
- ledger-replay-kind.test.ts on the old helper: 8 failed (all 7 wrong-kind rows incl. P3, and the duplicate row), 8 passed (the correct rows).
- test/cli/policy.test.ts with DEFAULT_COMMANDS reset to [init] (the cut-base registry): 32 failed, 1 passed (criterion 6 passes vacuously there: COMMAND_UNKNOWN also exits 2 with the book unchanged).
- R-a bite: with the approval removed from the writer context in setPolicy (a typed mutant), 6 failed: criteria 4, 5, 21, 17, 19 and the lone-surrogate approval row. Restored with git checkout.
- criterion 23: 3 commands.test.ts cases failed before the cap.

## T9: criterion 24 measured (yaml 2.9.1, zod 4.6.7 lockfile, Node on Linux)
File sizes are at most 1048576; limit 6291456.
- (a) most sleeves, 51619 entries, file 1048561: version 1668127 (margin 4623329)
- (b) U+007F, file 1048576: version 6290469, margin 987 bytes (stand-in said 1016). Under the limit, so no stop. Nothing loosened.
- (b) U+0001: 4193771; (b) U+0085: 3145419; (b) U+E0001: 2621245
- (c) most vehicles, 37378 entries, file 1048554: version 1796268
(a) is above the stand-in's 1457429 because the entries are shorter (`{id: a,target: 0}`, letter-first ids), so more sleeves fit.

## NFR-15 (recorded, not asserted; test/cli/policy-heap.test.ts)
Child `node --max-old-space-size=1536` running run() from dist. Fixture: a hand-placed, self-named head version of 16777186 bytes (493436 sleeves with 5-character ids, built with the core serializer), instruments.yaml 16777210 bytes, state.yaml and config.yaml padded to 65536.
- policy show: SIGABRT (heap), about 10.9 s
- policy validate (no file): SIGABRT, about 11.8 s
- policy set of the costliest 1 MiB input (one sleeve id of raw U+007F): exit 0, 646 ms, maxRSS 262 MiB
Investigation (scratch scripts, not committed): the merged `parseBook` alone, on the same 16.7 MB policy version, aborts under 1536 MiB. Under 1536 MiB, parseBook on 8.5 MB used 960 MiB maxRSS, 11.2 MB 1254 MiB, 13.6 MB 1463 MiB. readStoredPolicy (parse, shape walk) on 13.6 MB used 1541 MiB. So the 16 MiB read bound is too high for NFR-15 with this policy shape (more nodes per byte than the gf-arch39 positions shape). Only a hand-placed intact stored version reaches it: `policy set` builds at most about 6.3 MB.

## Deviations from the plan
1. Alias seam in src/core/model/yaml.ts (not in the plan's file list, which predates gf-arch42): a second exported function parseBookNoAliases, the options unchanged. The alias check shares the surrogate pass, not the tag/merge pass, so a surrogate inside an anchored node is reported at the anchor as gf-arch42 says ("first offending node in document order"). A tag or merge key still wins over both. ADR-0001's row says "the same pass as the tag and merge-key checks"; that reading and the anchor example cannot both hold. I chose the example.
2. The S3 shape check is a declarative walk (src/core/policy/schema.ts), not zod plus issue mapping and a sort. It emits faults in the S3 order by construction, which is less code than mapping zod issues to the C1-C3 codes. The instrument master does use zod (pass or fail only).
3. Value ranges ADR-0006 leaves open (assumptions): targets, weights, cash.floor and the limits are in [0, 1]; abs_pp and rel_pct are at least 0; the stale thresholds are whole numbers of 0 or more. Sleeve ids and vehicle instruments are any non-empty string (the account-id precedent, ADR-0006 gf-arch25), so U+202E and the shape (b) characters are accepted. Each monitoring key defaults on its own.
4. data shapes: `policy show` data is {head, file, policy} where policy is the re-serialised YAML text, because canonicalJson refuses non-integer numbers, so the parsed object cannot go into --json. The dry run gives {id, file, version}; the apply gives {id, file}; validate gives {defaults_applied}. A check failure adds errors_total, plus sleeves_in_use only when there is a pair.
5. CommandArgs gains `cwd` (src/cli resolves the <file> positional against it).
6. src/core/book/versions.ts: `HINT_MISSING` exported (one word), so the master's FILE_MISSING reuses the ADR hint text.
7. readStoredPolicy returns the policy only; show re-serialises it and validate does not. This came from the NFR-15 run.
8. Unknown keys "in input order" follow JS property order, so an integer-like key sorts first. This is an edge case.
9. Extra test files not in the plan: test/cli/policy-heap.test.ts (NFR-15), test/core/model/yaml-alias.test.ts, test/helpers/policy.ts.
10. EXCESS_LABELS_UNAVAILABLE is decided on the materialised value (default false, so true means given) and carries file and field `cash.excess_must_be_labelled`. It is emitted on success only.
11. Criterion 23 follows the committed ADR text (ADR-0006 "The write cap", ADR-0026 gf-arch39 section, both "(gf-arch39, owner-approved 2026-11-29)", read at planning commit 853bf3d): the code, the message `the new version would be larger than 16777216 bytes` and the hint come from VERSION_FILE_MAX_BYTES; no file, line, field or data; after S4, before the self-read, the id16 lookup and NO_CHANGE; on the apply and the dry run. The test bound is the `maxVersionBytes` option; its default is the imported constant (review item).
12. The JSON golden is stored prettier-formatted; the test compares stdout to canonicalJson of it, byte for byte.

## Gate (final head dddab88, clean node_modules, run sequentially)
1. npm ci: exit 0
2. npm run lint: exit 0
3. npm run typecheck: exit 0
4. npm run build: exit 0
5. npx vitest run --coverage: exit 0, 132 files, 2604 tests passed, 0 failed, 0 skipped; coverage printed: statements 98.06%, branches 94.63%, functions 99.38%, lines 98.4%; src/core/policy 98.12% lines, src/core/instruments 95.45% lines. No timeout, so nothing was re-run.
6. node scripts/check-licences.mjs: ok, exit 0
7. npx prettier --check --ignore-unknown on all 29 changed files: clean
8. vitest JSON: numPendingTests 0 + numTodoTests 0 = 0; skip-integrity --skip-count 0: "No findings", exit 0. No .skip/.only/.todo/it.fails/skipIf/runIf in the new files. N0 on the cut base was not re-measured (AGENTS.md records 0).
9. git diff --diff-filter=M a5ee32c HEAD -- test: the 4 declared files only; no deletes or renames.
10. CAP-064 (a) writer-call grep: the new hit is src/core/policy/commands.ts:224 applyChangesOrUnchanged, reached only through the `policy set` spec (opensBook true). The other hits are store.ts:52 and init.ts:189, both unchanged. For Security.
No `node:` import, `process` or `console` in src/core/policy or src/core/instruments; disk access goes through src/core/book only.

## For Security/Architect
- FINDING (NFR-15): a hand-placed intact policy head between about 14 MB and 16 MiB aborts `policy show` and `policy validate` under 1536 MiB, in the merged parse. The fix is not mine to choose: lowering the policy version read bound is a rule change for the owner (gf-arch41 "Conditional, for later"); a lighter parser is a design change. Since `policy set` builds at most about 6.3 MB, a policy-specific bound of, say, 8 MiB would cost the owner nothing. That is a proposal only, and I did not build it.
- P2 (owner-approved: aliases in every book file) is not built here. It is due before CAP-017, CAP-020 or CAP-011. instruments.yaml, state.yaml and config.yaml keep parseBook.
- Review item: the `maxVersionBytes` default is the imported VERSION_FILE_MAX_BYTES.

Not checked: macOS and Node 24.11 (Linux and Node 26 only); a regular instruments.yaml that cannot be read (EACCES), because tests may run as a user who can read it anyway; the [scan] clauses (they wait for CAP-009). Risk for a human: the NFR-15 finding above.
