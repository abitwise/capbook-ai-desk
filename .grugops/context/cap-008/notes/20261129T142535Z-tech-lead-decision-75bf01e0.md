---
id: 20261129T142535Z-tech-lead-decision-75bf01e0
kind: decision
by: tech-lead
at: 2026-11-29T14:25:35.998Z
verified_by: 
confidence: high
refs:
  - CAP-008
  - ADR-0004
supersedes: 
seal: sha256:209906a24de1fb6090ddd7bcf80ce0f432b56a7015ba0ad18c153aedb9a5e94b
---

Tech Lead plan amendment, CAP-008 `doctor` (Workflow 04 step 2), subtask cap-008-tl9, 2026-11-29. This note amends plan gf-tl6 (note 20261129T000235Z-tech-lead-decision-6bcd448b) as amended by cap-008-tl7 (note 20261129T111336Z-tech-lead-decision-a57b64bb) and cap-008-tl8 (note 20261129T120538Z-tech-lead-decision-9fc78faf). It replaces none of them. Every part not named below stands. It takes in Architect gf-arch35 (note 20261129T142059Z-architect-design-decision-21e330aa; ADR-0004 gf-arch24 item 2, sub-bullet "(gf-arch35)") and BA/PM gf-plan34 criterion 29 (note 20261129T142344Z-ba-pm-decision-4238a8dd).

Result: dispatchable, NO split. Level SENIOR, adapter `grugops-software-engineer-senior`. Sum 10, unchanged (scores below).

Sources read: `note.js read cap-008` (exit 0); the gf-arch35 and gf-plan34 notes; CAP-008.md criteria 13, 26 and 29, Size and priority, and Readiness (read only); CAP-066 Tech Lead note 20261129T142401Z-tech-lead-decision-f0e8d74d (T1 constant name, read only). git: `main` = 63dfea3 (merges CAP-007 at 537ee92 and CAP-052 at 63dfea3); `grugops/ticket-to-pr-CAP-015` = ab20f31.

## A. T6 change (replaces cap-008-tl8 section E, "until then T6 passes no limit")
T6, src/core/book/doctor.ts, the install step:
- Read `.capdesk/install.json` with `readBookFile(root, ".capdesk/install.json", {limit: BOOK_FILE_MAX_BYTES, io})`.
  - `BOOK_FILE_MAX_BYTES` (65536) is the shared constant that CAP-066 T1 exports from src/core/book/config.ts. That is the CAP-066 plan's suggested name. If the CAP-066 engineer renames it, T6 imports the new name.
  - doctor.ts holds no literal 65536. The message text is built from the constant.
- On `too-large`, produce exactly one finding:
  - code `INSTALL_DRIFT`;
  - `file: ".capdesk/install.json"`, with no `field`;
  - the INSTALL_DRIFT hint (gf-tl6 names);
  - message `the install file is larger than 65536 bytes`.
- Then treat the file as a misshapen list: decode nothing, parse nothing, read no listed path, and leave installIgnored empty. Go on to scanBook as for a list that is not JSON.
- The other reasons are unchanged. `missing` means no check. `not-regular` and `unreadable` give INSTALL_DRIFT naming install.json (criterion 26). A file of up to 65536 bytes is decoded, parsed and checked as before (R2 shape).
- `limit` on readBookFile comes from cap-008-tl8 E: whichever of CAP-008 and CAP-067 lands first builds it. It is a hard prerequisite of this step either way. CAP-066 is already a hard prerequisite, so the constant adds no new dependency.

## B. Criterion 29 to test (exact files, G/W/T)
test/helpers/doctor.ts (in scope already, T8): add `padInstall(list, size)`. It serialises a valid install list naming `AGENTS.md` with AGENTS.md's real sha256, then pads it with ASCII spaces after the closing brace to exactly `size` bytes. JSON.parse accepts trailing whitespace, so 65536 is still valid JSON. Write it through the existing install fixture's write path, so install.json is ledgered.
- UNKNOWN - verify: whether the CAP-007 test write path accepts a 65537-byte file. If it does not, write the file by hand. Install.json then also gives its own FILE_UNTRACKED. Criterion 29 says "include", so it holds either way. The engineer records which path was used.

test/cli/doctor.test.ts (dist, real fs and git; T7):
- Given a fresh book, AGENTS.md present in the root, and `padInstall(.., 65537)`. When `capdesk doctor --json` runs. Then:
  - exit 2;
  - exactly 1 INSTALL_DRIFT has `file` `.capdesk/install.json`, no `field`, the INSTALL_DRIFT hint, and message `the install file is larger than 65536 bytes`;
  - 0 INSTALL_DRIFT name `AGENTS.md`;
  - exactly 1 FILE_UNTRACKED names `AGENTS.md`;
  - the T8 snapshot is unchanged.
