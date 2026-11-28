---
id: 20261128T223132Z-tech-lead-decision-aa75e1c6
kind: decision
by: tech-lead
at: 2026-11-28T22:31:32.169Z
verified_by: 
confidence: high
refs:
  - CAP-007
supersedes: 
seal: sha256:4a4c21f2140252ff10ebb46c851bfd0079c19b9b30375bae2639d1324084f70e
---

Confirmed: yes

Workflow 04 step 15, gate-failure stop at `checkpoints.exhaust_self_fix_budget` default `block` (the key is absent from .grugops/factory.config.json). Tech Lead, subtask cap-007-tl3, 2026-11-28.

- Move note: 20261128T222004Z-tech-lead-decision-82060276 (Move: re-plan, senior, CAP-007, Cause-id 20261128T221518Z-orchestrator-failed-attempt-5797c327). It answers failed-attempt 20261128T221518Z-orchestrator-failed-attempt-5797c327 (Cause: gate) and QE verdict 20261128T221424Z-qe-e2e-observation-1490b1b5.
- Answer note: 20261128T223048Z-orchestrator-decision-3e84ddaa. The Orchestrator recorded it. It says "CAP-007 yes, fix" answers the move note above, and that the owner was shown the move and asked for a yes or no.
- Human: Olger Oeselg (owner), 2026-11-28, answered yes. His words, verbatim, as the answer note records them: "CAP-007 yes, fix ; CAP-056 and CAP-055: accept both". Only "CAP-007 yes, fix" belongs to this confirmation. The CAP-056 and CAP-055 part is about other matters and is not part of it.

How this was recorded: the same as 20261128T172914Z-tech-lead-decision-4f4af79a. This host has no gate stamp, so note.js refuses findings, and at `context.human_admission: off` a human stamp is prose-tier only. So this is a `decision` note with no stamp. The note ids are named here in the body, because refs carry only ticket, ADR, NFR ids and file paths.

Effect: the re-plan in the move note is confirmed and now counts. Move count for CAP-007 after this:
- the one other move is spent (re-plan 20261128T222004Z-tech-lead-decision-82060276);
- the escalation is unspent, but nothing is above senior;
- 0 of 3 hand-offs used.
If CAP-007 blocks again, the options are used up and the next step is a hand-off to the role whose job covers the cause.
The plan in the move note stays as written. This note changes nothing in it.

Adapter: grugops-software-engineer-senior, ref cap-007. Branch grugops/ticket-to-pr-CAP-007, continue from head 5941e89.

Fix tasks to run, as written in the move note (its full G/W/T cases are the bar):
- Test integrity (checkpoints.test_integrity: block): test/core/book/writer-qe-gaps.test.ts (5941e89) and test/core/book/writer-qe.test.ts (6c6d189) stay byte-unchanged. No skip, no `it.fails`, no loosened assertion, no longer timeout. A disputed QE test is recorded in a note, never edited. No new error code: every new refusal is `PATH_REFUSED` with a fixed reason, path in `file` only.
- F1 (gap 1, commit scope). src/core/book/git.ts. Split the one path list: a stage set (scoped paths on disk or in the index, computed before staging; `git add -A --` only when non-empty, ledger always included) and a commit set (scoped paths in the index after `add` or in HEAD, plus the ledger) passed to `git commit --`. Keep `--literal-pathspecs`, explicit --git-dir/--work-tree, identity fallback and hooks unchanged. Tests: git.test.ts plus the QE red test.
- F2 (gap 2 plus gap 4a, identity rules on the resolved path). src/core/book/paths.ts. Compute the resolved book-relative path (realpath of the deepest existing ancestor plus remaining segments, relative to realpath(root)). Apply the `.git` and reserved-path rules (case-insensitive) to both the spelled and the resolved path. Widen the `.git` rule to any segment. A final-component symlink may be refused conservatively; the engineer records the choice. In-book containment-only symlinks stay allowed. Tests: paths.test.ts plus the 2 QE red tests.
- F3 (gap 3, atomic stale-lock break). src/core/book/lock.ts. Invariant: a lock is removed only by its owner, or by a breaker that under mutual exclusion re-reads the same stale content it judged; at most one holder; ENOENT on unlink is not an error; a crash mid-break fails safe as BOOK_LOCKED. Suggested mechanism: an O_EXCL break guard under `.capdesk/scratch/` (created if absent, added to the writer-reserved set), re-read and byte-compare, remove the guard in `finally`; an existing guard gives BOOK_LOCKED. The guard path is a Tech Lead default for the Architect to ratify. Tests: lock.test.ts plus the QE red race test and a 2-process 30-round variant (0 forks).
- F4 (gap 5, step-4 conflicts into step 3). src/core/book/writer.ts (and paths.ts if preferred). Refuse before any write: a non-directory existing ancestor (ENOTDIR), a write or delete whose target is a directory (EISDIR), parent and child in one change set. Remove a leftover own-name temp file before `openSync(temp, "wx")`, keeping `wx`. Tests: writer.test.ts.
- F5 (gap 6, init on an empty non-repo `.git/`). src/core/book/init.ts and gitInit in git.ts. Run `git init -q` when `.git` is absent or not a valid repo (`rev-parse --git-dir` via the explicit-flags helper). Prepare git before creating `.capdesk/`. The `.capdesk/` mkdir stays non-recursive (BOOK_EXISTS on a race). `.git` symlink or outside gitfile behaviour unchanged (gap 8, routed). Tests: init.test.ts.
- GIT_FAILED hint stays "the next successful write commits them"; the engineer names the ignored-paths exception (gap 4b, routed) in the PR.
- Routed items (gap 4b, 7, 8, 9, 10, 11, Security/NFR residuals, the three human-run PR records) stay as the move note routes them. Gap 7 must be ruled before CAP-007 reaches Ready for UAT.

Gate, as written in the move note:
- lint, typecheck and build exit 0.
- `npm test`: 0 failed, including all 4 tests in writer-qe-gaps.test.ts and the 9 in writer-qe.test.ts. Lines >= 80 on the green run.
- `node scripts/check-licences.mjs` ok. Prettier clean on changed files.
- Skip count N measured (expected 0); skip-integrity reports "No findings."
- Race stability: `npx vitest run test/core/book/writer-qe-gaps.test.ts` 10 times in a row, all green, plus the F3 2-process 30-round test. Counts recorded.
- Self-fix budget: quality.self_fix_attempts = 2 rounds, then BLOCKED with a failed-attempt note.
- Then QE re-review (step 12), then Security/NFR review with the routed items. No gate stamp on this host, so results go in observation notes.

Next (Orchestrator): step 16 may now run.
1. Move CAP-007 from Blocked to Ready for Dev, and add the re-plan line (citing 20261128T222004Z-tech-lead-decision-82060276 and this note) to the ticket's Tech Lead plan section.
2. Queue grugops-software-engineer-senior under a new id (not cap-007-dev; never re-pend a done subtask), ref .grugops/context/cap-007/.
