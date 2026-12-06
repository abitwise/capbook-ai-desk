---
id: 20261130T020208Z-orchestrator-decision-7fdd0ffa
kind: decision
by: orchestrator
at: 2026-11-30T02:02:08.142Z
verified_by: 
confidence: high
refs:
  - CAP-009
supersedes: 
seal: sha256:1ec8cab8adc92440f381ef628642dd167f54dc16125144efcd110d869314a193
---

Orchestrator ruling on CAP-009 dev2 (engineer note dbe42264; head 2c1ca22), 2026-11-30. These are Tech Lead-level moves under the owner's delegation.
1. The test/cli/book.test.ts registry edit (cdec335) is CONFIRMED. Registering `ledger adopt` adds it to the two pinned command lists, the same declared-edit pattern as CAP-062's registry edit. Nothing is loosened.
2. Class B, done by recording the hand edit instead of asserting the scan warning: ACCEPTED. The original assertions stay, and the warning is tested in out-of-band-read.test.ts.
3. Step 2a timing is over the 2 s line. A write on a 20,000-entry ledger takes 4.5 s alone (about 250 ms without step 2a); one 1 MiB entry adds about 0.87 s per write; under full-suite load the times are 3.3 s and 5.1 s. Every write re-verifies the whole chain, O(ledger). No NFR names a write-latency target. Routed to Architect gf-arch54 for the optimisation design within the rules, for example skipping the per-line canonical and hash rules over the prefix proven equal to HEAD's committed blob. Also routed there: confirm the chosen NOTHING_TO_ADOPT text and the adopt output shape, which ADR-0026 does not give. The CAP-009 integration round implements the Architect's answer after batch 15 lands.
4. For QE: three existing tests (store.test changed head byte, writer-approval-unchanged-qe missing head file, and probably cap015-qe head-symlink) now pass only because step 2a refuses with the same code first; the check they name is never reached. QE confirms each still proves its claim, or adds a test that reaches the original check.
CAP-009 stays In Development: C1, C4-T11, C3 and C2-T5 are green at 2c1ca22 (3293/3293). What is left: merge main after batches 15 and 16, C2-T5b, C4-T12, the codes count to 58, and the step 2a optimisation.
