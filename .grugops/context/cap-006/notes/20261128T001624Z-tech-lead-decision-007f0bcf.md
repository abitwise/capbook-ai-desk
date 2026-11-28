---
id: 20261128T001624Z-tech-lead-decision-007f0bcf
kind: decision
by: tech-lead
at: 2026-11-28T00:16:24.907Z
verified_by: 
confidence: high
refs:
  - CAP-006
  - CAP-005
  - CAP-001
  - CAP-007
  - CAP-017
  - ADR-0002
  - ADR-0004
  - ADR-0007
  - ADR-0026
  - NFR-01
  - NFR-04
  - NFR-10
  - src/cli/main.ts
  - test/cli/main.test.ts
  - test/cli/contract.test.ts
  - docs/commands.md
  - memory-bank/plans/tickets/CAP-006.md
supersedes: 20261128T000516Z-tech-lead-decision-ad311be7
seal: sha256:f7663eb42622e52f86014dca7158780c34a082193f7bc1290246eaf717f8c652
---

Move: re-plan

Supersedes the UNCONFIRMED re-plan 20261128T000516Z-tech-lead-decision-ad311be7. This is a correction of that same proposal, not a second move. No human had confirmed it, so no engineer was queued under it. Same cause: answers failed-attempt 20261128T000136Z-orchestrator-failed-attempt-659a9bf0 (Cause: gate). QE verdict: 20261128T000043Z-qe-e2e-observation-7027811d. Folds in the early Security/NFR read 20261128T001206Z-security-nfr-observation-6fc7d2c5 (S1, S2). Step 2 plan: 20261127T233058Z-tech-lead-decision-f324b7dc, unchanged except as stated here. Workflow 04 step 15, subtask cap-006-tl4, 2026-11-28.

Level: senior. Adapter: grugops-software-engineer-senior. The level CHANGES from the superseded proposal's mid: sum 6 -> 8 (scores below). Senior is the level the failed attempt ran at (step 2 plan), so this is not a raise, and the move stays `re-plan`, not `escalate`.

## Move count (step 15), unchanged
- Tech Lead `Move:` notes for CAP-006: one proposal, 20261128T000516Z-tech-lead-decision-ad311be7, unconfirmed. This note replaces it. Count after this note: the one other move is spent (re-plan), the same as before. The escalation stays unspent. 0 of 3 hand-offs used. No `Confirmed:`, `Disputed:` or `Fundamental:` note exists.
- Why not the others (unchanged): escalate - the level is not raised over the failed attempt's senior. Split - R1 to R3 are one file plus its tests, about 150 lines in total. Architect - G1 and S1 apply rules ADR-0007 already states. S2 is chosen inside ADR-0007's own profile rule (see R3). The Architect may overrule S2 without a new move.
- Human stop (escalate_unadjudicable_result): not triggered.
- Gate-failure stop: APPLIES, as before. Cause: gate, and `checkpoints.exhaust_self_fix_budget` is absent from .grugops/factory.config.json, so the default `block` holds. A named human confirms THIS note before CAP-006 leaves Blocked and before step 16 queues the engineer. A yes given to the superseded note does not carry over.

## Dev tasks
R0. Rebase once onto the final CAP-005 head. Unchanged from the superseded note.
- `git rebase --onto <final CAP-005 head> 0224a22 grugops/ticket-to-pr-CAP-006`. This replays 5da2365, 670d452, 260fed0, a3308a4 and QE's a412cf8. Use 0224a22 as the upstream even though CAP-005's own rebase rewrites it. The branch is not pushed.
- Expected conflicts: 0. `git diff --stat 0224a22 a412cf8` lists 19 files, and none of them is a file the CAP-001 R1 or CAP-005 R0'/R5/R6 fixes touch (src/core/model/canonical.ts, src/core/model/num.ts, eslint.config.js, tsconfig*.json, test/lint/**). If a conflict appears anyway, stop and record BLOCKED. Never resolve it by editing an upstream file.
- G/W/T: `git diff <final CAP-005 head> --stat` lists exactly those 19 files, because R1 to R3 add no file. `git diff <final CAP-005 head> -- src/core/model eslint.config.js tsconfig.json tsconfig.build.json test/lint package.json package-lock.json` is empty.

