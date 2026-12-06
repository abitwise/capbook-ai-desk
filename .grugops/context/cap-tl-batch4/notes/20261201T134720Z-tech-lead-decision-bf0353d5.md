---
id: 20261201T134720Z-tech-lead-decision-bf0353d5
kind: decision
by: tech-lead
at: 2026-12-01T13:47:20.906Z
verified_by: 
confidence: high
refs:
  - CAP-011
supersedes: 
seal: sha256:794632959518e92300b421f20a2ac41f3955ebfe3d0d60f340b405784582b186
---

Tech Lead re-confirmation, CAP-011, subtask cap-tl-batch4, 2026-12-01. Planned against local main 2f28161 (not pushed; batch 33), with `git show`/`git grep` only: no worktree, no probe, no suite. Inputs: BA/PM note a8468479 (gf-plan79), Architect note 56a0bd38 (gf-arch76), owner note dddb2ed5 (U1 option A), owner note d281df06 (part h), the earlier plan 8f1ed072 (context cap-011), ADR-0001 P4 row parts g and h (gf-arch73, gf-arch75, gf-arch80), ADR-0006 gf-arch73/gf-arch75 lines, ADR-0009 and ADR-0026 gf-arch76, NFR-15, CAP-103 engineer note 153ff06b (B5). This note confirms 8f1ed072 and updates it; where they differ, this note wins.

Result: level SENIOR, adapter `grugops-software-engineer-senior`. Sum 10 (F1 2, F2 1, F3 2, F4 1, F5 2, F6 2): F2 2 -> 1, as 8f1ed072 foresaw. Rules fired: 6 (sum 8-12), 7 (F3 = 2). Mapping 2 no longer fires: D1 to D3 are ruled. Not XL; one PR, 19 files. **Dispatchable: yes. Can start now: yes**, cut from local main 2f28161.

## Dependencies at 2f28161
| Dependency | On local main 2f28161? |
|---|---|
| CAP-010 (hard) | yes, batch 33 (In UAT). `readInstruments` master.ts:61 (P4 message :95-99; returns only `{id, sleeve}` :108-115); `checkRules` check.ts:71 (master read :76, D5 `SLEEVE_IN_USE` :126-138); `checkPolicyFile` check.ts:159 (returns on the first file fault, :164-165); `validatePolicy` commands.ts:80; `plan` :149 (byte check :169, P4 :177); `setPolicy` :226 (test-only `maxVersionBytes`/`parseWorkBudget`, :237). |
| CAP-012, CAP-057, CAP-055, CAP-075, CAP-093, CAP-094 | yes (unchanged since 569920f) |
| CAP-103 merge order (gf-plan69) | met: parts a to h on main since d643b50 (batch 32; part h e0e4f44, 5b671b9) |
Caveat (R1): CAP-010 and CAP-103 are In UAT on an unpushed main. If UAT sends either back, CAP-011 rebases on what merges.

