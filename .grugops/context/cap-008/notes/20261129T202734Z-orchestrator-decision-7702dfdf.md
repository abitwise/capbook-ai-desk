---
id: 20261129T202734Z-orchestrator-decision-7702dfdf
kind: decision
by: orchestrator
at: 2026-11-29T20:27:34.908Z
verified_by: 
confidence: high
refs:
  - CAP-008
  - ADR-0004
supersedes: 
seal: sha256:f7eee89086a51bfb8777d56cabc599e69a5af7217a2842912b9eb7c46b85d22a
---

CAP-008 fix round routed, 2026-11-29. Tech Lead amendment 78ba28ac accepted. This round scores 8; the ticket stays at sum 10, senior. Engineer subtask cap-008-dev2, on top of 34d46ae.
- Gap 1 (MEDIUM): per-entry errno reporting. FILE_MODIFIED at a ledgered path, FILE_UNTRACKED `the entry cannot be inspected (<ERRNO>)` elsewhere, FILE_MISSING `the ledgered file cannot be reached (<ERRNO>)` below. Existing codes only. Two declared test edits: doctor-seam.test.ts:223-235 and the test/helpers/doctor.ts snapshot.
- Gap 2 (MEDIUM): a lazy line cursor in chain.ts that stops at the first failure. gf-arch32 is kept, with no byte bound. Child-process memory tests.
- Gap 4 (LOW): headState through rev-parse --verify then HEAD^{commit}; folded in.
Accepted under the owner's delegation (LOW):
- The QE gap 4 residual: a branch ref holding garbage reads as unborn. Not a false clean: every ledgered path shows UNCOMMITTED, exit 2. Deadline: before CAP-009 merges, so its step 2a design can rule on it.
- QE gap 3: a committed ledgered file over 64 MiB gives GIT_FAILED. No M0 writer gets near that. Deadline: before CAP-009 merges. Fix direction: compare HEAD's blob id with the disk bytes' blob id during the streamed hash. Architect and Security own it at CAP-009's plan.
Routed in parallel, without blocking the dev round:
- Architect gf-arch45 writes the ADR-0004 gf-arch24 item 2 line for gap 7: an absent listed install path gives INSTALL_DRIFT; a changed listed path is not ignored, so it also gives FILE_UNTRACKED; line 53 becomes "the unchanged paths".
- BA/PM gf-plan50 then rewords criteria 4, 22 and 29 and adds the three criterion 18 cases.
Carried for the next CAP-008 Security review and CAP-009's plan: `listDir` in read.ts (CAP-015, used by versions.ts) still drops an entry on any lstat failure, the same pattern as gap 1.