R1. G1, blocking. Unchanged from the superseded note. Files: src/cli/main.ts, test/cli/main.test.ts, test/cli/contract.test.ts, docs/commands.md. One commit.
- Rule: `as_of` echoes the `--as-of` value exactly when the strict parse would accept it as that flag's value. Otherwise it is the local date of io.now. In stage 2, take the LAST `as-of` option token of the loose parse (`tokens: true`). Echo its value when `token.inlineValue` is true, or when the value does not start with "-". This is the same inlineValue test parseFailure already uses. Stage 4 is unchanged.
- docs/commands.md `## Output`, the `as_of` bullet: a value counts as given always in the `--as-of=<v>` form, and in the `--as-of <v>` form when v does not start with `-`. `--as-of` with no value is FLAG_VALUE_INVALID with the default as_of.
- G/W/T, child process, contract.test.ts (QE repro): `probe --as-of=-1 --json` runs under the fake-clock preload with CAPDESK_TEST_FAKE_NOW=2026-01-15T12:00:00.000Z and then 2028-01-15T12:00:00.000Z. Both runs exit 2 with errors exactly [AS_OF_INVALID field as-of] and `"as_of":"-1"`, and the two stdouts are byte-identical. Also `assertDeterministic(process.execPath, [probe-bin, "probe", "--as-of=-1", "--json"], { expectStatus: 2 })` must give identical bytes in all 12 runs. It fails on a3308a4.
- G/W/T, in-process, main.test.ts, run twice with two different io.now values:
  - `probe --as-of=-1 --json`: as_of "-1", AS_OF_INVALID.
  - `--version --as-of=-1 --json`: FLAG_NOT_APPLICABLE field as-of, as_of "-1".
  - `probe --as-of=2026-02-30 --as-of=-1 --json`: as_of "-1".
  - `probe --as-of -1 --json`: FLAG_VALUE_INVALID field as-of, as_of is the local date of io.now.
  - `probe --as-of --json`: FLAG_VALUE_INVALID, as_of is the local date of io.now, never "--json".
  - `probe --as-of= --json`: FLAG_VALUE_INVALID, as_of "" (pinned).
  - No regression: `--as-of 2026-02-30` is still echoed, and `--as-of 2026-11-27` still exits 0.

R2. Handler-result guard, WIDENED to the Security/NFR S1 spec (QE N3 + S1). Files: src/cli/main.ts, test/cli/main.test.ts, docs/commands.md (one sentence in `## Output`). One commit, separate from R1.
- Snapshot, validate, rebuild. In stage 5, after `await spec.run(...)`:
  1. Read each of the six top-level fields (ok, command, as_of, data, errors, warnings) exactly ONCE into locals. Validate only the locals. Build the returned result from the locals as a new object literal. Copy each error and warning the same way: read each field once and copy only the keys present. Do not use fail() for the rebuild, because it drops warnings.
  2. The result is a non-null object. It has NO own keys beyond those six. The Security/NFR note is inconsistent here: rule 1 drops extra keys, but its G/W/T refuses them. This plan refuses them (fail loud, the same as the error-entry rule), and the rebuild also drops them as defence in depth.
  3. `ok` is a boolean. `errors` and `warnings` are arrays (Array.isArray). `ok === (errors.length === 0)`. Warnings on ok:false stay allowed (ADR-0026).
  4. `data` is a plain object: non-null, not an array, and its prototype is Object.prototype or null. Write a local helper in main.ts. canonical.ts's isPlainObject is private, and no CAP-005 file is edited.
  5. `command === spec.name` and `as_of ===` the asOf the CLI resolved (ADR-0007: as_of is resolved in src/cli and echoed; NFR-01). A mismatch fails. It is never overwritten silently.
  6. Each error and warning entry:
     - is a plain object;
     - has `typeof code === "string"` and `Object.hasOwn(CODES, code)`, with kind "error" in `errors` and "warning" in `warnings` (never `in` or a bare index);
     - has `message` as a string;
     - has `file`, `field` and `hint` as strings when present, and `line` as a safe integer when present;
     - has no other keys.
  7. In run(), after `spec.text(result)`, check `typeof text === "string"`.
