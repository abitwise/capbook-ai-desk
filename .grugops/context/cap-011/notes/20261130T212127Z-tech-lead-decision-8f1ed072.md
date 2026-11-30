---
id: 20261130T212127Z-tech-lead-decision-8f1ed072
kind: decision
by: tech-lead
at: 2026-11-30T21:21:27.357Z
verified_by: 
confidence: high
refs:
  - CAP-011
  - ADR-0009
  - ADR-0006
  - ADR-0026
  - NFR-15
  - NFR-10
  - NFR-14
supersedes: 
seal: sha256:10f49764a9f6b1aeec2aba3f96c379b9b279b6780cef483b6379ab6500295845
---

Tech Lead plan, CAP-011, subtask cap-tl-batch1, 2026-11-30. Planned against origin/main 569920f, local main 102e203 and the CAP-010 branch head 6892f04 (`grugops/ticket-to-pr-CAP-010`), with `git show`/`git grep` only (no worktree, no probe, no suite, no YAML parse). Inputs: ADR-0009; ADR-0006 "instruments.yaml" and "The book's instruments.yaml, the bound" (gf-arch42, gf-arch50 line, gf-arch57 measurement) and "unknowns.yaml"; ADR-0026 VERSION_TOO_LARGE row and section (gf-arch39, gf-arch50), gf-arch25 C5; ADR-0007 Output (gf-arch18, gf-arch42 cut line); ADR-0001 rows "YAML aliases", "YAML parse work (P4)", "Heavy-child test harness" (gf-arch72); ADR-0002 rule 4; gf-plan69 merge order (CAP-103).

Result: level SENIOR, adapter `grugops-software-engineer-senior`. Sum 11. Rules fired: **mapping 2 (F2 = 2): not dispatchable** until the design items D1 to D3 below are ruled; mapping 6 (sum 8-12); 7 (F3 = 2). Not XL; one PR (about 15 files; CAP-010 was 43). After D1 to D3 are ruled, F2 becomes 1 and the sum 10: still senior. **Can start now: NO** (two reasons, below).

## Dependencies against origin/main 569920f
| Dependency | Kind | On origin/main 569920f? |
|---|---|---|
| CAP-010 (policy validate/set, `readInstruments`, `SLEEVE_IN_USE`, instrument schema) | hard | **NO.** Ready for UAT; branch head 6892f04 is 22 commits ahead of and 43 behind 569920f (merge base 3b1fe93); not on local main 102e203 either. `src/core/instruments/master.ts` and `src/core/policy/*` exist only on that branch. |
| CAP-012 (approval on gated writes) | hard | yes, 29b974f (batch 7) |
| CAP-057 (`readInputFile`, `INPUT_FILE_*`) | hard | yes, 1c360d5 (batch 3) |
| CAP-055 (`stringifyBook` escaping) | hard | yes, 1943397 (batch 2) |
| CAP-075 (aliases refused in `parseBook`) | hard, before pull | yes, ca872fe (batch 22) |
| CAP-093 (R2 + K2) | hard, before merge | yes, 3090f38 (batch 24) |
| CAP-094 (`parseWork`, `PARSE_WORK_MAX` at src/core/model/yaml.ts:69/:85) | hard, before pull | yes, 2dc8f40 (batch 27) |
| CAP-066 (`CHECK_ERRORS_MAX` = 200, src/core/book/config.ts:15) | implicit (cap) | yes |
| `NO_CHANGE` (warning) and `VERSION_TOO_LARGE` registered | implicit | yes (src/core/codes.ts:64, :77) |
| CAP-103 (P4b Part A on local main) | merge order (gf-plan69) | **NO.** In Review; QE re-check FAIL G5-QE (3f6a0b6), Architect gf-arch75 open. Development may run before it; the merge may not. |

