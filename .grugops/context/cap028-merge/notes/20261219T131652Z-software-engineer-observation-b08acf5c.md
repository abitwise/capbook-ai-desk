---
id: 20261219T131652Z-software-engineer-observation-b08acf5c
kind: observation
by: software-engineer
at: 2026-12-19T13:16:52.620Z
verified_by: 
confidence: high
refs:
  - CAP-028
  - 5dba5379
supersedes: 
seal: sha256:464b7d41e5790cf401c8fbeeea0eaf02eb3cf5740bfe4a39e3b187f2f569119d
---

CAP-028 is level with local `main` 836023dc (batch 56).

**Head.** 5dba5379d59359d2683922429033c6d7b447145f on `grugops/ticket-to-pr-CAP-028` (parents bbe714ab, 836023dc). Not pushed.

**Conflict.** Only the `FLAG_NOT_APPLICABLE` row of `docs/commands.md`; nothing else was changed by hand, and no test changed. The row now reads:

| `FLAG_NOT_APPLICABLE`       | error   | 2    | every command (`--as-of` where not taken); `policy set`, `instruments set`, `positions import`, `artifact submit`, `context` (`--subject`) | ADR-0021, ADR-0007 (gf-arch8)                        |

The text is 4 characters wider than the column, so the row overflows it, as the `FILE_MISSING` and `FILE_MODIFIED` rows do.

**Checks** (Node 26.15.1, npm 12.2.3). Build, typecheck and lint exit 0. Light tests on core 0, one worker, 526 s: 228 files, 4111 tests, 4106 passed, 5 failed, 0 skipped. The 5 are all of `test/build/package-files.test.ts`, the npm 12 failure of CAP-175. Files picked: those the branch's diff against `main` reaches by import, those that name `docs/commands.md` or CAP-028, and those that mention `dist/` or npm pack.

Not checked: the heavy `render-heap` file (the ticket edits it) was not run on the merged head, because the probe holds the suite lock. No gate run and no coverage.