- Any failure returns internal(spec.name, asOf, new Error("handler returned an invalid result: <rule and field path>")). That gives exit 1, INTERNAL_ERROR and data {}. The message names the broken rule and the path, such as `errors[0].code`, and never the handler's value: no new echo path (N1/N2 stay out). A text() failure goes through the existing internal() call in run(). A guard in run(), not a type change: a discriminated-union CliResult stays dropped.
- G/W/T, in-process, test registry, one case each:
  - Handler results: `{ok:false, errors:[]}`; `undefined`; error code "NOT_REGISTERED" (via an `as` cast); DISPATCH_FORCED in `errors`; `data: null`; `data: [1]`; an extra top-level key `secret`; `command: "other"`; `as_of: "1999-01-01"`; an error with no `message`; error code "toString"; error code "__proto__"; an error code that is an object whose toString returns "INTERNAL_ERROR"; an error with `field: 5`; an error with `line: 1.5`; an error entry with an extra key.
  - An `ok` getter that returns false on the first read and true after, with `errors: []`: the getter is read exactly once (count the reads).
  - text() returning undefined on a valid ok result in text mode; text() returning 42.
  - Each case: exit 1, errors exactly [INTERNAL_ERROR], exactly one JSON document in JSON mode, stdout empty and stderr holding `capdesk: INTERNAL_ERROR:` in text mode. run() resolves and never rejects. The bad value never appears in stdout.
- G/W/T, no regression:
  - A valid succeed() with a warning, a valid fail(), and a valid ok:false result carrying warnings each pass through byte-identical to a412cf8.
  - QE property 1 in test/cli/contract-qe.test.ts stays green and unedited.

R3. Repeated `--profile`: the most restrictive value applies (Security/NFR S2). Files: src/cli/main.ts, test/cli/main.test.ts, docs/commands.md (the `--profile` row). One commit, about 10 lines of code.
- Chosen: most restrictive wins, NOT a refusal. Why this fits ADR-0007 and ADR-0026:
  - ADR-0007 already settles a profile conflict this way: "the effective profile is the most restrictive of this flag and the run's pinned profile". Repeats use the same rule, so every profile conflict has one rule.
  - ADR-0007's code table defines PROFILE_INVALID as "`--profile` is not `interactive` or `readonly` (M0)". Refusing two VALID values under that code would widen an ADR row, which is an Architect change and not a Tech Lead call. Most-restrictive changes no ADR, registry entry or code row, only CAP-006's own docs.
  - It closes S2. A prepended `--profile readonly` can no longer be loosened by a later flag, and a mutating command then stops visibly at PROFILE_DENIED in the ADR-0026 order (from CAP-007 on). The usage stage stays argv-only (ADR-0026 step 1).
  - The Architect may overrule this in favour of refusal. That needs the ADR-0007 PROFILE_INVALID row amended (or a new code). R3 then swaps to a refusal in the same file, with the same cases expecting PROFILE_INVALID. That needs no new move, no level change and no human stop beyond the Architect's ruling.
- Change, stage 4: collect every `profile` option token of the STRICT parse (parsed.tokens), in argv order.
  - Each value not in PROFILES is PROFILE_INVALID, field profile, with today's message: one error per distinct invalid value, in first-seen order. An empty value is already FLAG_VALUE_INVALID in stage 3.
  - With no invalid value, the profile is the most restrictive given value, by position in PROFILES. Order that constant from least to most restrictive and document it in a code comment: interactive, then readonly. M2 inserts `monitor` where its ADR places it.
  - No `--profile` still gives interactive.
