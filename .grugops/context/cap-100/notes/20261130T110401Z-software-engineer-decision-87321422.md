---
id: 20261130T110401Z-software-engineer-decision-87321422
kind: decision
by: software-engineer
at: 2026-11-30T11:04:01.691Z
verified_by: 
confidence: high
refs:
  - CAP-100
supersedes: 
seal: sha256:71539217b4887dad8e055382a2101c96342f0c258e050f5032fdb254bb87103a
---

Software Engineer (mid) for CAP-100, subtask cap-100-dev. Branch `grugops/ticket-to-pr-CAP-100` from local main 9990a2e. Done; left for QE/E2E and Security/NFR.

## Commits
- 2ce62d4 T1 red: `test/lint/core-call-apply-bind.test.ts` alone (187 cases; CAP-098 harness: real eslint.config.js, virtual path, `disableTypeChecked`, fatal check before every case; C1 asserts the exact policy list with the full message; texts from the TL draft, checked against the ticket).
- 019a1a7 T2 green: `eslint.config.js` only, two entries right after the gf-arch62 entry, entry 1 first, one comment line above. Diff of eslint.config.js against main: 13 added, 0 removed, selectors and messages verbatim.
- Diff stat main...HEAD: exactly two files (eslint.config.js +13, the new test +136). The diff of src against main is empty; no existing test changed.

## Red (commit 2ce62d4, 9990a2e config, vitest)
187 cases: 100 failed (C1, each `expected [] to deeply equal [ {...} ]`, i.e. 0 policy messages, none fatal), 87 passed (C2 25, C3 16, C4 46). Matches criterion 5.

## Green and gate (019a1a7)
- `vitest run test/lint test/build` with the new config: 35 files, 2141 of 2141 pass (1954 + 187).
- `npm run lint` exit 0, `npm run typecheck` exit 0, `npm run build` exit 0 (npm ci first; 0 vulnerabilities).
- `npx vitest run --coverage --coverage.reportOnFailure=true`: first run exit 1, 1 timeout under machine load (load average about 9.5): test/core/model/yaml-duplicate-keys-property.test.ts "H3: 0 counterexamples over 3000 seeded files", TestTimeoutError 5000 ms; 218 of 219 files, 4977 of 4978 tests passed. That file re-run alone: 1 of 1 pass. Full re-run: exit 0, 219 of 219 files, 4978 of 4978 tests, 0 failed, 0 skipped, 0 todo. The timeout is the known load flake of CAP-093's H3 (CAP-094 gives it an explicit budget), unrelated to this diff.
- `node scripts/check-licences.mjs` ok; `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0` exit 0, No findings; prettier --check on both files clean.
- Type-aware `npx eslint src eslint.config.js` with the branch config, in detached scratch worktrees (removed after), exit 0 and 0 messages:
  - grugops/ticket-to-pr-CAP-094 at 596ea53 (current head; the TL measured d618dd6, it moved by test-only commits): 36 files;
  - grugops/ticket-to-pr-CAP-010 dddab88: 35 files.

## Notes
- No deviation from the TL plan. No background process left; scratch worktrees removed.

Not checked: Node 24.11.0 floor and macOS (UNKNOWN - verify; lint reads syntax only, CI matrix covers them). `npm run lint` ran in the worktree root, so the `.claude/` ignore pattern was not needed. Not pushed, not merged.
