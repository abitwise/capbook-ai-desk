---
id: 20261127T214007Z-system-analyst-observation-9d8ffd9c
kind: observation
by: system-analyst
at: 2026-11-27T21:40:07.156Z
verified_by: 
confidence: medium
refs:
  - FEAT-002
  - FEAT-003
  - FEAT-007
  - req:FR-01
  - req:FR-02
  - req:FR-03
  - req:NFR-10
  - ADR-0006
  - ADR-0007
supersedes: 
seal: sha256:84dfc5de87beed8b6a09743db9569a334f66db7de19e97cdb89afe95db9428f7
---

M0 behavior map, part 2: setup and update flows, position versioning (FEAT-002, FEAT-003, FEAT-007). Structure follows ADR-0006 and ADR-0007. Full edge-case tables are in FEAT-002.md and FEAT-003.md under `## Behavior`.

SETUP (Strategist -> Bookkeeper -> Compliance; owner gates: policy/digest/profile, then positions)
Pre: kit and adapter installed (ADR-0005), capdesk runs, a target directory (what the "example book" is: SA-Q2).
1. Route.
2. No book: `init` BEFORE `run start`, because the manifest lives in the book.
3. Strategist pack (`--run`). The owner picks the one preset (interview: SA-Q20). Drafts go to `.capdesk/scratch/`: strategy, policy, digest, profile, instrument entries.
4. `policy validate <draft>` before the owner sees the policy.
5. Owner gate 1, item by item. Only then: `policy set`, and `artifact submit` for kinds strategy, strategy-digest, profile. Confirmation rules: the decision note in this context. Compliance per gate or only at the end: SA-Q5.
6. Instrument entries are written; no M0 command does this (SA-Q27).
7. The Bookkeeper loads first positions via the update path; owner gate 2.
8. A compliance-verdict artifact; run finish; closing message.
Observable end: `policy validate` exit 0; digest and profile stored with a recorded confirmation; every instrument has one sleeve or an unknown entry; version 1 with parent null; manifest with roles, pack ids, dispatch_mode, verdict; `doctor` exit 0.
Failures: owner rejects -> nothing in the book. Targets not summing to 1 within 1e-9, an unknown key, or a sleeve name not in the policy -> exit 2 naming the field. Missing sleeve -> an unknown, not an error; compute shows the gap. Unknowns do not block setup (design 7.4 day 1 lists "unknowns to resolve").

UPDATE (Bookkeeper -> Compliance; owner gate: resolves unknowns; reconciliation is M1)
Import: `positions import <file> --account <id> --dry-run` against the head -> Bookkeeper pack holds the dry-run result -> owner confirms or declines -> apply only if the head is unchanged since the dry run -> new version (account replaced, other accounts byte-identical, parent = previous head, origin = import + raw file hash) -> raw file stored once, mapping saved -> Compliance -> manifest.
Conversation path: `positions add` scoped to one account; the agent does no arithmetic; dry-run diff; owner confirms; new version. Cash effect and partial sells: SA-Q8.
Version rules (design 9.2, invariant 2): full snapshot including cash; immutable; corrections are new versions; diffable; all-or-nothing.
Edges:
- A row whose account differs from --account, or a semicolon/decimal-comma file -> exit 2 (ADR-0006).
- A symbol not in the master is unmappable -> the whole import is refused (ADR-0006); how the instrument then gets added: SA-Q27.
- Content identical to the head -> proposed "no change", no version.
- Duplicate rows, or a currency differing from the master -> UNKNOWN - verify.
- An unmapped row both refused with exit 2 (book unchanged) and written to unknowns.yaml -> BLOCKED, SA-Q1.
