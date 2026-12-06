---
id: 20261201T072609Z-ba-pm-decision-5e4dfdad
kind: decision
by: ba-pm
at: 2026-12-01T07:26:09.292Z
verified_by: 
confidence: high
refs:
  - CAP-116
  - CAP-111
  - CAP-107
  - ADR-0004
  - EPIC-001
supersedes: 
seal: sha256:adb7881b4c76207783a0bf445c193999858e9952df1def98615c0efd33df0547
---

BA/PM, subtask gf-plan84, 2026-12-01. Cut CAP-116, the follow-up ticket for R-111-SEC-1, from the Architect ruling gf-arch79 (note 20261201T072015Z-architect-design-decision-88b9a08a, "Follow-up ticket scope") and the ADR-0004 and ADR-0016 lines marked "(gf-arch79)". No NFR or ADR was edited. No probe and no suite was run.

## Ticket
- **CAP-116** "capdesk's git reads ignore core.useReplaceRefs=true on git 2.19 to 2.41 (R-111-SEC-1)". EPIC-001, FEAT-001. P2, size S (Tech Lead confirms). Backlog, DoR PASS.
- **Value.** On every git from 2.19.0 on, doctor and the write's reads give what git 2.42 and later give today, and the documented commands read what doctor reads (NFR-03). No git floor, so no platform is refused.
- **Base.** Main with CAP-111 merged (local main b5d2064, integration batch 30). Pull once CAP-111 is on the main the Orchestrator branches from. Deadline: before EPIC-001 (M0) closes.
- **Scope.** `src/cli/index.ts` only in src: append `'core.usereplacerefs=false'` to `GIT_CONFIG_PARAMETERS`, after one space when the inherited value is set and not empty, as the whole value otherwise; keep both `GIT_NO_*` variables. `docs/commands.md`: three texts verbatim from ADR-0004 gf-arch79 (the doctor sentence at line 121, sentence W at line 77, the Recovery bullet at line 206). `src/core` unchanged.
- **Out of scope.** CAP-061 (its D1 must keep both variables and this entry, last), a git floor, re-hashing, a CI job on old git (owner-level CI change), argv `-c`, first-place or COUNT entries.

## Acceptance (17 criteria)
- C1 the entry appended last; C2 only `src/cli/index.ts` changes in src, `src/core` diff empty.
- N1 a PATH git shim and a pre-commit hook log `GIT_CONFIG_PARAMETERS` for every git child of init and doctor: the entry is last with the parent's value unset, empty and `'user.name=x'` (kept, first). Red on the base with any git.
- N2 the built CLI's C1 cloak under 4 routes (repo config, `include.path`, `GIT_CONFIG_COUNT`, inherited `GIT_CONFIG_PARAMETERS`): doctor exits 2 `UNCOMMITTED` at `.gitattributes`.
- N3 an inherited `user.name`/`user.email` in `GIT_CONFIG_PARAMETERS` names init's commit author.
- N4 docs tests for the three texts; N5 red first.
- D1 to D4 exact docs texts, 3 lines changed, ASCII.
- E1 (path A) only O-1 to O-3 move; E2 (path B) nothing moves; E3 unedited guards (CAP-111 T1 `not.toContain`, T2, T3, CAP-107 A1/A2/A4, cap107-qe, cap097-docs, escape-source 19, commit-check 11, the 7 `execFileSync`-spy files).
- Q1 QE runs N2 on git 2.39.5 in `docker run --rm --network none node:22-bookworm`: 4 of 4 routes fail on the base, pass on the branch. Q2 the 3 failing cases of `test/cli/cap107-qe.test.ts:211` pass there (3 failed / 7 passed before, 10 of 10 after).
- G1 gates, no skip, N = 0.

## Owner items (path A; sign-off by name before merge, not yet given)
Lines at CAP-111 head 049dce2, unchanged at local main b5d2064, in `test/cli/cap107-chain-hint.test.ts`. Each inserts `-c core.useReplaceRefs=false ` after `--no-replace-objects `.
- O-1 line 253 (CAP-107 B6): `` expect(text).toContain(`git --no-replace-objects show HEAD:${LEDGER}`); `` becomes `` expect(text).toContain(`git --no-replace-objects -c core.useReplaceRefs=false show HEAD:${LEDGER}`); ``.
- O-2 lines 271 to 273 (CAP-111 T1; the value is on line 272): `` `git --no-replace-objects checkout HEAD -- ${LEDGER}`, `` becomes `` `git --no-replace-objects -c core.useReplaceRefs=false checkout HEAD -- ${LEDGER}`, ``.
- O-3 line 274 (CAP-111 T1): the same old and new value as O-1.
- **Path B** (owner declines): the commands stay, the bullet gains the ADR-0004 gf-arch79 sentence "On git older than 2.42, add `-c core.useReplaceRefs=false` after `--no-replace-objects` in both commands, because there a repository or user setting can turn replacement refs back on." No test line moves (gf-arch79 measured 25 of 25).

## Security/NFR
- NFR-03 target: on git 2.39.5, `UNCOMMITTED` on the C1 cloak in 4 of 4 routes and 0 false `UNCOMMITTED` in the 3 clean-book cases. Security/NFR review triggered: it confirms R-111-SEC-1 closes.

## Open (`UNKNOWN - verify`, not blocking)
- Which git CI's Ubuntu and macOS images and the owner's macOS machine ship.
- Whether any test outside the files gf-arch79 ran moves (full suite not run).
- Docker and the `node:22-bookworm` image on the QE host (R-116-3).

## Files
- New: memory-bank/plans/tickets/CAP-116.md.
- Edited: memory-bank/plans/board.md (Backlog row), memory-bank/plans/tickets/CAP-111.md (Board notes line naming CAP-116).
