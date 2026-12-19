---
id: 20261219T131924Z-software-engineer-observation-1fe0c0a3
kind: observation
by: software-engineer
at: 2026-12-19T13:19:24.026Z
verified_by: 
confidence: high
refs:
  - CAP-028
  - 5dba5379d59359d2683922429033c6d7b447145f
  - 563cb765
  - b08acf5c
  - 7d9f059c
  - e85d92a5
supersedes: 
seal: sha256:5f557b71fa627f2962228bd1dadb32ec0f61b13a0748acd1d3eda1c7556f93b0
---

Review: pass

Commit: 5dba5379d59359d2683922429033c6d7b447145f
Subject: `git diff 836023dc..5dba5379`, 27 files, against plan 7d9f059c amended by e85d92a5. I did not write this change. No blocking finding.

## Rulings
1. **Kit tests in one file (`packs-kit.test.ts`): accepted.** It runs the Architect's three tests for both roles.
2. **Fixed line for a missing `strategy.md` with a broken ledger: accepted.** "No strategy text yet" could be false there. The wording matches the digest and profile lines, the ledger warning is still given, and `texts.test.ts` and `packs-strategist.test.ts` cover it. With the file present, its text is shown (probed).
3. **Empty line before the pointer line in the inbox: accepted.** Layout only.
4. **Record-name prefix: accepted.** It is a parameter of `bookSection`, `currentSection` and `reportSection`. Probed: `reportSection(reads, "portfolio-analyst", ...)` gives `portfolio-analyst-profile` and `portfolio-analyst-digest`, distinct from the Desk Lead's, and refuses a `desk-lead-profile/` argument. CAP-173 can reuse them.
5. **`core_version` 0.0.0 in the goldens (the fifth item in 563cb765): accepted.** The test puts in the package's own version, so the line is still compared.
6. **Choice 3, at most 10 unknowns in the inbox: confirmed**, with the limit in N1.

**No owner value starts a pack line raw.** Charter, preset, strategy, policy, digest and profile go through `mdFence`. Counts stand behind a label. Unknowns are table rows: the first cell is 16 hex digits, every text cell goes through `mdInline`. The hostile tests read the stored file, 18 fields by 12 values.

## Checklist
- Scope: one ticket; no dependency, engine, error-code, `vitest.config.ts` or `test-skips.md` change. The merge's only hand edit is the `FLAG_NOT_APPLICABLE` row, and it keeps both additions.
- Criteria 1 to 9, 11 and 12: met, each with a test that checks the stated outcome. Criterion 10: case (f) covers the listed reads and kinds; I read it and did not run it.
- Errors: one per command, no fallback to an older report or to the other kit, no subject value in a message, nothing written on a refusal.
- E-028-1 and E-028-2 are as the plan names them; no existing assert or timeout changed. Approval is QE's.
- Security: personal data and untrusted text, so `cap028-sec` is needed, with the 1616 MiB maxRSS of `context desk-lead --run`.

## Not blocking
- **N1, for the Architect (budget, ADR-0008).** The limit protects the two counts only above 10 unknowns. Probed on the built code with a digest and a profile of 2500 bytes each (ADR-0028 plans 5 to 6 KB for the two): 10 unknowns put the whole `inbox` under `## Omitted`, counts included; 11 keep the counts and omit only `open-unknowns`. The plan foresaw that a real pack may omit its inbox, and the `show` line is given, so no criterion fails. It will be common on real books. Remedy: a larger Desk Lead budget, or `inbox` before the digest; neither is this ticket's.
- **N2, docs nit.** In `docs/commands.md`, "With a broken ledger and no `--run` it holds ..." is true of `strategy text` only when `strategy.md` is missing. The `KIT_INVALID` row is also out of column. Fix with the next edit of that page.

## Runs (Node 26.15.1, cores 12 to 15)
- 48 light files (the new tests, `test/core/context`, the CAP-026 CLI tests, `test/docs`, `test/lint`): 4448 of 4448 passed, 0 skipped.
- ESLint on the new and changed pack code: clean. `dist` is the merge engineer's build, newer than the commit.

Not checked: `render-heap` has not run on this head, by me or by the merge engineer; the batch gate must cover it. Also the full suite, typecheck, coverage, mutants, macOS.
