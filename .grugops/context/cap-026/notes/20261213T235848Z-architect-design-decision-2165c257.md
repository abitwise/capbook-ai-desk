---
id: 20261213T235848Z-architect-design-decision-2165c257
kind: decision
by: architect-design
at: 2026-12-13T23:58:48.750Z
verified_by: 
confidence: high
refs:
  - CAP-026
  - CAP-025
  - CAP-027
  - CAP-028
  - CAP-029
  - ADR-0032
  - ADR-0006
  - ADR-0007
  - ADR-0008
  - ADR-0021
  - ADR-0022
  - ADR-0026
  - ADR-0030
  - FR-05
  - NFR-01
  - NFR-03
  - NFR-07
  - NFR-10
  - NFR-14
  - cap026-arch2
  - 012d80eb
  - 54a834bc
  - 4e367a7d
  - fc850568
supersedes: 
seal: sha256:80131a10d4f486e77f62a32d87e4052b4f04a1c893a9c7dff9b0bb9b41c7dd6d
---

# Architect/Design rulings for CAP-026 D-26-2 to D-26-5 (task cap026-arch2)

Routing 012d80eb, Tech Lead plan 54a834bc, owner delegation 4e367a7d. Recorded as the new ADR-0032 (`memory-bank/50-decisions/ADR-0032-context-pack-records-and-show.md`), with pointer lines in the Status of ADR-0006, ADR-0007, ADR-0008, ADR-0022 and ADR-0026. No accepted text is edited, no new error code is added and nothing was run. Read at grugops/planning (code as on main 0d40c24b): `src/core/run/{manifest,commands}.ts`, `src/cli/commands.ts` (CommandSpec), `src/core/codes.ts`, `src/core/book/versions.ts` (REF shape), and `kit/roles/portfolio-analyst.md`.

