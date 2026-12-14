---
id: 20261214T085550Z-orchestrator-decision-d9133251
kind: decision
by: orchestrator
at: 2026-12-14T08:55:50Z
verified_by: 
confidence: high
refs:
  - CAP-060
  - cap060-uat
  - c0b5e99a
  - ecadf64c
supersedes: 
seal: sha256:c1e41e1391d65bb23e7a11cd70ea53fb9205660d6f7b7c600122d7ffff405cf3
---

cap060-sec PASS_WITH_RISKS (c0b5e99a, a836d32a). Under ecadf64c I accept R1 (=G1, init half-made book on a dangling branch ref; follow-up ticket from cap060-ba, before the M0 release), R2 (=G2, latent until a delete command exists) and R3 (new: a symlink the owner puts at a deleted path is committed into HEAD by the next write while GIT_FAILED is returned; latent until a delete command exists; same at base) as LOW, risk owner Olger Oeselg, who may overrule. R4 INFO; R5 (macOS git) checked at the hosted CI run on merge. R3 joins R2's follow-up: Security's direction for the Tech Lead - at a path whose ledgered state is a delete, stage only the removal, never what is on disk - closes both; I will make sure the BA follow-up carries R3. Compliance: none (CAP-097 precedent). Front matter set to ready-for-uat. Routing cap060-uat -> grugops-uat-planner: UAT pack memory-bank/plans/uat/UAT-CAP-060.md for candidate grugops/qe-CAP-060 c9031a02 (product d6952244); limitations R1-R5, QE G3, no gate yet at c9031a02 (expected 347 files / 9118 tests), no E-lines; rehearse in your own detached worktree (npm ci + build), single-file vitest under taskset -c 0 only, no lock; Ready for UAT -> In UAT; stage only own paths; leave queue files to the Orchestrator.
