---
id: 20261213T124954Z-architect-design-decision-5bbf6501
kind: decision
by: architect-design
at: 2026-12-13T12:49:54.935Z
verified_by: 
confidence: high
refs:
  - CAP-024
  - CAP-025
  - CAP-026
  - ADR-0030
  - ADR-0006
  - ADR-0026
  - NFR-10
  - NFR-14
  - NFR-15
  - 3a144dc3
  - 20261213T124700Z-orchestrator-decision-ec49dd78
  - 20261213T124936Z-architect-design-observation-ba49a0be
supersedes: 
seal: sha256:149fcc72d111450bf11b0cb3e85e71e28cbad9d2d0c507916d709507008f772f
---

# Architect/Design: ADR-0030 decision 7 accepted as option A (owner M1); writer tiers, order and refusal pinned for the BA/PM fold (task cap-024-arch3)

ADR-0030 amended at commit 3a144dc3 on `grugops/planning`, edits marked "(cap-024-arch3)". Only ADR-0030 changed. Facts: observation 20261213T124936Z-architect-design-observation-ba49a0be.

## What changed in ADR-0030
- Status: decision 7 accepted, option A, owner-approved 2026-12-13 (note 7b655264). One "Amended" paragraph records this.
- Decision 3 group 5 step 4: after the build, the decision 7 check runs at the reserve tier (bytes, then parse work), and the write follows only when both pass.
- Decision 7 is now the accepted rule. Options B and C are reduced to one "Rejected" line, each with its residual.
- Consequences: a CAP-024 criteria list for decision 7, a registry and docs line (no new code), a CAP-025 line, and NFR-14 and NFR-15 lines. Rollback: removing the check or dropping the reserve needs the owner.

## The rule BA/PM writes criteria from (decision 7)
- Tiers. Full is 16777216 bytes and `PARSE_WORK_MAX` (144179200). Reserve is 15728640 bytes and 135168000 parse work, each derived once from the imported constant. A manifest at exactly a limit is accepted. Only one above it is refused.
- Writers and tiers:
  - CAP-024 `startRun` (run start): reserve.
  - CAP-024 `addToRun` (packs or roles, artifacts, proposals, verdicts): reserve. These are in CAP-024 as library functions, so they get the check now.
  - CAP-024 `finishRun` (run finish): full. CAP-025's finish outcome goes through it, so it inherits.
  - CAP-025 `run abandon`: full, calling the same check. Not CAP-024.
  - CLI callers of the additions (CAP-026 and after): reserve, inherited through `addToRun`.
  - A later writer outside these functions states its tier by amendment.
- Order. Earlier checks pass (decision 3 steps 1 to 3 for start, the group 2 read for finish and additions). The writer builds the exact bytes with `stringifyBook`. Then the byte check. Then the parse-work check, only if the byte check passed, so a manifest over both gets the byte message only. Then the write. CAP-024 has no dry run, and a later dry run runs the same check.
- Refusal: exit 2, exactly one `VERSION_TOO_LARGE`, no file, line, field or data. Messages: `the new run manifest would be larger than <limit> bytes` (15728640 for start and additions, 16777216 for finish and abandon; the number comes from the constant), and `the new run manifest would need more parse work than the read limit allows`. Hint: `a run manifest holds one run's records; finish or abandon this run and start a new one`.
- Nothing written: the book is byte-identical. Start creates no `runs/<id>/` and no manifest, and finish and additions leave the manifest's bytes unchanged. No writer adds a ledger entry or a commit, and `HEAD` does not move.
- One check function, with limits that can be made smaller in tests (precedent: `prices set` `Limits`). Its name and place are the Tech Lead's call.

## Open items (none block the BA/PM fold)
- CAP-025 (its next Ready check): the finish outcome copies verdict reasons, so `run finish` can be refused at the full tier, and abandon is then the way out. The reserve holds abandon only if `--reason` as written stays under 1048576 bytes and 9011200 parse work. Whether `--reason` needs a length rule is CAP-025's question. Per-platform argv limits: `UNKNOWN - verify`.
- Tech Lead (plan delta cap-024-tl2): whether a `VERSION_TOO_LARGE` pin in `test/core/codes.test.ts` moves (in gf-arch81 none did). A moved pin is one more E-line for the owner. Also whether the T6 heap child gains a near-limit `finishRun` case (NFR-15, `UNKNOWN - verify`).
- Orchestrator: the ADR-0006 Status pointer (cap-024-arch, line 55) and the ADR-0026 Status pointer (line 101) still say "owner item M1, not approved". Each needs one new pointer line ("M1 approved as option A, ADR-0030 decision 7, cap-024-arch3"). I did not edit them, because the ask limited the commit to ADR-0030. Route them, or allow a follow-up edit.

## NFR owners
NFR-10, NFR-14 and NFR-15 are unchanged in owner: tech-lead, with Security/NFR checking at the gate. No new NFR.

## Board
CAP-024 stays in Ready for Dev. Next, per the Orchestrator: cap-024-ba3 (fold the decision 7 criteria, remove the "Out of scope" write-check line), then cap-024-tl2 (plan delta), then dev, senior.
