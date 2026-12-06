---
id: 20261129T101433Z-tech-lead-decision-2f04ef20
kind: decision
by: tech-lead
at: 2026-11-29T10:14:33.107Z
verified_by: 
confidence: high
refs:
  - CAP-007
supersedes: 
seal: sha256:e777672ff21ac4f3d796fb5190b668319b7521d993fa1551a4302da2d1ec93d0
---

Resolved: accepted

Tech Lead check under Workflow 04 step 17, CAP-007, subtask cap-007-tl6, 2026-11-29. It checks the diff behind `Resolved:` note 20261129T101041Z-software-engineer-decision-220944f6, which answers my hand-off 20261128T231835Z-tech-lead-decision-4a25662a (Cause-id 20261128T231508Z-orchestrator-failed-attempt-69530f3c). Evidence: engineer observation 20261129T101044Z-software-engineer-observation-309d01f5 and the Orchestrator's clean-room re-check 20261129T101140Z-orchestrator-observation-19e27d09 (gate green, 1102/1102).

I read the diff with `git diff ff1d081 grugops/ticket-to-pr-CAP-007` (head a6b8fff; commits 71f7a75 and a6b8fff; 9 files, +343/-21) without checking anything out. I re-ran no tests and relied on the gate numbers in the two notes above.

## Against the plan
- H1 (R1, required): met. In open.ts, notABook lstats `.capdesk` (isDirectory) and `.capdesk/ledger.jsonl` (isFile). Any other result gives the same NOT_A_BOOK message and hint. The book root is not lstat-checked. Tests in test/cli/book.test.ts cover all five H1 G/W/T cases: symlink inside the book, a `--book` symlink allowed, a symlink to an outside copy (key not in output), and a ledger that is a directory or missing. The two book-sec tests now pass.
- H2 (R1): met. In config.ts, loadConfig lstats first. A non-regular file gives fileFault "the config file is not a regular file", with no field and no content. ENOENT still gives "missing". The CLI test asserts code, file and message, no `field`, and the key absent from the output.
- H3 (optional): built. readLedger and appendEntry open with O_NOFOLLOW. ELOOP stays a thrown error, which the plan allows. appendEntry keeps the same mode (0o666) and the same O_CREAT|O_APPEND semantics as the old "a".
- H4 (R2, fix now): met, exactly as Security ruled in 7df29340. The fold drops U+200C-U+200F, U+202A-U+202E, U+206A-U+206F and U+FEFF, then applies toUpperCase().toLowerCase(). The NTFS name is cut at the first colon, then trailing dots and spaces are stripped. `.git` or `git~1` in any segment is refused. A path equal to or under ledger, lock, lock.break or scratch is refused, and that includes scratch itself. The optional trailing-dot alias strip of reserved names is built. Every refusal is PATH_REFUSED with a fixed reason and `file`. paths.test.ts and writer.test.ts carry Security's full refused and allowed lists, plus extras. Non-ASCII characters are built with String.fromCodePoint.

## Hard rules
- book-sec.test.ts, writer-qe.test.ts, writer-qe-gaps.test.ts and writer-qe2.test.ts: `git diff ff1d081 <head>` is empty for all four.
- Removed test lines: only three import-list lines, each re-added with more names. Added lines contain no skip, todo, only, it.fails or timeout.
- No new error code. Exported signatures of open.ts, config.ts, ledger.ts and paths.ts are identical before and after. RESERVED and the new fold, ignorable and ntfsName helpers are module-private.
- ADR-0002, src/core: the only new imports are lstatSync and constants from node:fs. No process.env, node:os or node:util. No clock. No new dependency.
- Not Fundamental. No requirement, ADR, rule or checkpoints value changed. R2 fills ADR-0004 rule e, which handed the spelling set to Security's ruling.

