---
id: 20261215T151830Z-orchestrator-decision-2e23f8ee
kind: decision
by: orchestrator
at: 2026-12-15T15:18:30.118Z
verified_by: human:Olger Oeselg
confidence: high
refs:
  - .grugops/factory.config.json
  - AGENTS.md
  - ADR-0001
  - 28e33095
  - e7f26ea8
supersedes: 
seal: sha256:f15688bc4758d2b90867aa925afdc28fa3cf2845495122eb2817fad27ff18de7
---

Owner instruction from chat, 2026-12-15, verbatim: "ok let's do this way that: 1) push_main: false ; 2) add branch protection to github main ; 3) do PR-s, but not per ticket, more like after 10-15 tickets we will do one PR in Github ; 4) overrides of requirements would be something i would want to know still, but reduce stops for small approvals. ; 5) block for proceed_past_blocked_risk, override_finding_severity and accept_human_only_failure"

**1. Delivery.** Old value: no `delivery` key (kit default: flow pr, merger human, review agent, merge_style squash, push_main false, target main). New value: flow local-main, merger agent, review agent, merge_style merge, push_main false, target main. Local `main` is where tickets collect; GitHub `main` changes only through a batch pull request the owner merges.

**2. Checkpoints.** Removed `open_pr` (retired in kit 3.1.0). Stays `block`: proceed_past_blocked_risk, override_finding_severity, accept_human_only_failure (named by the owner); sign_off_acceptance and escalate_unadjudicable_result (they guard requirement changes); test_integrity and production_requires_human_confirmation (unchanged). Set to `notify`: escalate_stale_blocker, exceed_wip_limit, decide_accessibility_exception, exhaust_self_fix_budget.

**3. Batch pull request.** One GitHub pull request after every 10 to 15 landed tickets. The owner merges it with a merge commit, so local `main` and GitHub `main` keep one history.

**4. Orchestrator reading of "reduce stops for small approvals"; the owner may narrow it.**
- UAT acceptance moves from each ticket to the batch pull request. This replaces the per-ticket acceptance before a local merge (owner decision 2026-11-28).
- Edits to existing tests that loosen nothing, and declared test timeouts sized by the CAP-112 survey rule, no longer wait for the owner's signature by name. QE/E2E approves them, never the author, and the pull request lists them. This narrows ADR-0001 gf-arch72 and the "not delegated" list of note 28e33095.
- The owner is still asked before any change to a requirement: an acceptance criterion, the product design, an NFR target or an accepted ADR decision; and before an assertion is weakened or removed, a test is skipped, or a gate part of `vitest.config.ts` changes.

**5. WIP.** Ready for UAT goes from 4 to 15, because landed tickets now wait there for the batch pull request.
