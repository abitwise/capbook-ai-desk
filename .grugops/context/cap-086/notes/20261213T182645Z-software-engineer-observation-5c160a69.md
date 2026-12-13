---
id: 20261213T182645Z-software-engineer-observation-5c160a69
kind: observation
by: software-engineer
at: 2026-12-13T18:26:45.926Z
verified_by: 
confidence: high
refs:
  - CAP-086
  - EPIC-001
  - FEAT-001
  - FEAT-004
  - NFR-10
  - NFR-14
  - ADR-0011
  - ADR-0026
  - branch:grugops/ticket-to-pr-CAP-086
  - commit:cefeeb2b
  - 20261213T105352Z-tech-lead-decision-b5fc4066
  - src/core/book/adopt-prices.ts
  - test/cli/cap086-adopt-prices.test.ts
supersedes: 
seal: sha256:370c03d6191aaa22909300d9cc55f23e0520a230cb2890f6b2fc1eef33855a74
---

# Engineer (cap086-dev): CAP-086 built on grugops/ticket-to-pr-CAP-086 at cefeeb2b (worktree /tmp/capdesk-cap086, not pushed, no PR opened)

Base: local main 0e3cab54. `git diff --stat c40002d3 0e3cab54 -- src test docs vitest.config.ts package.json` was empty, so the plan's base held. One commit, 19 files, +2279 -103.

## src (5)
- `src/core/book/git.ts`: `headBlobWithin(root, rel, maxBytes)` (T1). It runs `cat-file -s` first; a blob over the bound is "too-large" and is never read; then `cat-file blob` with an output limit of size + 1. Everything goes through `gitRead`. `headBlob` is unchanged.
- `src/core/book/adopt-prices.ts` (new, T2): `PRICES_ROWS`, `isPricesDate` (stage 1), `masterLookup` (stage 5, D-086-1 option A, at most once per command), `checkPricesPath` (stages 2 to 7).
- `src/core/book/adopt.ts` (T3): rule 4 split, so mappings keep the interim, now `adopting mapping files is not supported in this version`. The prices class runs stage 1, then `checkPricesPath`. New optional 5th parameter `inputs: Partial<{recorded, maxBytes}>`. The master fault is listed once, unless `instruments.yaml` is itself in argv, and is sorted by `file`. The header is updated. `ADOPT_ROWS` stays at 12.
- `src/core/book/writer.ts` (T4): `Locked.recorded` (adopt mode only; replay of the intact chain, write ops only). `adoptPaths(..., limits = {})` takes `maxBytes`, for tests only.
- `src/core/book/scan.ts` (T5): the prices class takes `UNTRACKED_ADOPT_HINT` (T2) and `MODIFIED_ADOPT_HINT` (G2). No new constant.

## docs (1)
`docs/commands.md` (T6):
- Doctor `FILE_MODIFIED` line: the prices class added under G2, before T7.
- T2 line: the prices class added, `strategy.md` kept.
- Adopt section: the refusal sentence narrowed; the interim row now covers mappings only. New rows: date (other row text), not-regular, too-large 16777216, recorded-version-not-available, and `PRICE_CONFLICT`. A seven-stage prices paragraph. "Accepted:" keeps its prefix and adds the prices class. The adopt table was re-padded.
- Six codes cells now name `ledger adopt`, inside their padding.

## tests
New (4):
- `test/core/book/adopt-prices.test.ts`, 45 tests: T1 and the T2 stages, P-5 order, master fault, D-086-1 A, P-2, stages 6 and 7.
- `test/cli/cap086-adopt-prices.test.ts`, 27 tests: criteria 1-5, 7, 9, 11 (a)-(g), 13, 14, the FX-only case and the QE prices-set extra.
- `test/cli/cap086-hints.test.ts`, 11 tests: criterion 12 and the T6 docs checks.
- `test/cli/cap086-seam-timeout.test.ts`, 4 tests: ls-tree, cat-file -s and cat-file blob timeouts, plus a pass-through control.

Edited, declared integrity edits E-1..E-10, each marked in code "CAP-086 declared integrity edit E-n":
- `test/core/book/adopt.test.ts`
- `test/cli/ledger-adopt.test.ts`
- `test/cli/cap097-hints.test.ts`
- `test/core/book/cap097-adopt-untracked.test.ts`
- `test/cli/cap097-qe.test.ts`
- `test/cli/cap105-hints.test.ts`
- `test/cli/doctor-unsearchable.test.ts`
- `test/cli/positions-diff.test.ts`
- `test/fixtures/cap129/scan-parity.golden.json`: 21 T4 to G2 by string replace; 0 T4 left; FILE_MISSING hint count unchanged.