## Why it cannot start now
1. **CAP-010 is not on any main.** CAP-011 extends CAP-010's commands (`policy validate`/`policy set` gain `--instruments`), its `SLEEVE_IN_USE` check (applied to the merged master, "no second sleeve check"), its master reader and its instrument schema. Cutting from the CAP-010 branch would stack on code still in UAT that has known merge-forward conflicts (CAP-105 Tech Lead note 010f393f: docs:282, commands.test.ts:132). Recommendation: cut from local main after CAP-010 merges there.
2. **Three design items are open (F2 = 2).** They need Architect lines (ADR-0026/ADR-0006) before development; they can be ruled now, in parallel with CAP-010's UAT.
   - **D1, the write-check code (criteria 15, 16).** The ticket and ADR-0006 gf-arch50 leave the code to this plan, but every candidate needs an ADR-0026 line: `VERSION_TOO_LARGE`'s row names its emitters ("every command that writes a stored version") and fixes its messages and its hint ("a version holds every account's rows, or the whole policy; ..."), none of which fits `instruments set`; a new code needs a row by rule. **Recommendation:** reuse `VERSION_TOO_LARGE` (same shape: exactly one error, exit 2, no `file`/`line`/`field`/`data`; same order: after the input checks, on the built bytes, before the self-parse and `NO_CHANGE`), with the messages `the new instrument master would be larger than 16777216 bytes` (built from `VERSION_FILE_MAX_BYTES`) and `the new instrument master would need more parse work than the read limit allows` (ADR-0006 gf-arch50, verbatim), and the hint `the instrument master holds every instrument; the limit is 16777216 bytes (16 MiB)`. The Architect amends the row (emitters, messages, hint) or names a new code. Reuse keeps the codes.test.ts count unchanged for this code, and the existing `VERSION_TOO_LARGE` pins (codes.test.ts:234-251 at 6892f04: the docs hint line `toContain` and the commands cell `^every command that writes a stored version`) hold if the docs keep that line and that cell start.
   - **D2, the unknown entry's values.** ADR-0006 defines `unknowns.yaml` as `{id, subject, field, reason, raised_in, first_seen}`, `id` = first 16 hex of SHA-256 of `subject + "\n" + field`, sorted by `id`. No ADR or ticket gives `reason`, `raised_in` or `first_seen` for the unknowns `instruments set` adds (sleeve, `exposures.sector|country|currency`), and `instruments set` has no run and no `--as-of`; the core never reads the clock. CAP-011 is the first writer of `unknowns.yaml` (init writes `[]`, src/core/book/init.ts:57); no reader, schema or read bound exists on main.
   - **D3, the `unknowns.yaml` size (NFR-15, NFR-10).** Each instrument without a sleeve and without exposure maps adds up to 4 unknowns. Estimate (not measured, `UNKNOWN - verify`): a 1 MiB input of minimal entries (about 45 bytes each, about 23000 entries) adds about 93000 unknowns, about 180 bytes each in the canonical block form, so about 17 MB of `unknowns.yaml` from one command; a master at the gf-arch57 bound of minimal entries (205676) implies about 820000 unknowns (about 150 MB). No read bound, write cap or parse-work rule covers `unknowns.yaml`, and criterion 18's "largest master in the shape it writes" does not cover its companion file. The Architect rules the bound and its refusal (or an entry cap), as gf-arch42/gf-arch50 did for the master.
   - Route: one Architect subtask for D1 to D3 (the Orchestrator's call); then BA/PM words any criterion change (D2 values, D3 refusal case).

## Scores
- F1 files = 2. About 15: src `src/core/instruments/set.ts` (new), `src/core/instruments/master.ts` (CAP-010's; export the entry check for reuse), `src/core/book/unknowns.ts` (new, per D2/D3), `src/core/policy/check.ts`, `src/core/policy/commands.ts`, `src/cli/commands.ts`, `src/core/codes.ts`, `docs/commands.md`; tests `test/core/codes.test.ts` (existing), `test/core/instruments/set.test.ts`, `test/core/book/unknowns.test.ts`, `test/cli/instruments-set.test.ts`, `test/cli/policy-instruments.test.ts`, `test/cli/instruments-heap.test.ts` (heavy), `test/helpers/instruments.ts`; plus CAP-103's heavy-list file if CAP-103 is on main.
- F2 spec = 2. D1 to D3 open (above).
- F3 risk = 2. Tags: data writes (instruments.yaml, unknowns.yaml, ledger, commit); security (CSV-sourced untrusted text, NFR-14, aliases, escaping, no id or name in a size refusal); public interface (a new command and flags, codes); test integrity (codes.test.ts registry pins).
- F4 novelty = 1. Precedents: CAP-010 `setPolicy` (src/core/policy/commands.ts:226 at 6892f04; injected `maxVersionBytes`, :240) and `validatePolicy`; `storeScopedVersion`'s write cap + P4 check; CAP-010 `readInstruments` (master.ts:61); `readInputFile` (src/core/book/input-file.ts); config.ts:136-140 cap. New mix: an upsert merge plus an unknowns sync.
- F5 tests = 2. Cross-layer: core units, built-CLI children, a heavy `--max-old-space-size=1536` child (NFR-15 evidence), test-time fixtures of up to 16 MiB.
- F6 blast = 2. Shared contract: the code registry and docs table; CAP-010's policy check gains the merged-master input; `instruments.yaml` and `unknowns.yaml` are read by CAP-017, CAP-020, CAP-022 later.
- Sum 11 -> senior; mapping 2 fired.

## Scope, dropped, floor
- Scope: the ticket's Scope and criteria 1 to 18; criterion 17 applies only if CAP-010's master read P4 case is not on main at pull (CAP-010 6892f04 has it, master.ts:97 "the instrument master needs more parse work than the limit allows"; the engineer checks for its test with `git grep` at the base and drops 17 if present, recording why).
- Dropped: delete; look-through (M4); `--run` recording and `data.proposal` (CAP-050); a second sleeve check (CAP-010's is reused); a new reader, a new YAML pass or a second cap constant or literal; a versioned master series (ADR-0009 Alternatives); full-file replace; a joint `policy set --instruments` apply (`FLAG_NOT_APPLICABLE`).
- Floor: NFR-10 (every refusal exit 2, 0 bytes changed: file hashes, ledger count, git HEAD, no temp file); NFR-14 (escaping via `stringifyBook`, aliases refused, no input text in size refusals, field segments cut at 64 code points per ADR-0026 C3); NFR-04 (`readonly` gives `PROFILE_DENIED`); approval gate; the write never exceeds 16777216 bytes or `PARSE_WORK_MAX`; determinism (sorted by `id` with `byCodeUnit`, byte-identical stdout); no skip, todo, only, runIf, skipIf or retry; non-root.

## The check order of `instruments set` (group 5; criterion 10 asserts it)
Book reads first (after the out-of-band scan and the config check of the guarded writer): `instruments.yaml` through `readInstruments` (a fault is the sole error, `FILE_MODIFIED`/`FILE_MISSING`, `file: instruments.yaml`, as ADR-0026 gf-arch25 C5), and the policy head (CAP-010's head read). Then, on the input:
1. the file read (`INPUT_FILE_*`; the sole error, `data.errors_total` 1);
2. the parse (`parseBook`: `YAML_MALFORMED` incl. aliases, duplicate keys, K2, P4 on the input; the sole error);
3. the shape: a YAML list (one error otherwise);
4. per entry, in file order i = 0..n-1: schema faults in the ADR-0006 key order (`id`, `name`, `type`, `currency`, `sleeve`, `isin`, `symbol`, `exchange`, `exposures.sector`, `exposures.country`, `exposures.currency`), then unknown keys sorted by `byCodeUnit`; `field` is `[i].<key>`;
5. cross-entry, in file order: a duplicate `id` inside the file (at the later index), an `isin` equal to another entry's in the merged master (at the input index), an exposure map not summing to 1 within 1e-9, then `SLEEVE_UNKNOWN` at `[i].sleeve` when a policy head exists;
6. the cap: the first `CHECK_ERRORS_MAX` (200) in that order, `data.errors_total` = all found; text mode adds `  shown: 200 of <N> errors; fix these and run the command again to see the rest.` after the last error line;
7. the write check (D1): byte length of the `stringifyBook` master > `VERSION_FILE_MAX_BYTES`, then `parseWork` > `PARSE_WORK_MAX` (imported, never a literal);
8. the self-parse of the built master;
9. `NO_CHANGE` last (warning, exit 0, nothing written). Without a policy head and with no error: the `SLEEVES_UNCHECKED` warning.
Every error points at the input entry (`file` = the argument as given); carried-forward entries were valid when read. The engineer may deviate and records why.

## Dev tasks (red first; start only after CAP-010 is on local main and D1-D3 are ruled)
- T0. Branch `grugops/ticket-to-pr-CAP-011` from local main; record the SHA. Re-measure the owner lines (below) at the base with `git show`/`grep -n`.
- T1. Registry (red): `test/core/codes.test.ts` expectations for `SLEEVE_UNKNOWN` (error, 2), `SLEEVES_UNCHECKED` (warning, null) and D1's ruling; then `src/core/codes.ts` and the `docs/commands.md` codes table rows and the new `### instruments set` section, plus `--instruments` in the `policy validate`/`policy set` sections.
- T2. Merge and validation (red): `test/core/instruments/set.test.ts`. Given a master and an input, When merged, Then: a new id is added in sorted order and every other entry is byte-identical (crit 1, core half); an existing id is replaced whole; duplicate id in the file, isin clash, exposure sum, unknown key, the exact order of step 4-5 on a mixed fixture, 300 `type: x` entries give 200 errors and `errors_total` 300 (crit 10, core half); with a head a foreign sleeve is `SLEEVE_UNKNOWN` (crit 4 core half), without a head the warning. Then `src/core/instruments/set.ts`, reusing CAP-010's entry check.
- T3. Unknowns sync (red, per D2/D3): `test/core/book/unknowns.test.ts`. Given no sleeve, Then exactly 1 `instrument:<id>`/`sleeve` entry with id = first 16 hex of SHA-256(subject + "\n" + field); Given the sleeve later, Then it is gone; Given no `exposures.sector`, Then 1 entry; the file stays sorted by `id`; D3's bound refuses as ruled. Then `src/core/book/unknowns.ts`.
- T4. Write check (red): core tests with an injected small bound (as CAP-010's `maxVersionBytes`), byte case, P4 case, both (byte message first), exactly at the bound accepted (the plan's answer to "whether exactly 16777216 bytes is accepted": yes, refuse only above, as `VERSION_TOO_LARGE` does); nothing written; no id or name in the result.
- T5. The command (red): `test/cli/instruments-set.test.ts` through the built CLI (child-spawning tests declare `{ timeout: 30_000 }`): crit 1, 2, 3, 4, 6, 8 (first half), 9 (U+202E, U+200B, U+0085, `NO` quoted; if the schema refuses a U+200B country key, assert that refusal, per the ticket), 10 (JSON and text cut line, byte-identical stdout twice), 13, 14 (both forms), `readonly` -> `PROFILE_DENIED`, a missing approval refused; every refusal asserts file hashes, ledger count and HEAD unchanged. Then the `instruments set` CommandSpec in `src/cli/commands.ts` (interactive only, gated, `--dry-run`, opens the book).
- T6. Policy `--instruments` (red): `test/cli/policy-instruments.test.ts`: crit 5, 7 (`FLAG_NOT_APPLICABLE` without `--dry-run`), 8 (second half, two file faults, positional first), 11, 12, 14 (policy validate half). Then `src/core/policy/commands.ts` and `check.ts`: the merged master feeds CAP-010's `SLEEVE_IN_USE` check; no second check.
- T7. Heavy file (red): `test/cli/instruments-heap.test.ts`, added to the heavy list (ADR-0001 gf-arch72 rule (1)-(3); the guard requires it once CAP-103 is on main). Children `node --max-old-space-size=1536` on the built CLI, SIGKILL safety timer 120 s each, the test timeout above the sum of its children's timers; masters built at test time through the core writer, never committed; lengths and counts computed with the exported `stringifyBook`/`parseWork` and asserted before the run. Crit 15 (merged > 16777216 bytes from an input <= 1 MiB on a master near the bound with long strings, under the budget), crit 16 (merged <= 16 MiB, count > budget: a minimal-entry master near 13780292 bytes plus a small input; both-over gives the byte message; the largest under-budget master's dry run exits 0), crit 18 (largest accepted master, one-entry dry run, normal exit, maxRSS and wall recorded, never asserted). Crit 15 and 16 children also count as NFR-15 evidence; 18 is the evidence of record. Never skipped.
- T8. Gates: lint, typecheck, build, `npm test`, the AGENTS.md gate-form run with the skip guard and the registry check; full suites only when no other full suite runs on the host (the CAP-108 lock, when announced). Engineer note: base SHA, red counts, the final check order, the NFR-15 figures, D1-D3 as built.
- Merge gate: not before CAP-103 (Part A at least) is on local main; QE runs the CAP-103 1 MiB stray-`]` shape through this reader (gf-plan69).

## Owner items (existing-assertion changes; exact lines re-measured at the base after CAP-010 merges)
At CAP-010 head 6892f04, `test/core/codes.test.ts`:
- :147 the `it(` title "holds exactly ... and the 6 CAP-010 codes" (gains the CAP-011 group);
- :157 `expect(keys).toHaveLength(64)` (64 -> 66 with D1 = reuse; 67 with a new code);
- :158-171 the sorted group union (gains the CAP-011 array; an additive `const CAP011 = [...]` beside it is not an assertion);
- :294-300 the `warnings` `toEqual([...])` list (gains `SLEEVES_UNCHECKED` at its registry position).
- If D1 picks a new code: no `VERSION_TOO_LARGE` pin moves. If D1 reuses it with a docs cell or hint line that breaks :240-250, those lines join the list.
Each needs the owner's sign-off by name before merge. No other existing test line is expected to move; any other goes to the owner by name.

## Risks
- R1: CAP-010's UAT or merge-forward changes its reader/check signatures; CAP-011 rebases on what merges.
- R2: D3's ruling may add a refusal case and a criterion (BA/PM), and may change size M.
- R3: 16 MiB test-time fixtures are slow and memory-heavy in the parent; build them in the heavy child or stream them, and keep them out of light files.
- R4: CAP-103 is failing QE (G5-QE); CAP-011 waits for it at merge.
- R5: a 1 MiB input of up to 6x escaping growth near the master bound is reachable (ADR-0006); crit 15 pins it.
