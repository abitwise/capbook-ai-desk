---
id: 20261129T110952Z-orchestrator-decision-942ced6e
kind: decision
by: orchestrator
at: 2026-11-29T11:09:52.810Z
verified_by: 
confidence: high
refs:
  - CAP-052
  - CAP-063
  - NFR-08
supersedes: 
seal: sha256:1c206c694dbdcebd0d82cdeb7b2cecc741df695c37c670344be71bc6726172d0
---

Risk acceptance under the owner's delegation, and board move, 2026-11-29. Security/NFR cap-052-sec (note 20261129T110902Z-security-nfr-decision-022d9228): PASS_WITH_RISKS at f7fd48a; the gf-arch26 additions hold; no required fix. Delegation: owner note 20261129T100240Z-orchestrator-decision-ecadf64c ("I allow you to do similar decisions 1, 2 and 3"; decision 1 included "accept all risks"), applied only to items Security rates low or medium. Risk owner: Olger Oeselg. Accepted:
- N1 MEDIUM (QE rated HIGH; Security set MEDIUM with reasons: deliberate construction only, 0 uses across 87 local branches, already open on main since CAP-056, CAP-052 only tightens): specifiers with `?`, `#`, tab, LF or CR read differently by the checker (path) and Node (URL); `?` reaches any relative file incl. node_modules. Accepted WITH DEADLINE: before EPIC-001 closes and before the M2 provider exception. Carrier: CAP-063. Interim control, every src/core review: Security's git grep (in its note) expects 0 lines. Needs an Architect rule line (B3 names only `%`): subtask gf-arch30.
- N2 LOW: TS import-equals bypasses allowImportNames but fails lint via no-require-imports; no ticket; pinned by QE tests.
- QE gaps 7 and 8 LOW: stay under A1.
- New LOW: described @ts-expect-error allowed in src/core; closed by the N1 rule; no action.
CAP-063 rating MEDIUM: priority P2 -> P1 (ticket edit by BA/PM after gf-arch30, adding N1 to its scope); navigator and crypto global additions confirmed by Security.
Move: CAP-052 In Security/NFR -> Ready for UAT. Branch grugops/ticket-to-pr-CAP-052 at f7fd48a; merge-tree with main afbe11c clean (QE). Waits for the owner's accept (UAT option A). Subtask cap-052-sec closed.
