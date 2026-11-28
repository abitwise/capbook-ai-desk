---
id: 20261127T215212Z-architect-design-decision-0cf584b3
kind: decision
by: architect-design
at: 2026-11-27T21:52:12.456Z
verified_by: 
confidence: high
refs:
  - ADR-0013
  - memory-bank/50-decisions/ADR-0013-run-lifecycle-and-revisions.md
  - ADR-0006
  - ADR-0007
  - EPIC-001
  - FEAT-005
  - FEAT-007
  - NFR-03
supersedes: 
seal: sha256:354a975f7f8ee01b0d7eaf9c7bf625d2df10385c045623d02193ec3bc38a5c6c
---

ADR-0013 run lifecycle and revisions: accepted. Answers System Analyst SA-Q18 and SA-Q19. File: memory-bank/50-decisions/ADR-0013-run-lifecycle-and-revisions.md. Amends ADR-0006 and ADR-0007.

- SA-Q19: one open run per book. `run start` while a run is open gives RUN_OPEN (exit 2), naming the open run. Passing `--run` for a run that is not open gives RUN_NOT_OPEN. A new command, `run abandon <id> [--reason]`, sets status `abandoned`; it is not gated and keeps stored artifacts. There is no clock-based expiry. The Desk Lead abandons a leftover run and reports it in its closing message.
- SA-Q18: artifacts are never rewritten or deleted. A revision is a new submission with front matter `supersedes: <path>`, valid only for the same run and kind, where the superseded artifact's latest verdict is FAIL, in a linear chain (else SUPERSEDES_INVALID). A chain allows at most 3 submissions per run (REVISION_LIMIT). The number 3 is the Architect's default, mirroring "two rounds then human"; the design gives no value. After the limit the Desk Lead hands back to the owner.
- Manifest changes: status takes open | finished | failed | abandoned; artifacts[] gains `supersedes`; a new field `outcome_reasons[]` is added. `run finish` sets `finished` when every chain-head artifact needing a verdict has PASS, else `failed` with reasons; it exits 0 either way.
- What the owner sees: the failed pack stays in reports/ with its verdict in the manifest, and the closing message quotes the FAIL reasons. SA-Q6 (whether such a pack belongs in reports/) stays with BA/PM. SA-Q5 (when Compliance runs) does not change this rule.
- M2 must revisit concurrency, since a monitor run can overlap an interactive one.
