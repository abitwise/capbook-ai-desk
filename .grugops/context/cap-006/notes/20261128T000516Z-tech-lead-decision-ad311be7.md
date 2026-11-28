---
id: 20261128T000516Z-tech-lead-decision-ad311be7
kind: decision
by: tech-lead
at: 2026-11-28T00:05:16.283Z
verified_by: 
confidence: high
refs:
  - CAP-006
  - CAP-005
  - CAP-001
  - CAP-004
  - CAP-007
  - CAP-016
  - ADR-0002
  - ADR-0007
  - NFR-01
  - NFR-10
  - src/cli/main.ts
  - test/cli/main.test.ts
  - test/cli/contract.test.ts
  - docs/commands.md
  - memory-bank/plans/tickets/CAP-006.md
supersedes: 
seal: sha256:303e10315321cb0f71af09863a6324daa2be29f907a81d0d35ec5537726dd5ed
---

Move: re-plan

Level: mid. Adapter: grugops-software-engineer-mid (was senior; re-scored below, a lower level is not an escalation). Answers failed-attempt 20261128T000136Z-orchestrator-failed-attempt-659a9bf0 (Cause: gate). QE verdict: 20261128T000043Z-qe-e2e-observation-7027811d. Step 2 plan: 20261127T233058Z-tech-lead-decision-f324b7dc (unchanged except as stated here). Workflow 04 step 15, subtask cap-006-tl3, 2026-11-28.

## Move count (step 15)
- Tech Lead `decision` notes for CAP-006 with a `Move:` line: none. 20261127T233058Z-tech-lead-decision-f324b7dc and the note it supersedes, 20261127T224415Z-tech-lead-decision-ab17d85e, are step 2 plans with no `Move:` line. No `Confirmed:` finding, no hand-off, no `Disputed:` round, no `Fundamental:` note exist.
- This is the first block on CAP-006. This note spends the one other move. The escalation stays unspent (mid -> senior is available later). 0 of 3 hand-offs used.
- Why not the others: escalate - nothing calls for a raise (sum 6, below). Split - the fix is one small change in one module. Architect - G1 is the code not matching CAP-006's own docs sentence; ADR-0007 says only that as_of is "echoed in every result", so no design question is open for G1.
- Human stop (escalate_unadjudicable_result): not triggered; none of its four triggers fires.
- Gate-failure stop: APPLIES. The failed-attempt opens `Cause: gate`; `checkpoints.exhaust_self_fix_budget` is absent from .grugops/factory.config.json, so the default `block` holds. A named human must confirm this move before CAP-006 leaves Blocked and before step 16 queues the engineer. Stop precedence line 3 fits (the step 16 hold for the move answering a `Cause: gate` note).

## G1 reproduced (Tech Lead, read-only, QE worktree at a412cf8, Node v26.12.1)
- `CAPDESK_TEST_FAKE_NOW=2026-01-15T12:00:00.000Z NODE_OPTIONS=--import=<wt>/test/helpers/fake-clock.mjs node test/fixtures/cli/probe-bin.mjs probe --as-of=-1 --json` -> exit 2, AS_OF_INVALID, `"as_of":"2026-01-15"`. With 2028-01-15T12:00:00.000Z -> `"as_of":"2028-01-15"`. Same argv, different bytes.
- parseArgs probe (scratch, Node v26.12.1), loose tokens vs strict value for `--as-of`:
  - `--as-of=-1`: token value "-1", inlineValue true; strict accepts "-1".
  - `--as-of -1`: token value "-1", inlineValue false; strict throws ERR_PARSE_ARGS_INVALID_OPTION_VALUE.
  - `--as-of --json`: loose consumes "--json" as the value (inlineValue false); strict throws.
  - `--as-of=`: value "", inlineValue true; strict accepts "".
  - `--as-of=2026-02-30 --as-of=-1`: last token wins in both ("-1").
- Cause, as QE says: src/cli/main.ts evaluate() keeps the loose value only when `!givenAsOf.startsWith("-")`, which also drops inline values that the strict parse accepts.