## Part h and the criteria (15, 16, 18, 23)
Part h charges 30 for a block collection that is the whole content of a block indicator (50 under a pending `?`). A map in a list item (`- id: ...`) adds nothing; it is paid by its colon. So a writer entry with `exposures` pays +30 for the `exposures` map and +30 for each of the `sector`, `country` and `currency` maps: +120 with all three. A minimal 4-field entry, or one with only a `sleeve`, pays 0. `unknowns.yaml` entries are flat maps in a list: 0.
- B5 under h (note 153ff06b): the canonical minimal master stays 205676 entries, 13780292 bytes, count 144178891 (205677 entries count 144179592; budget 144179200). The JSON-flow figure, 105240 entries and 5998681 bytes (gf-arch73; h leaves it), is CAP-010 criterion 26's stand-in (`instrumentsOf`, test/helpers/policy.ts:77). It is not a shape this writer writes. CAP-011 fixtures are built with `stringifyBook` of entry objects, never with `instrumentsOf`.
- **Criterion 15: no number moves.** The byte check uses long-string entries with no exposure maps. The exact-16777216 exit-0 half must also pass check 3. Its built `unknowns.yaml` is measured and asserted at most 16777216 bytes before the run. The simplest way: give each entry a `sleeve` and the three exposure maps, so it has 0 unknowns (+120 each under h, counted by `parseWork`).
- **Criterion 16: the refusal halves do not move.** Book master of 205676 minimal entries plus a one-entry input: bytes under, count over, check 2. Over both: the check 1 message. **The exit-0 half moved (U1 and h):** a 205676-entry minimal master has 822704 gaps (ADR-0009: 151391260 bytes of unknowns), so it gets check 3, not exit 0. Its fixture is the largest gap-free master (`sleeve` plus three one-key exposure maps, +120 each under h). Its entry count is `UNKNOWN - verify`, solved at test time with the exported `stringifyBook` and `parseWork`. No criterion text must change, because the criterion names no shape. BA/PM may add "every entry gap-free" at a later touch (optional).
- **Criterion 18: the fixture must be a pair the writer can reach.** Under U1 a minimal master at the budget is unreachable. Fixture:
  - G minimal gap entries, where G is the largest whose `unknowns.yaml` (4G entries) is at most 16777216 bytes (about 22895; gf-arch76 measured 91580 entries, 16776707 bytes);
  - the rest gap-free entries (+120 each under h) up to the budget or 16777216 bytes, whichever binds first;
  - `unknowns.yaml` exactly the gaps of that master, both files built through the core writer.
  The one-entry input replaces one gap-free entry with a same-length `name`. So the full path runs (both reads, merge, checks 1 to 3, self-parse), and the dry run exits 0. The joint peak is `UNKNOWN - verify`, and this test measures it. A heap abort is an NFR-15 finding for the Architect, never a test edit.
- **Criterion 23: no number moves.** 24416 entries, a 1585708-byte master (minimal entries, no nests) and a 17500944-byte `unknowns.yaml` are byte figures. The flow input pays part g's close weight of 60, far under the budget (at most 110 points per byte).
- **Criterion 17 is dropped by its own condition.** CAP-010 put the case on main (master.ts:95-99; test/cli/policy-parse-work.test.ts:134, T5c). The engineer records that.

## Heavy-child tests
- One heavy file: `test/cli/instruments-heap.test.ts`. HEAVY_TEST_FILES (vitest.config.ts:8-21, 12 entries) gains it as its first entry, in code-unit order before `test/cli/parse-work-diff-qe.test.ts`. The guards (test/build/heavy-files.test.ts:44-50, heavy-files-qe.test.ts:85-92) compute the list from the sources, so no existing assertion moves.
- Children, on the policy-heap.test.ts pattern: `node --max-old-space-size=1536` on dist, a SIGKILL timer of 120 s each, and a test timeout above the sum of its children's timers. maxRSS and wall time are recorded, never asserted. Never skipped. The children:
  - criterion 15: dry run, apply, exact-bound dry run (3);
  - criterion 16: dry run, apply, over both, largest under the budget (4);
  - criterion 18: 1, the NFR-15 instruments evidence of record;
  - criterion 23: dry run, apply, under-bound dry run (3).
  That is 11 children. Build each fixture once per describe block, not per case.
- Light: criterion 22, including the 16777217-byte file (never decoded) and the P4 file (counted only, as the policy-parse-work.test.ts parseDocument spy does).
- No helper under test/ carries a heap flag (gf-arch73 rule 7, heavy-files-qe.test.ts). `test/helpers/instruments.ts` builds entries only.

