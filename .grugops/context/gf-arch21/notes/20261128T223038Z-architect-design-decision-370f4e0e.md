---
id: 20261128T223038Z-architect-design-decision-370f4e0e
kind: decision
by: architect-design
at: 2026-11-28T22:30:38.985Z
verified_by: 
confidence: high
refs:
  - CAP-007
  - ADR-0004
  - ADR-0006
  - ADR-0007
  - ADR-0020
  - ADR-0026
  - NFR-03
  - NFR-10
  - NFR-14
  - CAP-012
  - 20261128T213939Z-tech-lead-decision-0ac65d46
  - 20261128T215952Z-software-engineer-observation-cf09e24a
  - 20261128T221424Z-qe-e2e-observation-1490b1b5
  - 20261128T222004Z-tech-lead-decision-82060276
  - memory-bank/50-decisions/ADR-0004-ledger-and-guarded-writer.md
  - memory-bank/50-decisions/ADR-0006-book-layout-m0.md
  - memory-bank/50-decisions/ADR-0007-cli-contract-m0.md
  - memory-bank/50-decisions/ADR-0020-book-config-and-forced-role-load.md
  - memory-bank/50-decisions/ADR-0026-remaining-m0-error-codes.md
supersedes: 
seal: sha256:a6ac4459fa60d753ac464915bd8f5a9323b7bea7ee8b52e8f923e4e9bac2a490
---

Architect rulings on the CAP-007 open points (subtask gf-arch21). Branch read: grugops/ticket-to-pr-CAP-007, head 5941e89 (git show). Sources:
- Tech Lead plan 20261128T213939Z-tech-lead-decision-0ac65d46 (Q1-Q7);
- engineer report 20261128T215952Z-software-engineer-observation-cf09e24a ("Defaults built");
- QE verdict 20261128T221424Z-qe-e2e-observation-1490b1b5;
- Tech Lead re-plan 20261128T222004Z-tech-lead-decision-82060276 (Q8, Q9, F3 guard, gap 7).
No code, ticket or board edited. Each ruling is written into the ADR that owns it, marked gf-arch21, with Status and Rollback lines. No new error code.

## Rulings
- Q1, which paths init creates: CONFIRMED, as built.
  - Ledgered at genesis: .capdesk/config.yaml, .capdesk/state.yaml, .gitattributes, .gitignore, instruments.yaml ([]) and unknowns.yaml ([]).
  - Created empty, not ledgered: policy/, positions/, imports/mappings/, prices/, reports/, runs/ and .capdesk/scratch/.
  - Not written: strategy.md, strategy-digest.md, profile.md, policy.yaml, content-addressed files, .capdesk/install.json and .capdesk/kit/.
  - The ADR-0006 tree is the layout, not init's list. ADR-0006 (gf-arch21).
- Q2, state.yaml: CONFIRMED. Exactly two keys, `policy` and `positions`. Each is a full sha256:<64hex> id or null, and init writes null for both. The names match the manifest fields. ADR-0006 (gf-arch21).
- Q3, codes: CONFIRMED as named.
  - PATH_REFUSED: error, exit 2.
  - FILE_IMMUTABLE: error, exit 2.
  - GIT_FAILED: error, exit 1 (ADR-0007: "1 ... git").
  - LOCK_BROKEN: warning.
  - No existing code fits. ADR-0004 (gf-arch21) item 1.
- Q4, init's check order: CONFIRMED: usage, PROFILE_DENIED, DISPATCH_SETTING_INVALID, BOOK_EXISTS, INIT_TARGET_NOT_EMPTY. Nothing is written or created before all of them pass. ADR-0026 (gf-arch21).
- Q5, the init target: CONFIRMED.
  - A missing target is created with its parents, as `git init <dir>` does.
  - A target that exists and is not a directory gives INIT_TARGET_NOT_EMPTY, with a fixed message naming the caller's path and data.entries [].
  - A mkdir failure is exit 1 INTERNAL_ERROR (I/O).
  - ADR-0026 (gf-arch21).
- Q6, refusalText: CONFIRMED.
  - It is optional on CommandSpec and runs in text mode only.
  - Its lines go to stderr after the problem lines. When the gf-arch17 cut line is present, the refusal text comes after it.
  - Values go through the value escape (CAP-055), and the whole of stderr through the document pass.
  - It never writes a `capdesk:` line. A non-string return is INTERNAL_ERROR.
  - ADR-0007 (gf-arch21).
- Q7, approval_mode: CONFIRMED as an interim rule. CONFIG_INVALID with field approval_mode until CAP-012. CAP-012 plan T3/T4 registers APPROVAL_MODE_UNSUPPORTED and changes that one expectation as a planned contract change. ADR-0020 (gf-arch21).
- Q8, paths git refuses to record (QE gap 4b): RULED, and it CHANGES one Tech Lead default. Principle: every path the writer accepts is one git can record. ADR-0004 (gf-arch21) item 2:
  - a. `.git` in any segment, case-insensitive (re-plan F2, as planned).
  - b. NEW: PATH_REFUSED when any existing component below realpath(root) is a symbolic link, the final one included, wherever it points.
    - Measured with git 2.53.0: `add -A -- in/x` through an in-book symlink exits 128 ("beyond a symbolic link"). So the plan T4 / re-plan F2 allowance "in/x via an in-book symlink is ok" would jam auto-commit forever.
    - This closes gap 2 by construction.
    - The engineer's paths.test.ts case "allows a path through a symlink to a dir inside the book" flips to PATH_REFUSED. That is a planned contract change for the PR.
  - c. NEW: .capdesk/scratch/ and everything under it is reserved for the writer, case-insensitive. ADR-0006 says scratch is not ledgered, and no core command writes there.
  - d. NEW: step 5 runs `git add -A -f`, so a ledgered path is committed even when the book .gitignore, a nested .gitignore, .git/info/exclude or core.excludesFile ignores it. Measured: `add -A` of an excluded path exits 1, `add -A -f` exits 0, and a pathspec commit then records it.
  - e. git's protectNTFS/protectHFS spellings of .git (QE gap 11): Security/NFR. UNKNOWN - verify.
  - With a-d in place, the GIT_FAILED hint "the next successful write commits them" holds with no gap 4b exception.