## D-26-2: `show <record>` (ADR-0032 decisions 1 and 2), applied
- Record = `<kind>:<arg>@<hash16>`. The builder declares the kind and argument for each non-required section, and kinds are unique across builders. `<arg>` is `[A-Za-z0-9._/-]{1,96}` with no empty, `.` or `..` segment, plus the kind's own form. `<hash16>` is the first 16 hex digits of the SHA-256 of the section's bytes. A record is ASCII with no escape-set member and at most 146 bytes.
- `show` builds the section again with the kind's resolver (the builder's own render) at `--as-of`. It prints the section only when the hash16 matches, so the output is exactly the bytes the pack left out, or a refusal. Text: the bytes. JSON: `data {record, id, bytes, section}`.
- It is a read: no lock, no write, `readonly` allowed, no `--run`, no flags of its own.
- Order: the read order (NOT_A_BOOK, scan to warnings[], config), then:
  1. `REF_MALFORMED` (form);
  2. `REF_KIND_UNKNOWN`;
  3. `REF_MALFORMED` (the kind's argument form);
  4. the resolver's read faults;
  5. `REF_NOT_FOUND` (nothing found, or other bytes).
- Each is 1 error, exit 2, `field: record`, `data.record`, fixed message and hint (gf-arch22 shape). No path is built before checks 1 and 3.
- No kind is registered in CAP-026, so on main every well-formed record gives REF_KIND_UNKNOWN until CAP-027 to CAP-029 register theirs.
- The `## Omitted` text is written by the engine only, has no marker and comes last: ``- <section-id> (<bytes> bytes): `capdesk show '<record>' --as-of <as_of>` `` per skipped section in fill order, or `Nothing was omitted.`. No argv text is in a line. The manifest `omitted` holds the section ids in that order.
- Rejected:
  - reading the stored pack, because a pack cannot name itself;
  - storing the omitted sections;
  - repeating the context inputs as flags, which makes lines unbounded and puts argv in them;
  - printing the raw book record;
  - the ADR-0022 token form;
  - no hash in the record (FR-05).

## D-26-3: Omitted vs the budget (ADR-0032 decision 3), applied
- The reserve stays a fixed 1024 bytes.
- PACK_REQUIRED_OVER_BUDGET applies when front matter + 1024 + required sections exceed the budget. `data` holds {budget_bytes, required_bytes}.
- The fill places a non-required section when placed + section <= budget - 1024.
- The Omitted text is at most 1024 bytes. The list is bounded per builder: each builder ticket tests that it fits with every non-required section skipped.
- An engine guard backs this: INTERNAL_ERROR, exit 1, message `the core built a context pack that breaks its own rules`, nothing printed or written. It fires on an Omitted text over 1024, an id, kind or argument outside its form, or a repeated section id or kind.
- Rejected: counting the real size while filling, which needs a second pass and is no longer a fixed reserve. Also rejected: cutting the list.

## D-26-4: a second `context --run` for one role (ADR-0032 decision 4)
- **4a, applied:** when the role's latest roles[] entry already holds the built id, it is a no-op: exit 0, same data, no file, no ledger entry, manifest byte-identical. All checks before the build still run.
- **4b, DRAFTED FOR THE OWNER (owner item D-26-4b), not applied.** Question for the owner: "When one role gets a different context pack a second time in the same run (for example the Compliance Checker at setup gate 1, after a FAIL revision, and at gate 2), keep every pack or overwrite?"
  - **K (Architect recommends):** every pack is kept at `runs/<id>/packs/<role>-<id16>.md`, each with its own roles[] entry. `context --run` returns `data.path`. This changes the pack path in ADR-0006 (layout), ADR-0008 (Storage) and ADR-0007 (context output line).
  - **O:** overwrite `runs/<id>/packs/<role>.md`, append a roles[] entry, and the earlier bytes stay only in git history.
  - Why K: ADR-0021 rule 2 treats packs as immutable, content-addressed run records. Under O, a gate-1 verdict's `context_pack` bytes leave the working tree at the next review (FR-05, NFR-03).
  - Reply form: "D-26-4b K" or "D-26-4b O".
  - Refusing a second pack is rejected, because ADR-0021 needs several Compliance packs per run.

## D-26-5: `subject` (ADR-0032 decision 5), applied
- The front-matter `subject` is always a YAML list of strings: `[]` with no `--subject`, else the values sorted with byCodeUnit and exact repeats removed. The builder gets the same list, so argv order does not change the pack.
- Step 1 (argv only, as `--harness`): a value that is not well-formed gives FLAG_VALUE_INVALID, `field: subject`, message `--subject must be well-formed Unicode text`.
- The engine reads no value.
- G10, the stored-artifact-path subject form, is not ruled: it moves to CAP-027's design pass. A same-run rule like ADR-0025 would conflict with CAP-027 criterion 12, which uses no `--run`.
- Implementation note for the Tech Lead: `CommandArgs.flags` has no `string[]` today. Use parseArgs `multiple: true` (which widens the type) or read the tokens as the approval does. That is the Tech Lead's call.

## Applied to planning files
- **CAP-026:**
  - scope sub-bullets under the `show` bullet;
  - criterion 2 pinned (exact line, `Nothing was omitted.`, at most 1024 bytes, manifest order);
  - criterion 3 gains data keys and the sum;
  - new criteria 19 (show), 20 (guard), 21 (no-op) and 22 (subject);
  - an open owner-item line for D-26-4b;
  - Readiness entry, Trace line and Board note.
- **CAP-027:** a Board note (records and two tests per builder, the subject list, the G10 path form open, the kit line `portfolio-analyst.md:29` follow-up). No column or criterion change.

## NFR impact (no new NFR, owners unchanged)
- NFR-07 (qe-e2e): decision 3.
- NFR-01: decisions 1 and 5.
- NFR-03 (tech-lead): decision 4.
- NFR-10: show and the no-op write nothing.
- NFR-14: the record grammar, no argv text in lines or messages, and the subject step 1 check.

## Test strategy
- Criteria 19 to 22 with test builders and an injected registry.
- Builder tickets: for each non-required section, a test that `show` gives the pack bytes and a test of the worst-case Omitted list.

## Open questions
D-26-4b (owner). G10 path subject (CAP-027).

## Split view (recommend; BA/PM decides)
**Recommend the split now.**
- The run half needs none of D-26-2 to D-26-5:
  - T1 `RUN_NOT_OPEN` only (codes and docs, E-1 count 79 to 80);
  - T2, the open-run check, at library level;
  - T3, S24-1 in checkedWrite;
  - T4, `--harness`;
  - criteria 15 (RUN_NOT_OPEN), 17 and 18, and the library forms of 13 and 14.
- The pack half now also waits on owner item D-26-4b. Ready for Dev is full (6/6) anyway.
- Splitting lets the run half be planned and dispatched as soon as a slot frees, and unblocks CAP-025, which needs only that half.
- BA/PM should restate that S24-1 (fc850568) binds the run-half ticket, which merges before CAP-025. CAP-025 then depends on the run-half ticket.
- The pack half keeps PACK_REQUIRED_OVER_BUDGET (E-1 80 to 81), T5 to T8, the CLI forms of 13 and 14, criteria 1 to 12, 16 and 19 to 22. The run-heap lock run (S24-1 cost) goes with the run half.
- Keep `show` in the pack half: it shares the section render and registry with the engine.

## Column
CAP-026 stays **In Design** (owner item D-26-4b). After the owner answers, BA/PM cuts the 4b criterion, the Tech Lead re-scores (F2 drops to 1) and the ticket moves on.
