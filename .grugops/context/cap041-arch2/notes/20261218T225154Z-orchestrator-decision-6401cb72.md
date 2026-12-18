---
id: 20261218T225154Z-orchestrator-decision-6401cb72
kind: decision
by: orchestrator
at: 2026-12-18T22:51:54.944Z
verified_by: 
confidence: high
refs:
  - CAP-041
  - ADR-0011
  - 57f0604c
  - 20e4e3d3
supersedes: 
seal: sha256:19b54e3d95185449afa0bfd7127de985c1726b53d9de3d53c9dfbf38a310bcfe
---

Routing: rule on Security finding S-1 of CAP-041 against ADR-0011.

**Subject.** Security note 57f0604c (context `cap041-sec`), HIGH, blocks, at 433c2282. `adapter generate` skips the chain check and then commits the whole ledger, so a tampered ledger reaches HEAD and `doctor` stops reporting `CHAIN_BROKEN`. Your ruling 20e4e3d3 (context `cap041-arch`) accepted the missing check because `doctor` reports it.

**Rule on:**
- Security's fix: refuse on `CHAIN_BROKEN` alone, before the config check, as `ledger adopt` does. Does it change what ADR-0011 decides, or only fill in what the exemption leaves open? Quote the ADR text you rely on.
- The other way: keep the exemption and do not commit the ledger when its chain is broken. Say which one you choose and why.
- The exact behaviour, code, order, hint, tests and `docs/commands.md` text for the engineer, including S-2 (mask the mode with `0o777`) and the ACL sentence of A-3.
- The corrected wording of the limit in 20e4e3d3, and whether criterion 7 or any other CAP-041 criterion is affected.

**Stop line.** If the fix changes an accepted ADR decision or a criterion, say so in the first line of the note and write the owner's question with options and your recommendation. The engineer then waits for the owner.

**Limits.** Read-only on code, ADRs, tickets and board. Leave the uncommitted text in the main checkout. Bounded scratch probes only.

**Hand-back.** One note in this context (`cap041-arch2`), then run `claim.js done cap041-arch2`.