## Scores
- F1 = 2, 19 files.
  - src and config (9): `src/core/instruments/set.ts` (new); `src/core/instruments/master.ts` (export the entry schema and a full-entry read; `readInstruments` keeps its messages byte-identical); `src/core/book/unknowns.ts` (new: the ADR-0009 reader table, schema, id, sync, bounded build); `src/core/policy/check.ts` (`checkRules` takes the merged master; `checkPolicyFile` reads both files and lists every file fault, positional first); `src/core/policy/commands.ts`; `src/cli/commands.ts`; `src/core/codes.ts`; `docs/commands.md`; `vitest.config.ts`.
  - tests (10): `test/core/codes.test.ts`, `test/cli/book.test.ts`, `test/cli/stderr-lines.test.ts`, `test/core/instruments/set.test.ts`, `test/core/book/unknowns.test.ts`, `test/cli/instruments-set.test.ts`, `test/cli/policy-instruments.test.ts`, `test/cli/instruments-heap.test.ts`, `test/helpers/instruments.ts`, and `test/core/instruments/master.test.ts` (additive, if the export changes).
- F2 = 1. D1 to D3 are ruled (ADR-0026 gf-arch76 checks 1 to 3, ADR-0009 gf-arch76 values, reader and bound, U1 A). The criteria are worded (gf-plan79). Files and Given/When/Then are known. The engineer's open choices (the bounded build, the fixture shapes) are named here.
- F3 = 2. Tags: data writes (`instruments.yaml`, `unknowns.yaml`, ledger, commit); security (CSV-sourced text, NFR-14 escaping, aliases, no input text in size refusals); public interface (a command, two flags, two codes); test integrity (registry and command-list pins).
- F4 = 1. Precedents: `setPolicy`/`plan` (gated dry run and apply, write checks), `readInstruments` (the unknowns reader), the `checkRules` cap. New mix: an upsert merge, an unknowns sync, and the seq read under the lock.
- F5 = 2. Cross-layer: core units, the in-process CLI, and built-CLI heavy children with 16 MiB fixtures.
- F6 = 2. Shared contracts: the code registry and docs table, DEFAULT_COMMANDS, CAP-010's `checkRules`/`checkPolicyFile`, and the two file formats CAP-017, CAP-020 and CAP-022 read.

