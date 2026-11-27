---
id: 20261127T215247Z-architect-design-decision-1a2af88e
kind: decision
by: architect-design
at: 2026-11-27T21:52:47.568Z
verified_by: 
confidence: high
refs:
  - EPIC-001
  - ADR-0009
  - ADR-0010
  - ADR-0011
  - ADR-0012
  - ADR-0013
  - ADR-0014
  - ADR-0015
  - NFR-01
  - NFR-03
  - NFR-04
  - NFR-08
  - NFR-10
  - NFR-14
supersedes: 
seal: sha256:34a4c3e132425186270c5454184de73acd30f3683fcbe378b53141e4c39df1af
---

gf-arch2 design summary: the M0 structural gaps the System Analyst raised are closed by ADR-0009 to ADR-0015. Each ADR has its own decision note in this context. The design (2026-11-27-capbook-ai-desk-design.md) still governs, and none of these decisions reopens an owner decision in design section 18.

MODULE MAP IMPACT (the ADR-0002/gf-arch module map itself is unchanged)
- src/core/book: guarded-writer step 2a, a doctor scan with the blocking set (ADR-0011); the adopt class table (ADR-0011); the optional `approval` field on ledger entries (ADR-0012); the head check under the lock (ADR-0014).
- src/core/instruments (new, next to positions and prices): the upsert merge, validation and sleeve-unknowns change set (ADR-0009). It produces change sets and never writes.
- src/core/artifacts: stored vs derived refs in verify; the kinds `changes`, `stale` and `inbox`; the required-blocks table per kind; the one-as-of check; supersedes checks (ADR-0010, ADR-0013).
- src/core/runs: the single open run, abandon, finish outcome and REVISION_LIMIT (ADR-0013).
- src/core/positions: --source, --map, saved mappings, accounts[].as_of, NO_CHANGE (ADR-0014).
- src/core/prices: --correct with history; the selection hash excludes history (ADR-0015).
- src/cli: new flags --approval/--approval-file, --expect-head, --source, --map, --correct/--reason, --since, policy validate --instruments; new commands `instruments set` and `run abandon`.
Seams: block kinds stay one renderer per kind. Inbox sources plug into the `inbox` kind as derived refs, so BA/PM's SA-Q15 answer changes data, not structure. The approval field is where the M1 journal links in.

NEW ERROR CODES (all exit 2, book unchanged): SLEEVE_UNKNOWN, SLEEVE_IN_USE, OUT_OF_BAND_PENDING, NOT_ADOPTABLE, APPROVAL_REQUIRED, APPROVAL_NOT_APPLICABLE, APPROVAL_MODE_UNSUPPORTED, ARTIFACT_BLOCK_MISSING, AS_OF_MISMATCH, RUN_OPEN, RUN_NOT_OPEN, SUPERSEDES_INVALID, REVISION_LIMIT, MAPPING_CONFLICT, INSTRUMENT_UNKNOWN, AS_OF_BEFORE_HEAD, HEAD_MOVED, NOTHING_TO_CORRECT. New warnings (exit 0): NO_CHANGE, SLEEVES_UNCHECKED. Existing verify codes are reused; no new BLOCK_* code is added.

NFR IMPACT (owners unchanged)
- NFR-10 (tech-lead): every new refusal is exit 2 with no bytes changed. The NFR-10 byte-compare test must cover each new code.
- NFR-03 (tech-lead): approvals are hash-chained with their write; every block input has a ref; the status-pack sections are enforced by verify.
- NFR-04 (security-nfr): instruments set and adopt are gated and refused under readonly; a pending out-of-band edit blocks writes.
- NFR-01 (tech-lead): derived refs use canonical JSON; the `changes` default base is a pure read; stale ages are date arithmetic on the as-of.
- NFR-08 (security-nfr): the ledger now holds owner approval text and stays in the private book.
- NFR-14 (security-nfr): --map and mapping files are schema-checked untrusted input.
- No new NFR. Per-write doctor-scan cost is unmeasured and has no design target (UNKNOWN - verify, M2).

TEST STRATEGY IMPACT: each ADR lists its tests. Cross-cutting: golden files for the three new block kinds and the changed position-version shape; a ledger-replay assertion after a scripted setup (one approval per confirmed item); the NFR-10 byte-compare test extended to every new code; the round-trip slice uses the longest begin line (about 430 bytes).

MIGRATION IMPACT: none. This is greenfield and the book format is free to change until M7 (ADR-0006).

BOARD: no CAP tickets exist yet (BA/PM is cutting them in gf-tickets), so no In Design -> Ready for Dev move. Tickets blocked only on SA-Q27 or SA-Q28 can now name ADR-0009 or ADR-0010. No decision is one-way, so none is BLOCKED for a human.