## Scope
- Every changed src line traces to H1-H4. One adjacent line changed in paths.ts: `"\u{0}"` became `String.fromCodePoint(0)`. Behaviour is identical, and the line follows the team rule from Security and QE that no backslash-u escape is written. I accept it and do not count it as a defect.
- Nothing from the follow-ups (QE gaps 2 and 3, K2, K7) leaked in.

## The two engineer choices
1. Writer re-check before takeLock, not built. Accepted: the plan made it optional, and in M0 no caller skips the gate. Every opensBook command passes bookGate, which is spec-driven. init is the only mutating command without opensBook, and it lstat-refuses an existing `.capdesk` (BOOK_EXISTS), then creates `.capdesk` itself with mkdirSync. One correction to the engineer's residual: O_NOFOLLOW guards only the last path component. So for a future core caller that skips the gate, a symlinked `.capdesk` directory lets the lock, the break guard, readLedger and appendEntry all go through it, not only the lock files. Security sets a deadline for the re-check (see below).
2. Config path that is a directory now gives CONFIG_INVALID (exit 2) instead of a thrown EISDIR (INTERNAL_ERROR, exit 1). Accepted, not Fundamental. The plan's own fixed message, "not a regular file", covers it. It matches the ADR-0026 pattern for book files the core reads: a state.yaml or instruments.yaml that is not a regular file gives that file's own refusal code, not INTERNAL_ERROR. A bad config is fixable by the owner, so a refusal with a hint fits better than an internal error. No ADR row pinned the old outcome, and no existing test asserted it. Pointer for the Architect's next ADR-0026 amendment (doc only, no code): line 101 lists "missing or not parseable YAML". Add "or not a regular file".

## For QE (short re-review, In Review)
- The config-is-a-directory change is pinned only at core level, with toMatchObject on the message. Decide whether a CLI row (exit 2, CONFIG_INVALID, file `.capdesk/config.yaml`) is needed.
- No CLI-level test pins H3's ELOOP -> INTERNAL_ERROR exit 1. The plan allows the thrown error. It is reachable only in the K4 race window.
- R2 refuses more than before on Linux. The colon cut and the trailing-dot strip also apply to reserved names, so `.capdesk/lock:x`, `.capdesk/scratch.` and `.capdesk/ledger.jsonl.` are refused. A dotless i folds to `i`, so `.g` + U+0131 + `t` is refused too. Confirm none of these blocks a legitimate path. `notes/10:30.md` stays allowed.
- loadConfig lstats, then reads. The swap window between the two is K4-class (owner risk), not new.
- Not run on macOS or Node 24.11: UNKNOWN - verify, pending the CAP-004 CI matrix.

## For Security/NFR (re-check R1 and R2; no other re-review asked)
- R1: confirm the gate refusal (H1 and H2) and H3. Rule on the writer re-check residual as corrected above. My suggested deadline: before the first core caller that opens a book outside the CLI bookGate, such as an unattended or scheduled run.
- R1, low: a planted `.capdesk/lock` or `lock.break` symlink. Both are created with "wx" (O_EXCL), which does not follow a link. readLock follows one, but lock content is never echoed (the messages are fixed), and unlink removes the link, not its target.
- R1: `.capdesk/state.yaml` still has no reader on this branch. The pointer for its first reader stands.
- R2: confirm the implementation matches 7df29340, and run the R2 tests on macOS CI (APFS case folding).
- R2, for the Architect after Security confirms: ADR-0004 rule e still says `UNKNOWN - verify`, and item 3e lists the old spelling set. Record the ruling there. CAP-008's chain path check must use the same spelling function. spellingFault is module-private today, so exposing it is a CAP-008 plan item.

## Next
The Orchestrator moves CAP-007 out of Blocked to In Review for QE's short re-review of ff1d081..a6b8fff. After that, Security/NFR re-checks R1 and R2 (In Security/NFR). No new dev tasks. The level is unchanged (senior), and this pass recorded no move. I made no edits to the board, tickets, queue or code.
