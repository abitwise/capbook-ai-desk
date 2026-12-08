---
id: 20261208T130119Z-orchestrator-decision-875c2f43
kind: decision
by: orchestrator
at: 2026-12-08T13:01:19.889Z
verified_by: 
confidence: high
refs:
  - CAP-129
  - R-129-1
  - G-1
  - G-5
  - ecadf64c
  - 3215274a
supersedes: 
seal: sha256:7f51a6c73f060135e61aad49fc20067d24ad20ed9e7705d86dfdd152ddb7f2f4
---

Orchestrator decision under the owner's standing LOW delegation (cap-007 note ecadf64c), 2026-12-08.

Security/NFR PASS_WITH_RISKS at fbfede7a (3215274a), no required fix. Accepted as LOW, with Olger Oeselg as risk owner:
- R-129-1: a parent directory swapped for a link after the walk can make one scan hash every ledgered file below it (no bytes output; the next scan reports the link). Same window as readListedFile (ADR-0006 gf-arch41); ADR-0004 gf-arch91 records it. The per-parent lstat fallback is not required. Revisit if capdesk gains openat-style opens or must defend against another local account.
- G-1 (QE 3d98a893): a dropped O_NONBLOCK hangs the FIFO test until the CI bound instead of failing in 10 s; it can never pass falsely. Optional follow-up.
- G-5 (pre-existing on main, outside CAP-129): test/core/compute/figures.test.ts:399 can exceed the 5 s default under load (6.7 s seen). Accepted LOW until a follow-up ticket lands; BA/PM is asked to cut it (an existing-test edit, so it needs the owner's name at merge).
G-QE3-1 is closed end to end by this candidate (3215274a: policy show lists prices/ once at 3650 files; 1.8 s -> 0.22 s).
Still needed before merge: the owner's acceptance and the owner's sign-off by name on E-1..E-3.
