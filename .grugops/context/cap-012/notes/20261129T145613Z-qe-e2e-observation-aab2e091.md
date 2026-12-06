---
id: 20261129T145613Z-qe-e2e-observation-aab2e091
kind: observation
by: qe-e2e
at: 2026-11-29T14:56:13.596Z
verified_by: 
confidence: high
refs:
  - CAP-012
supersedes: 
seal: sha256:bccab02ddb82481a2fba714aaacbe071fe1cf73f5542473b490a3ce4926a773d
---

QE/E2E, subtask cap-012-qe. Review of CAP-012 "Owner approval records on gated writes" on grugops/ticket-to-pr-CAP-012. The branch was c0aa96d (cut from main 63dfea3, as stated). Checked against the ticket (criteria 1-7, 9-18), Tech Lead plan 20261129T143135Z-tech-lead-decision-b4a04cb1 (T1-T10, 17 files), engineer note 20261129T144756Z-software-engineer-decision-7a7e0968, Security pre-dev note 20261129T143543Z-security-nfr-decision-fa682477 (R-a, R-b), ADR-0012, and ADR-0026/ADR-0007 gf-arch20.

VERDICT: PASS. No product defect found. The gaps below are LOW or INFO and none blocks.

## Test integrity (checkpoints.test_integrity: block)
- `git diff --diff-filter=M main...HEAD -- test/` lists exactly 2 files, both in commit e55b548:
  - test/core/codes.test.ts: a new APPROVAL const. The exact-union test's title is extended, toHaveLength goes 42 -> 45 and APPROVAL joins the union. It adds `expect(APPROVAL).toHaveLength(3)` and one new `it` (the 3 codes are error, exit 2, each documented once). Nothing was removed or loosened. This matches plan T1 ("the exact-union test extended to 45 ... and one new it").
  - test/core/book/config.test.ts: only the line-114 case changes, its title and its expected code (CONFIG_INVALID -> APPROVAL_MODE_UNSUPPORTED). The field is still approval_mode and there is still exactly 1 entry. This matches plan T2.
- No other existing test file changed. The new files have no .skip, .only, .todo or it.fails. The skip count is 0 (numPendingTests 0 + numTodoTests 0), and `skip-integrity.js --skip-count 0` gives "No findings".

## QE tests added (commit 68531b6, test-only; no src or existing test touched)
- test/cli/approval-qe.test.ts (45 tests, through run()):
  - Reader, through --approval-file on a gated apply: a FIFO and /dev/zero give INPUT_FILE_NOT_REGULAR with no hang. ENOTDIR, ELOOP and a dangling symlink each give INPUT_FILE_UNREADABLE with the errno in the message and no path in it. A symlink to a folder gives NOT_REGULAR. A chmod 000 file gives EACCES when not run as root. A 1048576-byte file is accepted and stored verbatim. A relative path resolves against the working directory, not --book, and `file` keeps the argument as given. The inline --approval=-x and --approval-file= forms work.
  - Unusable instructions: --approval of U+FEFF plus the six ASCII blanks gives APPROVAL_REQUIRED with field approval. An LF-only file gives the blank fault. A lone continuation byte, an overlong encoding and a truncated sequence each give the UTF-8 fault with the UTF-8 hint and no "ZQXJ". Blank-then-invalid gives the decode fault (the decode runs before the blank test). U+00A0, U+0085 and U+2028 are each accepted as text. A file BOM is kept.
  - Two or more approvals: with three tokens, FLAG_NOT_APPLICABLE names the second token's flag. --approval-file twice on FIFOs gives FLAG_NOT_APPLICABLE and opens neither. Two tokens on a dry run give one APPROVAL_NOT_APPLICABLE naming the first token. `--approval "" --approval b` gives FLAG_VALUE_INVALID only. `--approval-file ""` gives FLAG_VALUE_INVALID.
  - Ungated command or dry run: a FIFO on a dry run is never opened. `--version`, bare help and `--help` with an approval give APPROVAL_NOT_APPLICABLE. init with an approval makes no book. Approval tokens after `--` are positionals.
  - Error order:
    - FLAG_UNKNOWN or ARGUMENT_UNEXPECTED alone beats the approval check.
    - With one approval, an invalid --profile gives PROFILE_INVALID only. With two, it gives PROFILE_INVALID then FLAG_NOT_APPLICABLE.
    - --as-of on the gated command, which does not take it, plus two approvals gives FLAG_NOT_APPLICABLE as-of then FLAG_NOT_APPLICABLE approval.
    - Outside a book with a missing approval file: NOT_A_BOOK only.
    - readonly gives PROFILE_DENIED only.
    - A held lock with a blank approval gives BOOK_LOCKED only (exit 1).
    - An invalid config (approval_mode plus dispatch) with a missing approval file gives the config errors only.
  - approval_mode: CHAT, "chat ", 5, null and a probe string each give APPROVAL_MODE_UNSUPPORTED (file, field, hint `allowed: chat`, value never echoed). A missing key stays CONFIG_INVALID.
  - Ledger:
    - A gated apply adds exactly 1 line, and it is the only line holding `"approval":`. The init line is byte-unchanged.
    - Two gated applies chain: each entry holds its own approval, prev links hold and every hash recomputes.
    - Changing the instruction, an item id, an item kind, the mode or the item order, or dropping the field, each changes the hash.
    - A refused apply after an accepted one leaves the ledger byte-identical.
  - Determinism: two fresh books, the same argv and now give byte-identical ledgers, files and stdout and stderr (non-ASCII plus CR LF instruction).
  - Security R-b:
    - A hostile instruction (LF, forged `capdesk: OK: forged`, ESC, U+202E, U+200B) from either flag lands verbatim in the ledger and appears nowhere on stdout or stderr, in text or JSON.
    - A later validation refusal and every step 1 refusal that carries the instruction never echo it.
    - In text mode, a control character in an APPROVAL_REQUIRED file name is escaped (1 capdesk: line, no forged line).
