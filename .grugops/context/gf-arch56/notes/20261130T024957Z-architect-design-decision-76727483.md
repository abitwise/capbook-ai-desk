---
id: 20261130T024957Z-architect-design-decision-76727483
kind: decision
by: architect-design
at: 2026-11-30T02:49:57.899Z
verified_by: 
confidence: high
refs:
  - CAP-092
  - ADR-0026
supersedes: 
seal: sha256:888bbd15ef9b2005b611a77f2c67e1413401d63ba5f3a7ac4324c8c20c9d6de7
---

Architect/Design, subtask gf-arch56, 2026-11-30. CAP-092: init into a target directory that cannot be written. Sources: CAP-092 (open design point), BA/PM note 20261130T024523Z-ba-pm-decision-7ea85845 (context gf-plan60), my gf-arch55 ruling 20261130T024035Z-architect-design-decision-e8d11f37. Code read on local main ba6a8ac (init.ts, git.ts, docs/commands.md) and on grugops/ticket-to-pr-CAP-087 b822b09 (read.ts errnoOf, cap087-qe.test.ts). Only ADR-0026 edited (lines marked "(gf-arch56)"). No ticket, board, queue or code touched; nothing committed.

**Within the existing rules. No owner proposal.** Same code, same exit, init's order keeps its five steps, errno-in-message pattern of gf-arch53/gf-arch55.

## Measured on ba6a8ac (replaces the ticket's UNKNOWN - verify)
Scratch copy by git archive + tar, node_modules symlinked, `tsc -p tsconfig.build.json` (exit 0), built CLI `dist/cli/index.js`, Node 26.12.1, git 2.53.0, Linux, uid 1000. Targets under the OS temp dir, outside any repository (`git rev-parse` fails there). Each run under `timeout`, node `--max-old-space-size=4096`; modes restored by trap; copy removed; nothing left running. Snapshot = `find -printf '%M %s %p'` of the target's parent.