- Q9, deleting a path that never existed (QE gap 10): REFUSE. PATH_REFUSED with file naming the path and a fixed reason, nothing written, no entry. "Never existed" means lstat finds nothing. Why:
  - No M0 command deletes. ADR-0009 says "M0 has no delete", and ADR-0011 refuses to adopt a deletion. So this is a core bug, and the refusal makes it loud.
  - A recorded entry would claim a change that did not happen.
  - Dropping the delete would change the caller's change set silently.
  - It sits with the F4 checks. ADR-0004 (gf-arch21) item 3.
- F3 break guard: CHANGED from .capdesk/scratch/ to `.capdesk/lock.break`. ADR-0004 (gf-arch21) item 4. Why:
  - (1) scratch is the agent drafting area. Agents write and clear it directly, and deleting a held guard mid-break reopens the two-writer window.
  - (2) .capdesk/ always exists, while scratch is untracked and missing in a clone.
  - (3) doctor ignores scratch, so a crash-leftover guard (BOOK_LOCKED forever) would be invisible. At .capdesk/lock.break, doctor reports it as FILE_UNTRACKED.
  - What follows:
    - No .gitignore line is added. Every add and commit is limited to ledgered paths, so the guard never enters a commit.
    - The path joins the writer-reserved set, case-insensitive.
    - A BOOK_LOCKED caused by the guard carries a fixed hint naming .capdesk/lock.break and saying to remove it when no capdesk process runs.
    - The guard is never auto-broken. The F3 invariant and mechanism stand.
- QE gap 7 code (init on a repository with history, assuming the scope stands): INIT_TARGET_NOT_EMPTY, the existing code. ADR-0026 (gf-arch21).
  - History means `git for-each-ref` lists at least one ref, or `git rev-parse --verify -q HEAD` resolves. Both are read-only, through the explicit --git-dir/--work-tree helper.
    - Measured with git 2.53.0: an empty repository gives no ref and HEAD exit 1. A repository with a commit lists refs/heads/master. An orphan HEAD lists refs/heads/master while HEAD exits 1. An empty .git/ directory exits 128.
  - A .git that is not a repository has no history for this check. Exit 128 is neither a refusal nor INTERNAL_ERROR, and F5 handles that .git.
  - One error in all cases. data.entries holds the non-.git entries, which may be []. The message gives the count when there are entries, plus fixed text "the git repository already has commits" when there is history. The hint is unchanged.
  - If BA/PM reads the scope to accept history, the history bullet goes and nothing else moves.
  - Gap 8 (a .git symlink or gitfile pointing outside) is not ruled here: Security/NFR.

## ADR files changed (amendments marked gf-arch21)
- memory-bank/50-decisions/ADR-0004-ledger-and-guarded-writer.md (Q3, Q8, Q9, break guard): Status, step 2 and step 5 sentences, a new section, Alternatives, Consequences, Rollback.
- memory-bank/50-decisions/ADR-0006-book-layout-m0.md (Q1, Q2): Status, the paragraph "What init writes", Consequences, Rollback.
- memory-bank/50-decisions/ADR-0007-cli-contract-m0.md (Q6): Status, an Output bullet, Alternatives, Rollback.
- memory-bank/50-decisions/ADR-0020-book-config-and-forced-role-load.md (Q7): Status, a rule 1 bullet, Alternatives, Consequences, Rollback.
- memory-bank/50-decisions/ADR-0026-remaining-m0-error-codes.md (Q4, Q5, gap 7): Status, a new section, Alternatives, Consequences, Rollback.

## Impact on the CAP-007 fix round (re-plan 20261128T222004Z)
- F2: add rules b and c. Drop the G/W/T "in -> <root>/data, in/x ok"; it is now PATH_REFUSED.
- F3: the guard path is .capdesk/lock.break, not .capdesk/scratch/. No mkdir of scratch is needed in lock.ts.
- F1: the add uses -f (rule d).
- F4: add the missing-delete refusal (Q9).
- Gap 7: one init task (the history check). It depends on the BA/PM scope confirmation.
- Every change is local to src/core/book (paths.ts, git.ts, lock.ts, writer.ts, init.ts). No exported signature changes, no new code, no new dependency.
- The QE acceptance tests (writer-qe.test.ts, writer-qe-gaps.test.ts) stay byte-unchanged and remain the bar. Nothing here contradicts them.

## NFR
- NFR-14: rules a-c tighten it.
- NFR-03: Q9 means no no-op entries.
- NFR-10: every new refusal is exit 2 with the book unchanged.
- Owner of the residuals: Security/NFR, at the CAP-007 review. Items: rule e (gap 11), gap 8, and the crash-mid-break residual (a leftover guard gives BOOK_LOCKED until it is removed by hand).

## Not checked
- macOS and Node 24.11 behaviour of rules a-d (CI matrix). UNKNOWN - verify.
- git versions older than 2.53.0 for `add -A -f` with --literal-pathspecs. UNKNOWN - verify; the CAP-004 CI matrix runs the tests.