- docs/commands.md, the `--profile` row: given more than once, the most restrictive value applies (readonly over interactive), the same rule ADR-0007 applies between the flag and a run's pinned profile. Every given value must be valid.
- G/W/T, in-process, main.test.ts. The test handler records args.profile.
  - `probe --profile readonly --profile interactive`: exit 0, profile readonly. This is the Security/NFR repro, which gives interactive at a412cf8.
  - `probe --profile interactive --profile readonly`: readonly.
  - `probe --profile=readonly --profile interactive` (mixed forms): readonly.
  - `probe --profile interactive --profile interactive`: interactive.
  - `probe --profile bogus --profile readonly --json`: exit 2, errors exactly [PROFILE_INVALID field profile] naming "bogus", handler not called. At a412cf8 the last value wins and hides it.
  - `probe --profile readonly --profile monitor --json`: PROFILE_INVALID (monitor is refused in M0).
  - `probe --as-of 2026-02-30 --profile x --profile readonly --json`: AS_OF_INVALID and PROFILE_INVALID together (one stage reports every fault, ADR-0026).
  - No regression: a single `--profile readonly` gives readonly; none gives interactive.
- The other repeated flags (`--book`, `--as-of`, command flags) keep last-wins, which Security/NFR accepted (owner: tech-lead). The step 2 plan's "Dropped: refusing repeated flags" still holds for them.

Gate (Workflow 05), once, on the final head after R0 to R3, starting from `rm -rf node_modules dist coverage`:
- npm ci, lint, typecheck, `npm test` (lines >= 80), build, check-licences, prettier on the changed files, and skip-integrity with N measured (expect 0).
- Record the results as observation notes (no gate stamp on this host). Include the step 2 plan's two PR evidence commands, the G1 repro output before and after, and the S2 repro output before and after.
- Self-fix budget 2.
- Test integrity: `git diff <final CAP-005 head> -- test` deletes 0 assertion lines.