| Target | Exit | Output | Written |
|---|---|---|---|
| empty, 0500, text | 1 | stderr `capdesk: GIT_FAILED: git could not create the repository` / `  hint: make .git a git repository or remove it, then run init again`; stdout empty | nothing |
| empty, 0500, --json | 1 | stdout `{"as_of":"2026-11-30","command":"init","data":{},"errors":[{"code":"GIT_FAILED","hint":"make .git a git repository or remove it, then run init again","message":"git could not create the repository"}],"ok":false,"warnings":[]}`; stderr empty | nothing |
| empty, 0555 | 1 | identical to 0500, both forms | nothing |
| empty, 0300 | 1 | `INTERNAL_ERROR`, message `EACCES: permission denied, scandir '<path>'`, 11 `  stack:` lines (on stderr in both forms) | nothing (CAP-091's case) |

Two more cases, found while probing (both are accepted targets under gf-arch21):
- 0500 target holding only an empty git repository: exit 1 `INTERNAL_ERROR`, `EACCES: permission denied, mkdir '<target>/.capdesk'`, 10 stderr `  stack:` lines. Nothing written.
- 0500 target holding an empty `.git` directory (not a repository): git (`rev-parse` fails, `init -q` succeeds into the writable .git) writes about 20 entries into `.git` (HEAD, config, description, hooks/*.sample, info/exclude, objects/, refs/), then the same `INTERNAL_ERROR` with stack. **A refused init writes** (NFR-10 and gf-arch21 order notes broken).
- git's own stderr at 0500/0555 (not echoed by capdesk): `<target>/.git: Permission denied`, git exit 1. Node `accessSync(<target>, W_OK)`: throws `EACCES` at 0500 and 0555.

## Ruling (ADR-0026, bullet "(gf-arch56) A target that cannot be written")
- **Code and exit:** `INIT_TARGET_NOT_EMPTY`, exit 2, exactly one error, `data.entries` `[]`, no `  entry:` line. Reused as CAP-091 reused it: init's target-check code, the remedy lies in the target directory.
- **Place:** no new step. The last check of step 5: on an existing target that step 5 would otherwise accept (no entry other than `.git`, no history), `accessSync(<dir>, constants.W_OK)`. Failure refuses there. It runs before the `mkdirSync(book, {recursive})` and before `gitInit`, so it writes nothing (no probe file, no mtime change). A missing target is not checked (unchanged; creation failure stays INTERNAL_ERROR, gf-arch21). Coming last keeps BOOK_EXISTS, the gf-arch55 refusals, a non-empty target's entries and the history message unchanged at every mode.
- **Message:** `cannot write to the target directory (<ERRNO>): <dir>`. `<ERRNO>` from errnoOf (CAP-087; `^[A-Z][A-Z0-9_]*$`, else UNKNOWN): `EACCES` on Linux at 0500/0555, `EROFS` on a read-only file system. `<dir>` the resolved `--book` path, last. No Node or git text, no stack.
- **Hint:** `check that the directory can be written, then run the command again` (names neither .git nor init).
- **Rejected (in ADR Alternatives):** mapping git's failure afterwards (no errno from a subprocess; the empty-.git case writes before failing; GIT_FAILED names git with exit 1); a write probe (writes, changes mtime, can leave residue); a new code; the check first in step 5 or before step 4 (loses entries, history message, BOOK_EXISTS); reusing the gf-arch55 message/hint (misnames the fault).
- **Residuals (accepted):** access uses the real uid/gid (capdesk never changes them); root passes, so tests skip as root; a mode change between check and git still gives today's GIT_FAILED/INTERNAL_ERROR; a git fault in a writable target (git missing) stays GIT_FAILED, out of scope.
- Does not decide Security's cross-command named-refusal question on CAP-079; it is init-only and follows the gf-arch53/gf-arch55 pattern, so it should not conflict.
- macOS errno: UNKNOWN - verify.

## Final criterion 1 wording for BA/PM, CAP-092
1. **Given** an empty target directory at 0500 and at 0555, a target at 0500 holding only an empty git repository (`git init`, no commit), and a target at 0500 holding an empty `.git` directory, **when** `capdesk init` runs on it in text mode and with `--json`, **then**:
   - it exits 2 with exactly one error, code `INIT_TARGET_NOT_EMPTY`;
   - the message is `cannot write to the target directory (EACCES): <dir>`, with `<dir>` the resolved target path, last;
   - the hint is `check that the directory can be written, then run the command again`; the text `make .git a git repository` appears 0 times and the code is not `GIT_FAILED` or `INTERNAL_ERROR`;
   - `data.entries` is `[]`, and text mode has no `  entry:` line;
   - no `  stack:` line, no `mkdir` or `scandir` text and no git output appear;
   - the snapshot is equal before and after (no `.capdesk`, no `.git` created, and the empty `.git` stays empty).

BA/PM's call: the two `.git` cases widen the ticket title's "empty target" to "a target step 5 accepts". I recommend keeping them in criterion 1 (the same one check fixes them, and the empty-`.git` case is a write on refusal today). If BA/PM keeps CAP-092 to the empty target, they need their own ticket. Suggested addition to criterion 2: a non-empty target at 0500 still lists its entries with today's not-empty message, and a book at 0500 still gives BOOK_EXISTS. Scope: `src/core/book/init.ts` only (git.ts unchanged), `docs/commands.md` init paragraph (gains the case; its GIT_FAILED sentence stays true for a writable target). No existing test asserts the old text (grep `could not create the repository|make .git a git` over test/ on main and the CAP-087 branch: 0 hits).

## Merge order (for the Tech Lead)
1. CAP-087 (Ready for UAT, exports errnoOf from read.ts) first.
2. CAP-091 next: same lines of init.ts (steps 4 and 5) and it imports errnoOf.
3. CAP-092 last, on top of CAP-091: it appends to step 5 and must reuse errnoOf, not add a second one. It does not overlap CAP-009 or CAP-090.

ADRs: ADR-0026 (gf-arch56; gf-arch55 "Not covered" line points to it). NFRs: NFR-10, NFR-14. No NFR file added.
