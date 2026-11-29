---
id: 20261129T101041Z-software-engineer-decision-220944f6
kind: decision
by: software-engineer
at: 2026-11-29T10:10:41.406Z
verified_by: 
confidence: high
refs:
  - CAP-007
  - NFR-14
  - src/core/book/open.ts
  - src/core/book/config.ts
  - src/core/book/ledger.ts
  - src/core/book/paths.ts
supersedes: 
seal: sha256:81af0ca9a7f97ed94821b8fab9d4229fab9257b88cf9f171a98711f05f09c247
---

Resolved: hand-off 20261128T231835Z-tech-lead-decision-4a25662a (Move: hand-off to software-engineer, Cause-id 20261128T231508Z-orchestrator-failed-attempt-69530f3c), confirmed by 20261129T100347Z-tech-lead-decision-e5457cdc, R2 choice from 20261129T100240Z-orchestrator-decision-ecadf64c (fix now).

Workflow 04 step 17, Software Engineer (senior), subtask cap-007-r3, 2026-11-29. Branch grugops/ticket-to-pr-CAP-007, from ff1d081 to head a6b8fff (commits 71f7a75, a6b8fff). Not pushed, not merged.

What was built, against the plan as written:
- H1 (R1, required): src/core/book/open.ts notABook lstats `.capdesk` (must be a directory, not a symlink) and `.capdesk/ledger.jsonl` (must be a regular file, not a symlink). Anything else is today's NOT_A_BOOK, same message and hint. The book root is not lstat-checked, so a symlinked --book still works. Both red tests in test/cli/book-sec.test.ts now pass; that file is byte-unchanged.
- H2 (R1): src/core/book/config.ts loadConfig lstats the config first; a non-regular file (symlink, or a directory) gives CONFIG_INVALID through the existing fileFault, message "the config file is not a regular file", no field, no content. ENOENT still gives "the config file is missing".
- H3 (optional): BUILT. readLedger and appendEntry open the ledger with O_NOFOLLOW (constants from node:fs). ELOOP stays a thrown error, as the plan allows.
- Optional writer re-check before takeLock: NOT built. The CLI gate is the refusal point for every M0 command; H3 already stops a core caller that skips the gate from appending through a symlinked ledger. A symlinked `.capdesk` reached by a core caller that skips the gate remains (lock files could be made through it); recorded as a residual for Security's re-check.
- H4 (R2, fix now): src/core/book/paths.ts spellingFault folds each segment (drops U+200C-U+200F, U+202A-U+202E, U+206A-U+206F, U+FEFF; then toUpperCase().toLowerCase()), then the NTFS name (cut at the first colon, strip trailing dots and spaces). `.git` or `git~1` in any segment is "path inside .git". The folded path equal to or under `.capdesk/ledger.jsonl`, `.capdesk/lock`, `.capdesk/lock.break` or `.capdesk/scratch` is "path reserved for the writer"; `.capdesk/scratch` itself is now refused. The allowed NTFS trailing-dot alias strip of reserved names is applied too. Every refusal stays PATH_REFUSED with a fixed reason and the path in `file`.

Hard rules held: book-sec.test.ts and writer-qe*.test.ts byte-unchanged (git diff ff1d081 empty for them); no skip, it.fails, loosened assertion or longer timeout; no new error code; no exported signature change; no new dependency; src/core uses no process.env, node:os or node:util. Self-fix rounds used: 0 of 2.

Not Fundamental: the fix stays inside NFR-14, the ticket Scope and ADR-0026/ADR-0004 as written. Gate numbers are in my observation note of the same subtask. Next: Tech Lead step 2 check of the diff ff1d081..a6b8fff, then QE short re-review, then Security/NFR re-check of R1 and R2.
