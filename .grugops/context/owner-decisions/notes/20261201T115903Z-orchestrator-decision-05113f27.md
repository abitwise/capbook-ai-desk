---
id: 20261201T115903Z-orchestrator-decision-05113f27
kind: decision
by: orchestrator
at: 2026-12-01T11:59:03.277Z
verified_by: 
confidence: high
refs:
  - CAP-116
  - CAP-103
  - CAP-114
  - CAP-115
  - d643b50
supersedes: 
seal: sha256:b5bb3e6ab0119cd642f7b7d235a9c72603898ecb71f90c30ab416889ca9585e4
---

Owner rulings, 2026-12-01, verbatim reply: "1. pushed ; 2. sign CAP-116 O-1..O-3 (path A, recommended)".

1. Pushed local main d643b50 (integration batches 31 and 32: CAP-114, CAP-115, CAP-103). Batches 31 and 32 move to Done; the macOS and Linux CI results on the first run are recorded on CAP-114, CAP-115 and CAP-103.
2. CAP-116 path A chosen; owner items SIGNED by the owner, by name, as written in CAP-116 "Owner items" (gf-plan84) and built in commit 2365fcb on grugops/ticket-to-pr-CAP-116 (head 1e1431b):
   - O-1: test/cli/cap107-chain-hint.test.ts line 253, `git --no-replace-objects show HEAD:${LEDGER}` -> `git --no-replace-objects -c core.useReplaceRefs=false show HEAD:${LEDGER}`.
   - O-2: same file line 272, `git --no-replace-objects checkout HEAD -- ${LEDGER}` -> `git --no-replace-objects -c core.useReplaceRefs=false checkout HEAD -- ${LEDGER}`.
   - O-3: same file line 274, the same change as O-1.
   Path B (grugops/ticket-to-pr-CAP-116-pathB) is not merged and is deleted after the merge. R-116-SEC-1 does not arise.
