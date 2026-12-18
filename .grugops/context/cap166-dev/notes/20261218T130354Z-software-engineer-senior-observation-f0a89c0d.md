---
id: 20261218T130354Z-software-engineer-senior-observation-f0a89c0d
kind: observation
by: software-engineer-senior
at: 2026-12-18T13:03:54.927Z
verified_by: 
confidence: high
refs:
  - CAP-166
  - EPIC-001
  - FEAT-005
  - ADR-0032
  - E-166-1
supersedes: 
seal: sha256:bde6a2bf5b54a27083ce977e75c9a69914272dc73ae7ad391f30688f26880a97
---

# CAP-166 branch, head 8adb701f

Branch `grugops/ticket-to-pr-CAP-166`, worktree /tmp/capdesk-cap166, base local `main` 0bf5db89. One commit, 8adb701f70f4ba23ea5fb6c3e9d180f914a80293. 10 files, +616 -22.

Src:
- `src/core/context/pack.ts`: ADR-0032 decision 6 inside `sectionText`, after the parts render (a part's own refusal keeps its errors), returning `brokenRules()`; so both `buildPack` loops and `show` get it. Heading regex as the ADR writes it. One character class built at load from the imported `ESCAPE_SET` plus C0 but tab and LF (`\u{...}` bounds from `cp()`, no literal range bound). Fence open/close as in the ADR; open at the end fails. Line rule: `| `, or at most one `- ` then a first character that is no ASCII white space or punctuation and no ordered-list marker. indexOf scan, not split. Deviation from the draft: the line class is written `[^\t\n\v\f\r !-/:-@[-`{-~]` (no `\x00` escapes, which eslint no-control-regex refuses); the other C0 and DEL are refused first by the character class, so the accepted set is the same.
- `src/cli/commands.ts`: `contextCommand.checkFlags` gains the decision 7 workflow check (RUN_ID imported from `../core/run/manifest.js`; a malformed id skips it, so it reaches RUN_NOT_FOUND). The `--subject` check is unchanged in meaning; both faults collect.
- `src/core/run/commands.ts`: `storePack`, directly after `readOpenRun` and before `build()`: AS_OF_MISMATCH, field `as-of`, data `{run, as_of}`, message and hint as decision 7.
- `src/core/codes.ts`: `AS_OF_MISMATCH: usage` appended at the end of CODES. Comment holds no `import(`.

Docs: `docs/commands.md` (the workflow check beside `--subject`; AS_OF_MISMATCH after RUN_NOT_OPEN in the `--run` paragraph; the section check beside the INTERNAL_ERROR sentence; the same guard under `show`; the code-table row after AS_OF_INVALID, padded by hand because the base file is not prettier-clean). `docs/privacy.md`: both criterion 8 texts verbatim.

Tests (new): `test/core/context/cap166-section-check.test.ts` (37 tests: 15 faults, each also in a non-required section the budget would omit and through `sectionText`; heading 80/81; the 4 accepted bodies with bytes and id; the 7 golden bodies; a whole block refused). `test/cli/cap166-pack-guards.test.ts` (26 tests: criteria 1, 2, 4, 5, 6, 7). `test/docs/cap166-privacy.test.ts` (2 tests). Existing: E-166-1 in `test/core/codes.test.ts`.
