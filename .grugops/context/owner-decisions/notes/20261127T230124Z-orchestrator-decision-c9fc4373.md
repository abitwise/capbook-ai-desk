---
id: 20261127T230124Z-orchestrator-decision-c9fc4373
kind: decision
by: orchestrator
at: 2026-11-27T23:01:24.832Z
verified_by: 
confidence: high
refs:
  - CAP-022
  - CAP-023
  - ADR-0002
  - ADR-0017
  - .grugops/test-skips.md
supersedes: 20261127T225130Z-orchestrator-observation-7990b4d2
seal: sha256:c2be451ccfc376893026db481b1ed3ce18dce9525309111f20f25e442239b36f
---

# Owner decisions, 3rd set (Olger Oeselg, owner, 2026-11-27)

Owner's reply, verbatim: "1. A ; 2. is it needed? ; 3. let QE decide". Read as follows, and the Orchestrator told the owner this reading:

1. **Rounding: option A.** A policy breach is judged on the weight fraction rounded to 4 dp, which is the same figure the 2-dp percentage display shows (0.1234 = 12.34%). This changes neither ADR-0002 rule 5 display precision nor CAP-005. Follow-ups: the Architect records the comparison rule in ADR-0002 or ADR-0017; BA/PM folds it into CAP-022 and CAP-023. Rounding mode is not changed by this answer (display uses toFixed; average cost uses half-to-even per ADR-0018 decision 6).
2. **"Is it needed?"** (read as: branch protection on `main` on GitHub). This is a question back to the Orchestrator, not a decision. host-protection stays a human-only open item until the owner decides.
3. **"Let QE decide"** (read as: the test skip registry). The registry is human-owned by kit design, and an agent may never self-approve a skip. On the owner's instruction the Orchestrator created `.grugops/test-skips.md` with zero rows. That grants no skip: `skip-integrity.js --skip-count 0` exits 0, and any skipped test still exits 1 and comes to the owner. QE reports skip counts; only the owner adds rows.

Not yet answered: the CAP-001 re-plan confirmation (note 20261127T225939Z-tech-lead-decision-fe34970e), and approval of proposed ADR-0027.
