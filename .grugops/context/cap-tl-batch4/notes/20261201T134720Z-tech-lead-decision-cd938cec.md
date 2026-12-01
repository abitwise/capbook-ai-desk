---
id: 20261201T134720Z-tech-lead-decision-cd938cec
kind: decision
by: tech-lead
at: 2026-12-01T13:47:20.932Z
verified_by: 
confidence: high
refs:
  - CAP-013
supersedes: 
seal: sha256:e605de2327e10023214a6b45649c7e973d0df07a4a2c41382ee7cfc7fa685dd5
---

Tech Lead plan, CAP-013 (M0 strategy preset, passive core), subtask cap-tl-batch4, 2026-12-01. Planned against local main 2f28161 (not pushed), with `git show`/`git grep` only: no worktree, no probe, no suite. Inputs: the ticket, ADR-0027 (accepted, owner note 88acc751), ADR-0006 policy schema 1, ADR-0017, CAP-010's code at 2f28161, CAP-034 Tech Lead note 827f5392 (kit paths).

Result: level JUNIOR, adapter `grugops-software-engineer-junior`. Sum 3 (F1 1, F2 0, F3 0, F4 1, F5 1, F6 0). Rule fired: 4 (sum 0-3 with F2 = 0 and F3 = 0). Size S, one PR, 3 files. **Dispatchable: yes. Can start now: yes**, cut from local main 2f28161.

## Checked at 2f28161
- CAP-010 (the only code dependency) is on local main (batch 33, In UAT). `policy validate <file>` is `policyValidateCommand` (src/cli/commands.ts:309) -> `validatePolicy` (src/core/policy/commands.ts:80) -> `checkPolicyFile` (check.ts:159). It needs a book: `makeBook()` (test/helpers/book.ts:104) runs `init` in-process. A fresh book's master is `[]`, so D4 and D5 find nothing.
- The ADR-0027 section 2 values fit schema 1 as built (src/core/policy/schema.ts POLICY spec):
  - `sleeves[] {id, target}`; `vehicles` defaults to null, so it is omitted and not listed in `defaults_applied` (schema.ts:275);
  - `drift_band` abs_pp and rel_pct >= 0;
  - `cash.floor` a share, `excess_must_be_labelled` explicit `false`;
  - the five limits as shares;
  - `monitoring` whole-number days.
  The precedent file is `test/fixtures/policy/valid.yaml`, the same layout with the design 9.1 values.
- The targets [0.60, 0.10, 0.25, 0.05] sum to exactly 1 in IEEE double, left to right (checked with node). D2's 1e-9 tolerance passes either way.
- `kit/` on main holds `charter.md` and `roles/` only. `kit/presets/` is a new, disjoint path; no test enumerates `kit/` beyond `kit/roles/` and the charter (test/kit/role-files.test.ts). `test/build/invisible-chars.test.ts` scans src/ and test/ only. ESLint and the test include do not read `.yaml`/`.md`. NFR-09: package.json is not touched.

## The citation format (the ticket leaves it to this ticket; this plan names it, so F2 = 0)
- `kit/presets/passive-core/strategy.md`: a short title and intro, then one numbered sentence per line in the form `- S<n>: <sentence>`. S1 to S14 are the ADR-0027 section 3 rows, in table order:
  - S1 the whole preset; S2 base_currency;
  - S3 to S6 the sleeves equity-global, equity-em, bonds and cash (S6 also cites `cash.floor`);
  - S7 excess; S8 drift band;
  - S9 position at market; S10 position at cost; S11 sector; S12 country;
  - S13 non-base currency (both of its sentences on one line);
  - S14 monitoring.
  Use the ADR sentences verbatim. Polishing is allowed, but verbatim cannot change the meaning. Plain ASCII.
- `kit/presets/passive-core/policy.yaml`: exactly the ADR-0027 section 2 values in its layout, with one change. `cash` is written in block style, because its two fields cite different sentences. Each cited field line ends with ` # S<n>`:
  - `base_currency` S2; the four sleeve lines S3 to S6; `drift_band` S8;
  - `cash.floor` S6; `cash.excess_must_be_labelled` S7;
  - `position_max_at_cost` S10; `position_max_at_market` S9; `sector_max` S11; `country_max` S12; `non_base_currency_max` S13;
  - `monitoring` S14.
  `schema: 1` carries no citation. A header comment may cite S1. No anchors or aliases (parseBook refuses aliases). `policy set` re-serialises, so the comments never reach a book.

## Dev tasks (red first)
- T1. `test/kit/preset-passive-core.test.ts` (new):
  - Criterion 1. Given `makeBook()`, when `run(["policy", "validate", <abs path of kit/presets/passive-core/policy.yaml>, "--book", root, "--json"])` runs in-process (the test/cli/policy.test.ts precedent), then the code is 0, `errors` and `warnings` are `[]`, and `data.defaults_applied` is `[]`.
  - Criterion 2. Given the two files, when each of the 14 cited fields is located by a fixed line pattern in the test (for example `/^base_currency: /m`, `/^  - \{ id: equity-em,/m`, `/^  floor: /m`), then its line ends with exactly one `# S<n>`, and strategy.md has exactly one line starting `- S<n>: `. Every `# S<n>` in policy.yaml names a line that exists (0 dangling). `schema:` has none.
  - Criterion 3. Given the policy text, when parsed with `parseBook` (src/core/model/yaml.ts), then the value `toEqual`s the ADR-0027 section 2 object written out in the test (4 sleeves, no `vehicles` key), and the targets reduce to exactly 1.
  Red: all three fail on the base (the files are absent).
- T2. `kit/presets/passive-core/policy.yaml` and `kit/presets/passive-core/strategy.md` per the format above. Green.
- T3. Gates: lint, typecheck, `npm test` on the one file and then the full suite, when no other full suite runs on the host. The engineer note records the base SHA and the red/green counts.

## Scores
- F1 = 1, 3 files: 2 kit files and 1 test.
- F2 = 0. Files, content (ADR-0027 verbatim), citation format and test cases are named above.
- F3 = 0. No data write, no interface, no computation; kit data read by a test.
- F4 = 1. Precedents: test/kit/role-files.test.ts (a kit-file guard) and test/cli/policy.test.ts (`policy validate` through `run()`). New mix: the comment-citation check.
- F5 = 1. New tests in one file, one layer.
- F6 = 0. No callers. CAP-014 and CAP-037 read the preset later.

## Owner items, dropped, floor, risks
- Owner items: none. No existing assertion moves; no refusal changes.
- Dropped: other presets (FEAT-037); a verbatim-sentence assertion (the ticket allows polishing); a byte-equal copy of the ADR code block (criterion 3 compares values); a citation parser in src/ (no product reader yet).
- Floor: synthetic data only (preset values are ADR-0027's, not the owner's holdings); NFR-09 unchanged; no skip.
- R1: a schema change in CAP-010's UAT fails criterion 1. That is the intended guard (test notes); rebase if CAP-010 changes.
- R2: the country cap 0.50 is `UNKNOWN - verify` against the owner's funds (ADR-0027 section 4). Gate 1 adjusts it, and the preset keeps the ADR value.
