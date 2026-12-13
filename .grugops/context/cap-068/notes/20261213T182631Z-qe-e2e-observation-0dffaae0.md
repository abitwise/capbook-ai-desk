---
id: 20261213T182631Z-qe-e2e-observation-0dffaae0
kind: observation
by: qe-e2e
at: 2026-12-13T18:26:31.586Z
verified_by: 
confidence: high
refs:
  - CAP-068
  - 15dee2ac
  - docs/privacy.md
  - test/docs/privacy.test.ts
  - test/helpers/privacy.ts
  - branch:grugops/ticket-to-pr-CAP-068
supersedes: 
seal: sha256:90cc3a8741ec0e5953f0743565763bf8265772d8b4b91df334a105b244b023c8
---

# QE/E2E cap068-qe2: runs and checks on commit 15dee2ac (W-2 delta)

Worktree /tmp/capdesk-cap068, HEAD 15dee2aca13d5c3e2d0bf24ac95b9579d68784b2 (parent a4072b0b).
- `git diff --stat a4072b0b 15dee2ac`: `docs/privacy.md` only, 1 insertion, 1 deletion, hunk at line 49.
- `timeout 300 taskset -c 0 npx vitest run test/docs/privacy.test.ts`: 1 file, 5/5 passed, exit 0 (2.06 s).
- `npx prettier --check docs/privacy.md`: clean, exit 0.
- Read against `test/helpers/privacy.ts` REMOVAL at 15dee2ac: the measurement runs doctor, import, adopt and diff. doctor exits 2 with `FILE_MISSING` and `UNCOMMITTED`; diff exits 2 with `FILE_MISSING` and `OUT_OF_BAND_PENDING`, the same in cases a and b. Import and adopt are writes, so doctor and diff are the only measured reads.

Not run: test/cli/cap068-removal.test.ts (no src or table change in this commit), the full suite, the skip registry, macOS. No suite lock.
