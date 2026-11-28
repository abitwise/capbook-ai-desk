---
id: 20261127T215212Z-architect-design-decision-48f1c779
kind: decision
by: architect-design
at: 2026-11-27T21:52:12.309Z
verified_by: 
confidence: high
refs:
  - ADR-0010
  - memory-bank/50-decisions/ADR-0010-block-inputs-and-status-pack-blocks.md
  - ADR-0003
  - ADR-0006
  - EPIC-001
  - FEAT-006
  - FEAT-007
  - FEAT-004
  - NFR-01
  - NFR-03
supersedes: 
seal: sha256:176b8aeb3f7400db915799b365207cd68cc688291d5e052077df03d29374f30c
---

ADR-0010 block input classes and M0 status-pack blocks: accepted. Answers System Analyst SA-Q28, and the verify side of SA-Q29. File: memory-bank/50-decisions/ADR-0010-block-inputs-and-status-pack-blocks.md. Amends ADR-0003 and ADR-0006.

- Stored refs (`policy=`, `positions=`, `base=`) name immutable files. When one cannot be resolved, the result is BLOCK_INPUT_MISSING, which fails at submit and on any later verify.
- Derived refs (`prices=`, `instruments=`, `unknowns=`, and `doctor=` only if the M0 inbox includes doctor findings) are hashes of the selection the renderer read from mutable state. On a mismatch at submit, the result is BLOCK_STALE and the submit is refused. On a mismatch in a later verify, the result is a BLOCK_STALE warning naming the moved ref, and the re-render is skipped. This removes the existing ADR-0003 contradiction: a backfilled price was meant to give STALE, but step 3 gave INPUT_MISSING.
- Every input a renderer reads has a ref. All valuation kinds gain `instruments=`.
- There are three new kinds. `changes` has refs base and positions. It is a position and cash diff. Its default base is the positions id of the latest finished status run, or `none` ("No earlier status pack; nothing to compare."), and `--since` overrides that default. `stale` has refs policy, positions and prices. It shows close, FX and per-account positions dates with their age in days at the as-of. A judgement column is added only if BA/PM adds thresholds (SA-Q17). `inbox` has the unknowns ref, plus doctor if included. It shows one count per M0 inbox source, and BA/PM fixes those sources (SA-Q15).
- Verify now enforces two rules. First, a status-pack must contain changes, weights, drift, caps, cash-buckets, concentration, coverage, inbox and stale; a missing one gives ARTIFACT_BLOCK_MISSING. Second, every block's as-of must equal the front matter as_of, which must equal the run's as_of (AS_OF_MISMATCH). This settles FEAT-006's UNKNOWN on per-kind required sections.
- The marker stays at v=1 because only kinds and refs are added. Begin lines grow to about 430 bytes, and the round-trip slice should test with the longest one.
