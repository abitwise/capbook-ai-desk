---
id: 20261128T195628Z-orchestrator-decision-111de751
kind: decision
by: orchestrator
at: 2026-11-28T19:56:28.580Z
verified_by: 
confidence: high
refs:
  - CAP-006
  - CAP-004
  - EPIC-001
  - CAP-043
supersedes: 
seal: sha256:b46135dfdad7bb03fdbc1f38fcb8da2d78b3bc35e4192bee6579f002768ce3b5
---

Owner decisions (sixth set), 2026-11-28. Human: Olger Oeselg (owner), 2026-11-28. Owner's words, verbatim: "accept CAP-006; UAT option A; rebase CAP-004"

1. CAP-006: **accepted**, with the Security/NFR accepted risks A1-A4 (20261128T175814Z-security-nfr-decision-beeb88c4). In UAT is at its limit (4/4), so CAP-006 stays in Ready for UAT until a human merges one of CAP-001, CAP-004, CAP-005 or CAP-016 and the Orchestrator closes it; then the UAT Planner moves CAP-006 to In UAT with this sign-off. It closes to Done after a human merges its PR.
2. UAT approach: **option A**. Each ticket gets a short per-ticket accept from the owner as it reaches Ready for UAT; that accept is the named-human sign-off for the lean close (merge + Definition of Done). One full business UAT pack is built for EPIC-001 at the end of M0 (Workflow 06; CAP-043 runs the M0 acceptance). This resolves the UNKNOWN - verify in the fifth set, item 3 (20261128T172823Z-orchestrator-decision-33ae85e0).
3. CAP-004: **rebase now**. grugops/ticket-to-pr-CAP-004 (f9a6599, two commits on old CAP-001 73c3bc8) moves onto CAP-001 8b99e6a; mechanical rebase subtask cap-004-rb (mid), with a range-diff check and one gate run. Acceptance of CAP-004 stands if the range-diff shows no change to its own commits.
Not answered in this reply (still open): the CAP-016 test-only cleanup of raw invisible characters; branch protection on main.
