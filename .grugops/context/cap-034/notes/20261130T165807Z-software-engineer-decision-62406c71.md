---
id: 20261130T165807Z-software-engineer-decision-62406c71
kind: decision
by: software-engineer
at: 2026-11-30T16:58:07.958Z
verified_by: 
confidence: high
refs:
  - CAP-034
  - ADR-0021
  - ADR-0024
  - FEAT-007
supersedes: 
seal: sha256:d53b7c2ef1bfd76effa78f38a22f40f03f2fe4c79d15587ed89eb8fd97afc062
---

# cap-034-fix: QE gaps G1-G5 and G8 fixed on grugops/ticket-to-pr-CAP-034 at b6d227d

Branch `grugops/ticket-to-pr-CAP-034`, from 6d5996c: 47f103e (tests, G5), b6d227d (kit prose). Only kit/roles/{desk-lead,bookkeeper,strategist,portfolio-analyst}.md and test/kit/role-files.test.ts changed. Not pushed. Fixes the gaps in QE note 20261130T165231Z-qe-e2e-decision-4052f0c7.

## Decisions
- G1 (MEDIUM): desk-lead section 5 step 3. Each gated apply is the recorded dry run's exact command line: same file, every flag unchanged (`--account`, `--source`, each `--map`, `--as-of`, `--kind`, `--role`, `--run`). Changes: remove `--dry-run`; add `--approval-file`; add `--expect-head <data.head of that dry run>` for `positions import` and `positions add`; remove `--instruments` for `policy set`, because the apply refuses it with `FLAG_NOT_APPLICABLE` (ADR-0021 rule 1). The rule follows from ADR-0021 rule 5 and ADR-0025 rule 1 (match by content hash). Applied to all five gated applies. The Bookkeeper and the Strategist return each proposal's exact dry-run line (in the procedure and the template). A returned line that is not that item's own `capdesk` command with `--dry-run` is not run; it goes back to the role. Section 3 return line and section 5 step 4 ("the drafting role", was "the Bookkeeper") are updated to match.
- G2: bookkeeper section 2. The instrument proposal goes back to the Desk Lead for its own Compliance verdict, owner gate and apply. The import dry run is re-run only after that apply (ADR-0021 update sequence).
- G3: desk-lead section 2 step 4. A `run start` refused with `OUT_OF_BAND_PENDING` follows section 7, then runs `capdesk run start` again (then `RUN_OPEN`, step 3). Section 7 step 4: "Resume once the scan is clean. Mid-run, resume the same run at the step that was refused; never abandon a run for a pending edit. If the refused step was `run start`, start again as section 2 step 4 says." The new-session paragraph points to section 2 for both codes.
- G4: portfolio-analyst step 1 now reads "run `capdesk show <record>` for the record listed there".
- G8 (FEAT-007 spawn-failure row): desk-lead section 3 offers a retry in the same run and mode, or `run abandon` and a new run. The abandon happens only when the owner's own message chooses it, and it is reported in the closing message. `run abandon` is otherwise still limited to `RUN_OPEN` at section 2, and section 7 still forbids abandoning for a pending edit.
- G5: seven new tests in role-files.test.ts: alias, tag at the lexer, duplicate key and merge key at parseBook, non-kebab name, non-string list entry, and the unusedCommands word boundary. Every existing case is unchanged. Each mutant was run and then restored. All were killed: alias line removed, tag line removed, parseBook return removed (both cases fail), `!NAME.test` removed, `.every(string)` removed, `(?![\w-])` removed, narrowed to `(?![\w])`, or narrowed to `(?![-])`.

## Checks
- Criterion 8 still holds. No new sentence acts on strategy.md, imports, web or tool output. The apply line comes from a role's own dry run, and the Desk Lead checks it before running it.
- `core_commands` still equals the `capdesk <cmd>` set in each body (reverse check, all five roles).
- The charter is unchanged at 4221 bytes.
- Gate at b6d227d: npm ci 0, lint 0, typecheck 0, build 0. vitest with coverage: 221 files, 5310 passed, 0 failed, 0 skipped, 0 todo, lines 98.95%. check-licences ok; skip-integrity "No findings.".

Not checked: a dry run with no explicit `--as-of` defaults to today. An apply on a later day then builds other bytes and gets `VERDICT_REQUIRED`, which the re-run loop handles. The kit does not require an explicit `--as-of`.
