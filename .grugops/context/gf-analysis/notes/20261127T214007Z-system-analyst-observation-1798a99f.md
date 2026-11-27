---
id: 20261127T214007Z-system-analyst-observation-1798a99f
kind: observation
by: system-analyst
at: 2026-11-27T21:40:07.099Z
verified_by: 
confidence: high
refs:
  - EPIC-001
  - FEAT-007
  - FEAT-008
  - req:FR-25
  - req:NFR-02
  - ADR-0005
  - 2026-11-27-capbook-ai-desk-design.md
supersedes: 
seal: sha256:b46454befb741a8a653ecb19a87ed05f05ed69fe9eeb1573fa6cfbd0df81ff2f
---

M0 behavior map, part 1: actors, flow spine, dispatch and routing (System Analyst, Workflow 00 step 7). Scope is EPIC-001, FEAT-001 to FEAT-008. Source: design sections 4, 6, 8.1, 9-12, 17. Detail and edge-case tables are in the `## Behavior` section of each FEAT file. SA-Qn labels refer to the open-questions note in this context.

ACTORS
- Owner: the only approver. Confirms policy, profile and positions in setup; resolves unknowns in update. Places no trades in M0.
- Desk Lead (agent): routes, sequences roles, holds gates, announces dispatch mode, has run start/finish called, writes the closing message. Never analyses, computes or approves.
- Strategist (setup), Bookkeeper (setup, update), Portfolio Analyst (status), Compliance Checker (before an artifact reaches the owner).
- Core CLI `capdesk`: the only writer of the book; computes; builds packs; renders, verifies, stores.
- Book: a private git repo plus the ledger. Git is an external dependency.
- Harness plus generated adapter (Claude Code, Antigravity CLI).
- Out-of-band editor: the owner by hand, or an agent with file tools. `doctor` detects it.

FLOW SPINE, the same in every M0 workflow
route -> choose and announce mode -> `run start` -> for each role: core builds pack (hash into manifest) -> role works -> role submits ONE artifact through the core -> returns path + one-line status -> Compliance verdict into manifest -> owner gate where the workflow has one -> `run finish` -> closing message (done / needs a decision / next). Files are the handoff: the Desk Lead passes paths, never content.

DISPATCH (FEAT-008)
Mode = role-load if the force setting is on OR the adapter capability statement says the harness cannot spawn; else spawn. Read from the capability, never the harness name. Recorded in the manifest. Role-load: the Desk Lead loads the role file and pack, works, submits, drops the role. The book outputs are the same as spawn mode; only the manifest mode differs. Limit: the core cannot observe spawning, so the manifest mode is the Desk Lead's declaration. The M0 exit check ("manifest records the dispatch mode") proves the declaration only (SA-Q21).

ROUTING (FR-25, FEAT-007)
- No book: setup. Skills are named capdesk-setup, capdesk-update, capdesk-status (ADR-0005).
- Ambiguous between workflows with different consequences: ask back.
- A workflow M0 lacks: say it is unavailable. Proposed: do not improvise, because that would produce numbers outside the core (UNKNOWN - verify).
- status before setup is complete: proposed route to setup (UNKNOWN - verify).

M0 EXIT, TRACED
The exit needs, per harness, setup then status, ending with `verify` exit 0 on the status pack and the dispatch mode in the manifest; 3 runs. It depends on every FEAT-001 to FEAT-008 path above, but on neither JSON import nor the interview path (see the decision note and SA-Q20).
