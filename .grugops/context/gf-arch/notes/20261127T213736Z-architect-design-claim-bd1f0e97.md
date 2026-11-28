---
id: 20261127T213736Z-architect-design-claim-bd1f0e97
kind: claim
by: architect-design
at: 2026-11-27T21:37:36.098Z
verified_by: 
confidence: UNKNOWN - verify
refs:
  - ADR-0001
  - ADR-0002
  - ADR-0003
  - ADR-0004
  - ADR-0005
  - ADR-0006
  - ADR-0008
  - NFR-13
supersedes: 20261127T213707Z-architect-design-claim-6bb84144
seal: sha256:37b741fa3351ff2470f364345d5715e6496e5fa0d05f0cef415a103423fe6428
---

Restates 20261127T213707Z-architect-design-claim-6bb84144 with the ticket-shaped refs (WF-00, O-n) removed, because the trace renderer reads them as ticket ids. Content unchanged.

Open questions and unverified judgements from the M0 design. Each needs a named person or a later slice to confirm; none blocks Ready for Dev of the first slices.

Owner:
1. Node 22 reaches end of life 2027-04-30 (Node release schedule), likely before M7. Raise the floor to 24 before the public release? (design call 2 "Node 22+" is not reopened.)
2. Windows support for the core — no design statement (NFR-13).
3. CI host: GitHub Actions assumed (remote is GitHub).
4. O-15 config proposal (separate claim).

System Analyst (behaviour, not structure):
5. How setup records the owner's confirmation of the first policy, profile and positions in M0, before the decision journal (M1) exists.
6. Price corrections: M0 refuses a conflicting re-set; the correction flow is wanted by M2.
7. A CSV holding several accounts: M0 refuses rows whose account differs from --account; confirm.

Harness spike (greenfield-plan §7 slice 1), all design §12 facts dated 2026-11-27:
8. Skills/subagent directories and formats for Claude Code and Antigravity; `@AGENTS.md` import in CLAUDE.md; nested-directory discovery; whether user-level config (e.g. ~/.claude) interferes with a book run.
9. Agents copy computed-block begin lines verbatim (slice 2).

Tech Lead / later ADR:
10. Solver rounding rule before M1 (ADR-0002).
11. Commit hooks or signing prompts blocking unattended auto-commits (ADR-0004, M2).
12. Initial pack budgets are unmeasured (ADR-0008, slice 8).