## Scores (the fix: R0 to R3)
- F1 files touched = 1. 4 files: src/cli/main.ts, test/cli/main.test.ts, test/cli/contract.test.ts, docs/commands.md. R2 and R3 add no file, and R0 changes none.
- F2 spec completeness = 0. Every rule, file and G/W/T case is exact. Only the rebase target is still unwritten, and its command and 0-overlap fact are known.
- F3 risk surface = 2 (was 1). Tags: public interface (the envelope's as_of; the CommandSpec result contract) and SECURITY. R3 changes how the flag that selects the permission profile resolves: the NFR-04 readonly control from CAP-007 on. R2 is trust-boundary validation at the handler/CLI seam that Security/NFR required. Not test integrity: no shared helper or preload changes.
- F4 novelty = 1 (was 0). No runtime validator of a CliResult exists. R2 mixes known patterns:
  - canonical.ts's prototype test (src/core/model/canonical.ts isPlainObject, private);
  - parseFailure's `Object.hasOwn` lookup and internal() (src/cli/main.ts);
  - the strict-token scan of stage 3 (src/cli/main.ts), reused by R3;
  - a snapshot and rebuild step with no direct precedent in src/cli.
- F5 test burden = 2. Cross-layer: about 35 in-process cases in main.test.ts, plus the child-process 12-run determinism case through probe-bin.mjs. No new fixture.
- F6 blast radius = 2. run(), the envelope and the CommandSpec contract are the shared CLI contract that every command ticket from CAP-007 on uses. Callers of run( at a412cf8: src/cli/index.ts, test/cli/main.test.ts, test/cli/contract-qe.test.ts.
- Sum 8. Mapping rule 6 (8-12) gives senior. Rule 7 (F3 = 2, at least mid) holds. Not SPLIT_REQUIRED.
- The superseded note's argument for mid ("a small, exact fix") no longer holds. The fix now adds a security-tagged profile change and a validator with no direct precedent, on the shared contract. If the owner prefers mid, the owner answers no and names mid. A level the human names stands and counts toward no limit.

## N1 to N5 and the rest (routing unchanged except as noted)
- N3: rides along as R2, widened by S1.
- S2: rides along as R3.
- N1 and N2 are NOT in CAP-006, per Security/NFR.
  - They need ONE Architect ruling on canonical bytes (ADR-0002 rule 4; the enumerated escape set) BEFORE CAP-007 MERGES. CAP-007 starts persisting canonical JSON in the hash-chained ledger (ADR-0004).
  - The fix then lands in a later BA/PM ticket before CAP-017.
  - This corrects the superseded note's "recommended before CAP-016".
  - The Orchestrator routes that Architect question. It is not a CAP-006 task, and CAP-006 does not wait for it.
- N4: dropped (cosmetic).
- N5: CAP-004's CI matrix, and UNKNOWN - verify in CAP-006's gate notes until then.
- Security/NFR's accepted risks (stack traces on stderr; last-wins for non-profile flags) are owned by tech-lead and recorded here as accepted.
- QE's 8 deviation rulings stand. Deviation 2 is completed by R1.

## Order (unchanged: after CAP-001 and CAP-005 land; rebase once; one gate)
1. CAP-001 R1 lands (its owner-confirmed hand-off, the Architect's answer, the fix, and a re-review with no new block).
2. CAP-005 lands its fix: its escalation is confirmed, R0' rebases onto CAP-001, R5/R6 land, its gate runs and its QE re-review shows no new block. That head is "the final CAP-005 head".
3. The owner's yes on THIS note. It may be asked now, in parallel with steps 1 and 2. Both the yes and step 2 must hold before step 16 queues the senior engineer.
4. CAP-006 runs R0 (one rebase), then R1, R2 and R3, then the full gate once on the final head.
5. QE re-reviews CAP-006 (G1, R2, R3 and the rebase). Then the full Security/NFR review runs (step 13), checking S1 and S2 closed.
- Do not fix anything before the rebase. If CAP-001 or CAP-005 change again later, rebase CAP-006 the same way and re-run the full gate.

## Scope, dropped, floor (this fix)
- Scope: R0, R1, R2 (widened), R3.
- Dropped:
  - N1, N2 and N4 (routed above);
  - a discriminated-union CliResult;
  - refusing repeats of non-profile flags;
  - any change to canonicalJson, src/core/model, src/core/result.ts or src/core/codes.ts;
  - any edit to a CAP-001 or CAP-005 file;
  - a new error code.
- Floor, never cut:
  - QE's G1 repro is committed as a test.
  - A refusal with an accepted --as-of value depends on argv alone (NFR-01).
  - With --json, stdout is exactly one JSON document on every path, any malformed handler result included.
  - ok:false always carries at least one error.
  - Every emitted code is registered with the right kind.
  - The emitted command and as_of are the CLI's own.
  - run() never rejects on a handler result.
  - A given `--profile readonly` is never loosened by another `--profile`.
  - Every given `--profile` value is validated.
  - No existing test is edited, skipped or weakened.
  - The rebase changes no file outside CAP-006's 19.
  - No eslint-disable.

## For the Orchestrator (I did not edit the board, the ticket front matter, code or branches)
- CAP-006 stays in Blocked until the owner confirms THIS note.
  - After `Confirmed: yes` and the final CAP-005 head: Blocked -> Ready for Dev, and step 16 queues grugops-software-engineer-senior with ref cap-006.
  - If the owner names mid instead, queue grugops-software-engineer-mid. The tasks are unchanged.
- Ask the owner once (ask-once rule). If the superseded question was already put to the owner, this question replaces it. Show this note, QE verdict 20261128T000043Z-qe-e2e-observation-7027811d and Security/NFR read 20261128T001206Z-security-nfr-observation-6fc7d2c5. Ask exactly:
  "Re-plan CAP-006 at level senior (replacing the unconfirmed mid proposal; move count unchanged): after CAP-001 and CAP-005 land, rebase once, fix G1, add the widened handler-result guard Security/NFR asked for (S1), make a repeated --profile resolve to its most restrictive value (S2, the Architect may overrule), run one gate, then QE and Security/NFR — yes or no?"
  On no, the owner names another move or level.
- Separately, not part of this question: put Security/NFR's Architect questions 1 to 3 (N1/N2 canonical-bytes escaping) to the Architect before CAP-007 merges. Question 4 (S2 semantics) is answered here, subject to the Architect's overrule.