## Dev tasks (re-plan)
R0. Rebase once onto the final CAP-005 head. No file of CAP-006 is expected to change.
- `git rebase --onto <final CAP-005 head> 0224a22 grugops/ticket-to-pr-CAP-006`. It replays 5da2365, 670d452, 260fed0, a3308a4 and QE's a412cf8. Use 0224a22 as the upstream even though CAP-005's own rebase rewrites it. The branch is not pushed, so rewriting it is safe.
- Expected conflicts: 0. Measured: `git diff --stat 0224a22 a412cf8` lists 19 files; none of them is src/core/model/canonical.ts, src/core/model/num.ts, eslint.config.js, tsconfig*.json or test/lint/**, the files the CAP-001 R1 and CAP-005 R0'/R5/R6 fixes touch. CAP-006's only link is `canonicalJson` (src/cli/main.ts lines 10, 386, 393), and R5 only adds refusals for arrays with non-index keys, which no envelope builds. If a conflict appears anyway, stop and record it (BLOCKED); do not resolve by editing an upstream file.
- G/W/T: `git diff <final CAP-005 head> --stat` lists exactly the 19 files above (R1 and R2 add no file); `git diff <final CAP-005 head> -- src/core/model eslint.config.js tsconfig.json tsconfig.build.json test/lint package.json package-lock.json` is empty.

R1. G1, blocking. Files: src/cli/main.ts, test/cli/main.test.ts, test/cli/contract.test.ts, docs/commands.md.
- Rule: `as_of` echoes the `--as-of` value exactly when the strict parse would accept it as that flag's value, else the default (local date of io.now). Concretely: in stage 2 take the LAST `as-of` option token of the loose parse (run it with `tokens: true`); echo its value when `token.inlineValue` is true, or when the value does not start with "-". Otherwise use localDate(io.now). This mirrors the inlineValue test parseFailure already applies (main.ts line 124). The engineer may read the value another way and records why, as long as every G/W/T below holds.
- Stage 4 is unchanged: an accepted, valid --as-of still replaces as_of; AS_OF_INVALID and FLAG_NOT_APPLICABLE keep their messages and fields.
- docs/commands.md `## Output`, the `as_of` bullet: say that a value counts as given in the `--as-of=<v>` form always and in the `--as-of <v>` form when v does not start with `-` (the strict-parse rule); and that `--as-of` with no value is FLAG_VALUE_INVALID with the default as_of. CAP-006's own docs; no ADR changes.
- G/W/T (QE repro, child process, contract.test.ts): Given probe-bin.mjs under the fake-clock preload, when `probe --as-of=-1 --json` runs with CAPDESK_TEST_FAKE_NOW=2026-01-15T12:00:00.000Z and again with 2028-01-15T12:00:00.000Z, then both exit 2 with errors exactly [AS_OF_INVALID field as-of] and `"as_of":"-1"`, and the two stdouts are byte-identical.
- G/W/T (determinism, contract.test.ts): `assertDeterministic(process.execPath, [probe-bin, "probe", "--as-of=-1", "--json"], { expectStatus: 2 })` gives identical bytes in all 12 runs (TZ x locale x fake clock). Fails on a3308a4, passes after the fix.
- G/W/T (in-process, main.test.ts, fake io with two different io.now values):
  - `probe --as-of=-1 --json`: as_of "-1", AS_OF_INVALID, same as_of for both io.now.
  - `--version --as-of=-1 --json` (takesAsOf false): exit 2, FLAG_NOT_APPLICABLE field as-of, as_of "-1".
  - `probe --as-of=2026-02-30 --as-of=-1 --json`: as_of "-1" (last wins, as in the strict parse).
  - `probe --as-of -1 --json` (separate token): exit 2, FLAG_VALUE_INVALID field as-of, as_of = the local date of io.now (no value was accepted; pins the documented rule).
  - `probe --as-of --json`: FLAG_VALUE_INVALID, as_of = the local date of io.now, never "--json".
  - `probe --as-of= --json`: FLAG_VALUE_INVALID, as_of "" (current behaviour, argv-only; pinned, not changed).
  - No regression: `probe --as-of 2026-02-30 --json` still echoes "2026-02-30"; `probe --as-of 2026-11-27` still gives as_of 2026-11-27 and exit 0; every existing CAP-006 and QE test (contract-qe.test.ts included) stays green and unedited.

R2. QE N3, rides along (separate commit, so it is reviewed apart). Files: src/cli/main.ts, test/cli/main.test.ts, docs/commands.md (one sentence in `## Output`).
- Why now: it closes two floor clauses on paths QE showed are open to a handler written outside TypeScript's checks ("ok:false always carries at least one error"; "with --json, stdout is exactly one JSON document on every path"). It is CAP-006's contract, in the same file, and fixing it after CAP-007 starts writing handlers means changing a shared contract under a live consumer. QE rated it Low and named the Tech Lead as owner before CAP-007.
- Change: in stage 5, after `await spec.run(...)` returns, check the result before returning it: a non-null object; `ok` boolean; `errors` and `warnings` arrays; `ok === (errors.length === 0)`; `command` and `as_of` strings; every error's code is a key of CODES with kind "error" and every warning's code one with kind "warning". On any failure return internal(name, asOf, new Error("handler returned an invalid result: <first rule broken>")), so exit 1, INTERNAL_ERROR, data {}. A guard in run(), not a type change: making CliResult a discriminated union is a public type change and is dropped here.
- G/W/T (in-process, test registry): a handler returning `{ok:false, errors:[], ...}` -> exit 1, one JSON document, errors exactly [INTERNAL_ERROR]. A handler returning `undefined` -> the same, and run() resolves (does not reject). A handler returning an error code "NOT_REGISTERED" (via an `as` cast) -> the same. A handler returning DISPATCH_FORCED as an error -> the same. Text mode for each: stdout empty, stderr holds `capdesk: INTERNAL_ERROR:`.
- G/W/T (no regression): a valid succeed() and a valid fail() result pass through unchanged; QE property 1 in contract-qe.test.ts stays green unedited.

Gate (Workflow 05), once, on the final head after R0-R2, from `rm -rf node_modules dist coverage`: npm ci, lint, typecheck, `npm test` (lines >= 80), build, check-licences, prettier on the changed files, skip-integrity with N measured (expect 0). Record the results as observation notes (no gate stamp on this host), with the two PR evidence commands of the step 2 plan and the G1 repro output before and after. Self-fix budget 2. Test integrity: `git diff <final CAP-005 head> -- test` deletes 0 assertion lines.

## Scores (the fix: R0, R1, R2)
- F1 files touched = 1. 4 files: src/cli/main.ts, test/cli/main.test.ts, test/cli/contract.test.ts, docs/commands.md. R0 changes no file (0 overlap measured above).
- F2 spec completeness = 0. Files, the rule, the change and the G/W/T cases are exact; the rebase target is not yet written, but the command and its 0-overlap fact are.
- F3 risk surface = 1. Tag: public interface (the as_of field of the envelope; the handler-result guard on the CommandSpec contract). Not test integrity: no shared helper or preload changes, only tests are added.
- F4 novelty = 0. Precedents in the same file: the inlineValue test in parseFailure (src/cli/main.ts line 124), internal() for INTERNAL_ERROR, and the existing assertDeterministic cases in test/cli/contract.test.ts.
- F5 test burden = 2. Cross-layer: in-process cases in main.test.ts plus a child-process 12-run determinism case through probe-bin.mjs. No new fixture.
- F6 blast radius = 2. run() and the envelope are the shared CLI contract every command ticket from CAP-007 on uses (git grep at a412cf8: run( in src/cli/index.ts, test/cli/main.test.ts, test/cli/contract-qe.test.ts).
- Sum 6. Mapping rule 5 (4-7) gives mid. Rule 7 does not fire (F3 = 1). Not SPLIT_REQUIRED.
- The level drops from senior to mid because the planned work is now a small, exact fix; the senior plan scored the whole 18-file ticket. If the owner prefers senior for continuity, the owner answers no and names senior; a level the human names stands and counts toward no limit.

## N1-N5: what rides along and where the rest goes
- N3 rides along (R2 above).
- N1 (JSON mode writes raw C1 U+0080-U+009F and DEL U+007F echoed from argv): NOT in CAP-006. Escaping them changes the canonical bytes. ADR-0002 rule 4 makes --json stdout exactly canonicalJson(result) plus a newline, and canonicalJson is CAP-005's shared serialisation and hash contract. A CLI-only post-escape would break rule 4. Route: Security/NFR rates it in CAP-006's Security/NFR review. If it must be fixed, it needs an Architect ruling on the canonical bytes (amend ADR-0002 rule 4 or the canonicalJson spec; the hash effect on stored artifacts is part of that ruling), then a BA/PM ticket. Recommended to land before CAP-016, the first ticket that echoes CSV content into messages (QE: Low now, Medium from CAP-016 on).
- N2 (bidi U+202A-U+202E/U+2066-U+2069 and U+2028/U+2029 echoed unescaped, both modes): NOT in CAP-006. JSON mode has the same canonical-bytes question as N1 (Architect ruling). Text mode is CAP-006's own clean(), but escaping non-byte code points needs a new escape form beside `\xNN`, an output-format choice best made once with N1. Route: Security/NFR rates N2 together with N1; any fix goes in the same later ticket.
- N4 (a command flag placed before the command words gets the generic COMMAND_UNKNOWN hint): dropped, cosmetic. The code is correct and stable; only the hint is generic. BA/PM may fold it into a later CLI polish item; no owner ticket named.
- N5 (Node 24.11.0 floor, macOS, the Temporal global on 24.11): CAP-004, the CI matrix (In Security/NFR now). Stays UNKNOWN - verify in CAP-006's gate notes until that matrix runs.
- QE's 8 deviation rulings stand as accepted; deviation 2 is completed by R1.

## Order with CAP-001 and CAP-005 (rebase once, fix, one gate)
1. CAP-001 R1 lands: its hand-off 20261127T233247Z-tech-lead-decision-73c928b7 (to the Architect) is confirmed by the owner, the Architect answers, the re-plan and the fix are committed on grugops/ticket-to-pr-CAP-001, and its re-review publishes no new block.
2. CAP-005 lands its fix: its escalation 20261127T233540Z-tech-lead-decision-44d484e2 is confirmed by the owner, R0' rebases onto the landed CAP-001 head, R5/R6 are committed, its gate runs, and its QE re-review publishes no new block. That head is "the final CAP-005 head".
3. The owner's yes on this CAP-006 move. The Orchestrator may ask now, in parallel with 1 and 2; both this yes and step 2 must hold before step 16 queues the mid engineer.
4. CAP-006: R0 (one rebase), then R1, then R2, then the full gate once on the final head.
5. QE re-reviews CAP-006 (G1, R2 and the rebase), then Security/NFR.
- Do not fix G1 before the rebase: that costs a second gate and QE cycle and gains nothing. If CAP-001 or CAP-005 change again after step 2 (for example at the human merge review), rebase CAP-006 the same way and re-run the full gate; that rebase is mechanical.

## Security/NFR trigger: confirmed, YES
CAP-006 sets the public CLI surface every later command and agent parses (envelope, exit codes, the 33-code registry, requiredFlags), it handles argv and echoes it to stdout and stderr, it touches NFR-01 and NFR-10, and T8 changed the shared fake-clock preload. Security/NFR rates N1 and N2 (and says whether N1/N2 need the Architect ruling above) and checks R2. It runs after the QE re-review, per the board. Orchestrator's option, not a requirement: Security/NFR may read a412cf8 now, since G1 is not a security change, so any required fix joins this one fix round instead of a later one.

## Scope, dropped, floor (this fix)
- Scope: R0, R1, R2.
- Dropped: N1, N2, N4 (routed above); a discriminated-union CliResult; any change to canonicalJson or src/core/model; any edit to CAP-001 or CAP-005 files.
- Floor, never cut: QE's G1 repro is committed as a test with the fix; a refusal with an accepted --as-of value depends on argv alone (NFR-01); with --json, stdout is exactly one JSON document on every path, a malformed handler result included; ok:false always carries at least one error; no existing test is edited, skipped or weakened; no file outside CAP-006's 19 is changed by the rebase; no eslint-disable.

## For the Orchestrator (I did not edit the board or the ticket front matter)
- CAP-006 stays in Blocked until the owner confirms. After `Confirmed: yes` and the final CAP-005 head (order step 2): Blocked -> Ready for Dev, then step 16 queues grugops-software-engineer-mid with ref cap-006.
- Ask the owner once (ask-once rule), showing this note and QE verdict 20261128T000043Z-qe-e2e-observation-7027811d: "Re-plan CAP-006 at level mid: after CAP-001 and CAP-005 land, rebase once onto the final CAP-005 head, fix G1 (echo an accepted --as-of value on refusal) with the QE repro and a 12-run determinism test, add the handler-result guard (N3), run one gate, then QE and Security/NFR. Yes or no?" On no, the owner names another move or level.