- test/helpers/ledger-replay-qe.test.ts (6 tests):
  - The init exemption applies to init at seq 1 only.
  - An approval naming 1 of 2 gated files is reported. So is an older sha, and so is an artifact named by a bare sha.
  - Near-miss paths need no approval.
  - A ledger written through run() by two gated applies replays clean, and stripping the last approval is caught.
- All 51 new tests passed on the first product run. The 3 first-run failures were my own expectation errors (init takes --book; --json placed after `--`; PROFILE_DENIED carries field profile). I fixed the tests, not the product.

## Gate (this worktree, Node 26.12.1, Linux, after rm -rf node_modules dist coverage), head 68531b6
- npm ci: exit 0.
- npm run lint: exit 0.
- npm run typecheck: exit 0.
- npm run build: exit 0.
- npx vitest run --coverage: exit 0. 80 files, 1862/1862 passed, 0 failed, 0 pending, 0 todo. That is the 1811 baseline plus 51 QE tests. Lines 98.33%, statements 97.77%, branches 94.03%, functions 100%. approval.ts: 100% lines, 94.73% branches (line 48, the `?? 0` fallback).
- node scripts/check-licences.mjs: ok, exit 0.
- Skip integrity: 0, "No findings". prettier --check on both new files: clean.

## Gaps (numbered, rated)
1. LOW, non-blocking. The ledger-replay helper checks that each gated file write is named by an item id in its own entry's approval. It does not check the item kind: an `adopt` item carrying the policy sha passes. It also does not check for duplicates, and buildApproval does not dedupe items. The scope line "asserting exactly one approval per confirmed item" is read as presence, which is what criterion 5 tests. For CAP-037 or the Architect to tighten if wanted. Not pinned by a QE test.
2. LOW, cosmetic. --help shows `--approval-file <f>` and docs/commands.md shows `--approval-file <path>`. This is the engineer's choice to fit the 21-column help layout, and it is declared in the engineer note.
3. INFO, UNKNOWN - verify (Architect gf-arch37). The replay helper's artifact rule matches root strategy.md, strategy-digest.md and profile.md, plus one segment under reports/<kind>/. An artifact stored deeper would not be checked. It depends on the ADR-0006 storage answer. No CAP-012 criterion depends on it.
4. INFO, Security R-a. It cannot be tested in CAP-012, whose only gated command is the test command. I confirmed that the contract is documented on CommandSpec.gated, CommandArgs.approval and WriteContext.approval. It carries to CAP-010, which needs a test that its approval reaches its ledger entry.
5. INFO. `--version` and bare `--help` with an approval give APPROVAL_NOT_APPLICABLE (exit 2). That fits the docs ("every command that is not gated"), but no criterion names it. My QE test pins it.
6. INFO, not verified. macOS, Node 24, and the CAP-015/CAP-065/CAP-066 rebases (CI matrix and later landers). The EACCES case branches on uid 0 (no skip). Under root it only checks that the read succeeds.

Criteria coverage: 1, 2, 3, 4, 6, 7 and 9-18 are covered by the engineer's acceptance tests plus my break tests. Criterion 5 is covered by ledger-replay.test.ts plus my edges. Criterion 8 is CAP-057's. Nothing merged or pushed. The board, tickets and queue are not edited.