- Given `padInstall(.., 65536)` instead. Then no finding carries `larger than 65536 bytes`, there is no INSTALL_DRIFT and no FILE_UNTRACKED naming AGENTS.md (it is install-ignored), and the exit equals that of the same book with the unpadded list.

test/cli/doctor-seam.test.ts (in-process run() with the `io` seam, cap-008-tl8 C):
- Given the 65537-byte case and an `io` recorder that counts bytes returned by `read` per opened path, and logs every `open`. When `doctor --json` runs. Then:
  - the bytes read from `.capdesk/install.json` are at most 65537;
  - no `open` names `AGENTS.md` (the criterion 13 open recorder);
  - the findings equal the dist run's.
- Given the 65536-byte case. Then install.json is read in full (65536 bytes), and AGENTS.md is opened once for its hash.

test/core/book/read-walk.test.ts: the generic `limit` and `limit + 1` cases from cap-008-tl8 C stand. Nothing is added there.

Criterion map line, added: 29: test/cli/doctor.test.ts (result and the 65536 boundary), test/cli/doctor-seam.test.ts (byte count and open recorder).

## C. Review check, added (no new tool)
- `git grep -n "65536" -- src/core/book/doctor.ts` gives 0 lines.
- `git grep -n "install.json" -- src/core/book/doctor.ts` shows the one readBookFile call, and that call passes `limit`.

## D. Split (declined, unchanged)
If the declined split were ever taken (Workflow 04 step 15, `Move: split`), criterion 29 goes with the non-git half, CAP-008. That half is criteria 1 to 8, 10 to 18, 22, 23 and 25 to 29. Criterion 29 is the install read in T6. It uses no git, no HEAD prefix, no UNCOMMITTED and no GIT_FAILED. The git half stays criteria 9, 19 to 21 and 24. The BA/PM size line still lists up to 28. BA/PM left it as written because the split is declined, and I did not edit it.

## E. Scope and floor
- Scope: still 21 files (10 src, 1 docs, 10 test and helper). No new file.
  - doctor.ts gains the import, the limit and the mapping.
  - docs/commands.md (in scope) lists the new INSTALL_DRIFT message in the doctor section.
  - test/helpers/doctor.ts, test/cli/doctor.test.ts and test/cli/doctor-seam.test.ts gain the cases above.
- Floor, added: install.json is never held beyond 65537 bytes, and nothing from an over-bound file is decoded, parsed or opened.
- Dropped (nobody asked): a separate install.json constant; a new code; bounding the ledger read or the streamed hashes (gf-arch32 keeps them unbounded); the CAP-041 size measurement (that is CAP-041's UNKNOWN - verify).

## Scores (re-checked)
- F1 files touched = 2: 21 files, unchanged.
- F2 spec completeness = 1: the call, the constant, the result, the fixed message and the G/W/T are named. Still open, low: the constant's final name (CAP-066) and the write-path detail in B.
- F3 risk surface = 2: tags unchanged (security, test integrity, concurrency, config, public interface). The bound narrows the NFR-04 output and memory surface and adds no tag.
- F4 novelty = 1: precedents are CAP-066's bounded config read and T5's `too-large` mapping. There is no new mix.
- F5 test burden = 2: two fixtures on existing layers and helpers.
- F6 blast radius = 2: unchanged. readBookFile `opts.limit` was already planned (tl8 E).
- Sum 10. Rule 6 (8-12) gives senior, and rule 7 (F3 = 2) agrees. The score holds.

## Start rule and branch state
- Local main is 63dfea3 and holds CAP-007 and CAP-052.
- CAP-015 is at Ready for UAT on `grugops/ticket-to-pr-CAP-015` (ab20f31).
- CAP-066 is being planned now (cap-066 note f0e8d74d).
- The start rule is unchanged. Pull CAP-008 when CAP-007, CAP-066 and CAP-015 are all on main, and branch `grugops/ticket-to-pr-CAP-008` from main. The tl8 F early start and merge order stand.
- Today 2 of the 3 are missing (CAP-066 and CAP-015), so CAP-008 is not pullable yet.

## Board and ACTIONS
- CAP-008 stays in Ready for Dev.
- Nothing else was edited: no board, ticket, queue, ADR or code. Nothing was committed, and claim.js was not run.
- ACTION Orchestrator: the CAP-008.md `## Tech Lead plan` pointer does not yet name this note. Route that one-line pointer edit if wanted. I did not make it, per this subtask's limits.
