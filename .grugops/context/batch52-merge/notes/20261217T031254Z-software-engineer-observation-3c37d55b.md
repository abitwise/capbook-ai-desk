---
id: 20261217T031254Z-software-engineer-observation-3c37d55b
kind: observation
by: software-engineer
at: 2026-12-17T03:12:54.333Z
verified_by: 
confidence: high
refs:
  - CAP-025
  - CAP-026
  - ADR-0030
  - ADR-0032
  - eac4b654
  - edfa5572
  - f565211e
  - 20261217T022824Z-software-engineer-decision-8e8f32d5
supersedes: 
seal: sha256:9f44c575dfb200888a8545ca9afed65ae857bc0f6c704d8416012049158577b4
---

CAP-025 (edfa5572) merged into grugops/batch-52 at eac4b654, on CAP-026 (c2c7e149). Conflicts in the 5 expected files, resolved by review note 8e8f32d5 section 5: both codes kept (82), `verifiedArtifact` dropped for `latestVerdict`, the three doc rows name both tickets' callers, book.test.ts stays at 15_000.
`storePack` is as CAP-026 wrote it, NOT routed through `changeRun`: it needs a no-op result, a build refusal and a second file, which `changeRun` does not carry. It already calls `readOpenRun(root, id, "run")` inside its locked builder, so the check is under the lock.
lint, typecheck, build exit 0. Light tests: 57 files, 1026 of 1027 pass.
OPEN, 1 FAILURE, it will fail the T2: test/build/invisible-chars.test.ts finds a raw U+202E at test/cli/cap026-qe.test.ts:262. It came with CAP-026 (4e4944a9), not from this merge. Proposed edit, not made: write it as the escape ‮, same string value. Tried, then reverted: both files pass, 54/54.
Not checked: heavy files, T2, macOS, coverage.