## Check order (8f1ed072, re-confirmed, with gf-arch76 added)
1. Book reads, after step 2a and the config: `instruments.yaml`, then `unknowns.yaml` (ADR-0009 table; the master's parsed document is released first, only plain values kept), then the policy head.
2. On the input: the file read, the parse, the shape, per-entry faults, cross-entry faults, then the 200 cap.
3. Check 1 (bytes), then check 2 (`parseWork`).
4. Build `unknowns.yaml`, then check 3.
5. The self-parse of the built master.
6. `NO_CHANGE` last, decided on the master bytes. `SLEEVES_UNCHECKED` when there is no head.
- Seq (ADR-0009 "Seq source"): the apply's build reads the last ledger `seq` under the lock and adds 1. `Build` (writer.ts:81) receives only the config, so the build calls `readLedger`. `writeChangeSet` reads it again (writer.ts:221). That cost is accepted; no change to the writer's signature.
- Bounded unknowns build (NFR-15 floor, recommended): stop building once the running length passes `VERSION_FILE_MAX_BYTES`; check 3 gives the same verdict. On accept, the bytes must equal `stringifyBook` of the whole list. Built whole, the reachable worst case is about 34 MB: 16 MiB of existing gaps plus 17.5 MB from a 1 MiB input.
- `SLEEVE_IN_USE` on the merged master (ADR-0026 C4, this plan's reading): an entry from the draft names the `--instruments` argument and its draft index `[i].sleeve`; an entry carried from the book names `instruments.yaml` and its master index. The engineer may deviate and records why.

## Dev tasks (red first; details in 8f1ed072 T0 to T8, updated here)
- T0. Branch `grugops/ticket-to-pr-CAP-011` from local main 2f28161. Re-measure the owner lines with `git show`/`grep -n`.
- T1. Registry: `SLEEVE_UNKNOWN` (error, 2) and `SLEEVES_UNCHECKED` (warning). Docs: two codes rows. The `VERSION_TOO_LARGE` Commands cell keeps its start and gains `instruments set`. The `FILE_MODIFIED`/`FILE_MISSING` rows gain `unknowns.yaml`. A `### instruments set` section holds the three messages and hints. `--instruments` goes in the policy section.
- T2. Merge and validation (core): criteria 1, 4 and 10 at the core level, and the step order on a mixed fixture.
- T3. Unknowns (core): criteria 2, 3, 19, 20 and 21 (run null vs a run id: equal bytes); the reader table (criterion 22 at the core level); the bounded build; check 3 with an injected small bound.
- T4. Write checks 1 and 2 (core), with injected bounds as in `setPolicy`'s opts: the byte message first, exactly the bound accepted, nothing written, no id or name in the result.
- T5. CLI `instruments set` (`test/cli/instruments-set.test.ts`): criteria 1, 2, 3, 4, 6, 8 (first half), 9, 10, 13, 14, 19, 20 and 22. Also `readonly` gives `PROFILE_DENIED`, and a missing approval is refused. Every refusal asserts hashes, the ledger count and HEAD unchanged.
- T6. Policy `--instruments` (`test/cli/policy-instruments.test.ts`): criteria 5, 7, 8 (second half), 11, 12 and 14 (validate half).
- T7. The heavy file and HEAVY_TEST_FILES (above): criteria 15, 16, 18 and 23.
- T8. Gates: lint, typecheck, build, `npm test`, the gate-form run with the skip guard and the registry check. Run a full suite only when no other full suite runs on the host. The engineer note records the base SHA, the red counts, the check order as built, and the NFR-15 figures (joint peak).

## Owner items at 2f28161 (existing assertions that move)
- `test/core/codes.test.ts`:
  - :147 the `it(` title gains the CAP-011 group;
  - :157 `toHaveLength(64)` -> 66;
  - :158-171 the sorted union gains the CAP-011 array (an additive `const CAP011` beside it is not an assertion);
  - :294-300 the `warnings` `toEqual` gains `SLEEVES_UNCHECKED` at its CODES position.
  The `VERSION_TOO_LARGE` pins :234-252 do not move (ADR-0026 gf-arch76).
- `test/cli/book.test.ts`:
  - :155-170 the DEFAULT_COMMANDS projection gains `["instruments set", true, [true, false]]` (registered after `policySetCommand`, cli/commands.ts:391-399);
  - :212-217 the `mutates` names gain `"instruments set"` before `"test write"`.
- Not owner items:
  - `test/cli/stderr-lines.test.ts:96` `rows` gains an `"instruments set"` key. The loop at :127-140 throws without it, so it is an additive row.
  - HEAVY_TEST_FILES gains one entry.
- No refusal changes beyond the ADR rulings. Any other line that moves goes to the owner by name.

## Dropped, floor, risks
- Dropped: delete; look-through; `--run` recording (CAP-050) and the CLI half of criterion 21 (CAP-051); a second sleeve check; a new reader, cap constant or code; a parse-work check on `unknowns.yaml` (gf-arch76); a change to the writer's `Build` signature for the seq; criterion 17 (its condition is met).
- Floor: NFR-10, NFR-14, NFR-04, the approval gate, write checks 1 to 3, determinism (`byCodeUnit`, byte-identical stdout), no skip/todo/only/retry, non-root.
- R1: UAT on CAP-010/CAP-103 (above).
- R2: the criterion 18 joint peak is `UNKNOWN - verify`.
- R3: CI wall time. 11 heavy children against the 45-minute gates job; two ubuntu legs timed out on B2 at d643b50.
- R4: CAP-021 edits the same files (master.ts, codes.ts, cli/commands.ts, docs, codes.test.ts :147/:157/:158-171, book.test.ts :155-170/:212-217). Merge CAP-011 first; CAP-021 rebases and re-measures.
