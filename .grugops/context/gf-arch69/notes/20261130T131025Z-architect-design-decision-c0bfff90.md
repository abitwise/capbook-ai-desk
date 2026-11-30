---
id: 20261130T131025Z-architect-design-decision-c0bfff90
kind: decision
by: architect-design
at: 2026-11-30T13:10:25.013Z
verified_by: 
confidence: high
refs:
  - ADR-0004
  - CAP-104
  - ADR-0011
supersedes: 
seal: sha256:91331a9dbb0cb399359bdd82917a19143e2589baec700b08e848700c6d98827e
---

Architect/Design, subtask gf-arch69. Rules two LOW follow-ups of the CAP-104 reviews: Security/NFR R-104-S1 (note 20261130T130027Z-security-nfr-decision-cb12bfe9) and QE G3 (note 20261130T125339Z-qe-e2e-decision-026bbc43). ADR-0004 and ADR-0011 are amended, with each line marked "(gf-arch69)". Neither ruling blocks CAP-104. Both go in one follow-up ticket after CAP-104 merges.

## R-104-S1 (replace refs cloak the check): ruled, within the rules
- **Decision.** `src/cli/index.ts` sets `process.env.GIT_NO_REPLACE_OBJECTS = "1"` once, before `run`, next to `GIT_NO_LAZY_FETCH`. Every git child inherits it: doctor, step 2a, step 5's reads, `add` and commit, and the owner's hooks. No git argument changes. The core still reads no `process.env` (ADR-0002 rule 1). This uses the same placement and reasoning as gf-arch48.
- **Measured** 2026-11-30 on CAP-104 head cc76770, built in a scratch worktree, with git 2.53.0, Node v26.12.1 and Linux. Every command was bounded. The worktree has been removed.
  - The probe: a pre-commit hook raced `unknowns.yaml` and ran `git replace <raced> <ledgered>`.
  - As built: init exited 0. HEAD's real blob is `raced`. doctor listed only FILE_MODIFIED, which reproduces Security's result.
  - With the one line added: init exited 1 with exactly the gf-arch67 pair, and doctor listed FILE_MODIFIED and UNCOMMITTED.
  - The full suite with the line passes: 223 files, 5290/5290. **No existing test moves.**
  - The variable works on presence alone, so `GIT_NO_REPLACE_OBJECTS=0` also disables replacement (measured).
  - A repository's `core.useReplaceRefs=true` does not re-enable it, whether set in the config or with `-c` (measured).
  - git v2.11.0 already honours it: `environment.c` `setup_git_env` checks `getenv(NO_REPLACE_OBJECTS_ENVIRONMENT)`, read at that tag. So there is **no version floor**.
- **Rejected or not taken up:**
  - `--no-replace-objects` on gitRead: it moves 11 tests in 2 files (Security measured this), and it covers the reads only, not `git()`'s add and commit.
  - A fixed `env` option: already rejected by gf-arch48.
  - `GIT_CONFIG_NOSYSTEM`, `GIT_CONFIG_GLOBAL` and a forced `core.hooksPath`: none of them touches a replacement ref, and the hooks belong to the owner.
- **Residual (LOW, accepted, owner architect-design):**
  - The owner's own `git show` still reads through replacement refs and can disagree with doctor. The docs gain one sentence pointing to `git --no-replace-objects`.
  - In-process core callers (the tests) do not get the variable. This is the same as for GIT_NO_LAZY_FETCH.
  - It needs `.git` write access, which can already rewrite history.
- **Within the rules.** No new code, hint, exit, stored format or version floor. The owner is not needed.

## G3 (a ledger-file race exits 0, and the CHAIN_BROKEN hint restores the raced copy): ruled, within the rules; the owner signs the moved test lines
- **Decision: qualify the hint. Do not extend the check after the commit.**
  - `CHAIN_HINT` in `src/core/book/scan.ts` changes to: `copy .capdesk/ledger.jsonl out of the book first, as it may hold entries that git lacks; then restore it from git and run capdesk doctor again`.
  - The text is fixed ASCII and holds no path beyond the fixed ledger name that the old hint already held (NFR-14).
  - It does not name adopt, so the gf-arch58 rule still holds.
  - The message, file, line, code, exit and order are unchanged.
  - Step 2a errors, the read warnings and adopt's CHAIN_BROKEN refusal all pick up the new hint. OUT_OF_BAND_PENDING is unchanged.
- **Why not extend the check to HEAD's ledger blob:**
  - It does not remove the trap. The pair's hint sends the owner to doctor, and doctor's hint was the trap.
  - commitBook holds parsed entries, not bytes. The expected bytes = the entryLine of each entry, which is valid only because step 2a's canonical rule 3c passed. The alternative is to change commitBook's signature.
  - It would move the exact read-sequence pin in cap104-qe.test.ts.
  - Detection is already one command away (gf-arch67 item 6).
  - It may come later as hardening.
- **Existing test pins it moves.** Measured at cc76770 with only CHAIN_HINT changed: 7 tests fail across 4 files, and 5283 pass. Each line needs the owner's sign-off by name:
  - `test/cli/doctor.test.ts` :221 and :369;
  - `test/cli/out-of-band-read.test.ts` :164;
  - `test/core/book/rule-f.test.ts` :47-48, the constant (3 tests follow it);
  - `test/core/book/scan.test.ts` :357.

  The Tech Lead re-reads these line numbers after CAP-104 merges.
- **If the owner refuses**, the ticket ships the R-104-S1 line alone, and G3 stays open as a known LOW gap.
- **Not covered:** the permission-fault hint (EACCES) stays with CAP-079 (gf-arch55). If CAP-079 changes the hint, it moves the same lines again.

## Ticket shape (for BA/PM; no ticket edited here)
- **One ticket:** P2, size S, branched from main after CAP-104 merges. Deadline: before EPIC-001 (M0) closes, the same as R-S4 (gf-arch67).
- **Code:** one line in `src/cli/index.ts`, plus the `CHAIN_HINT` value in `src/core/book/scan.ts`.
- **Docs (`docs/commands.md`):**
  - the CHAIN_BROKEN hint line (:131 at cc76770). Once CAP-097 is on main, the cap097-docs guard requires it;
  - the recovery steps;
  - one sentence on replace refs.
- **New tests:**
  - the replace-ref probe through the built CLI: pair, exit 1, doctor UNCOMMITTED;
  - a PATH git-shim test that every git child sees `GIT_NO_REPLACE_OBJECTS=1`, even when the parent has it unset or set to 0, modelled on cap008-doctor-qe3;
  - the new hint is ASCII;
  - the G3 hook case gives CHAIN_BROKEN with the new hint at doctor and at the next write.

## NFRs
- NFR-03 keeps the R-104-S1 caveat until the ticket merges.
- NFR-14 PASS (fixed ASCII).
- NFR-15: no change.
- NFR-10: no change.
