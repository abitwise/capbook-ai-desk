---
id: 20261129T224227Z-security-nfr-decision-1013fb7b
kind: decision
by: security-nfr
at: 2026-11-29T22:42:27.474Z
verified_by: 
confidence: high
refs:
  - CAP-076
  - NFR-14
  - NFR-03
  - NFR-10
  - R-064-2
supersedes: 
seal: sha256:dfbc1b52330812ea27eaf90d218e7323fec0dd159d9d6710489647003470663a
---

Security/NFR result, CAP-076, subtask cap-076-sec, 2026-11-29. Branch grugops/ticket-to-pr-CAP-076 at ece2f63 (a17f60a red tests, b430f0a fix, ece2f63 QE tests, on 2269d62). The only code change is src/core/book/ledger.ts (+20/-3). Linux, Node v26.12.1. Inputs: Tech Lead plan a5d8b348 (its 8-item review list), engineer 352c7d58, Orchestrator re-check 4ef4a0a2, QE 72f7d7c1 (G1-G4), my CAP-064 note 0860f9e7 (R-064-2). ASVS L1. No portfolio data is handled, so there is no Compliance Officer hand-off.

## Result: PASS_WITH_RISKS. No required fix. Nothing at MEDIUM or above.
CAP-076 can move In Security/NFR -> Ready for UAT. Every risk below is LOW or INFO, and each is either already owner-accepted or new at LOW. The Orchestrator can accept them under the owner's delegation. Risk owner for each: the owner.

## Own probes (git archive of ece2f63 built with tsc in the scratchpad, removed afterwards; timeout 300, --max-old-space-size=4096; each case in a child process with an 8 s SIGKILL timer; 0 leftover processes afterwards)
- readLedger and appendEntry called 50 times each against a FIFO with no peer, a socket, a directory and a link to an outside regular file. All 400 calls threw. The slowest batch of 50 took 21 ms. The fd count was 21 before and 21 after in every case. The outside file was unchanged ("ZZOUT\n").
- appendEntry called 20 times against a FIFO held open by a reader child: all threw `ledger: the ledger is not a regular file`, and the reader got 0 bytes.
- Regular ledger, 20,000 entries (8.97 MB): read in 57 ms with all 20,000 entries; 3 appends, then the read gave 20,003. O_NONBLOCK has no effect on a regular file, as measured.
- Missing ledger: the read gives []; the append creates a regular file (mode 664 under the umask).
- Messages: the fstat refusal is fixed text. ENXIO (a socket at either point, a FIFO with no reader at the append), EISDIR (a directory at the append) and ELOOP (a link) are Node's text, with the absolute ledger path.

## Rulings
1. R-064-2: CLOSED on Linux. READ_FLAGS is O_RDONLY|O_NONBLOCK|O_NOFOLLOW, and APPEND_FLAGS gains O_NONBLOCK. mustBeRegular(fd) (fstatSync(fd).isFile()) is the first statement inside the try, before readFileSync and before writeSync, so no byte is read from or written to anything that is not a regular file. The only statement between each openSync and its try is the fd assignment, so `finally { closeSync(fd) }` covers every path after a successful open. When the open fails, there is no fd to close. My probes and QE's matrix (40 cases) agree: 0 hangs, 0 fd leaks, 0 bytes to a swapped object. The 4 hangs (P6, P7 and both applyChanges hangs) and the FIFO-with-reader write reproduce as red on 2269d62 (engineer, QE). macOS is under R-076-5.
2. Error code: I uphold the Tech Lead's ruling. A thrown Error, which the CLI maps to INTERNAL_ERROR, exit 1, is correct and fails closed. It is the same outcome a link in that window already gives (ELOOP). Reusing NOT_A_BOOK after the lock would break ADR-0026's refusal order and its promise that a refusal writes nothing, because the swap before the append has already written its step 4 files. A new code needs an ADR-0026 amendment (gf-arch22), and the security property does not need one: refuse fast, write no byte, echo no content. The deliberate throw is a fixed literal with no path and no bytes (ADR-0007 "fixed message").
3. QE G1 (absolute ledger path in ENXIO, EISDIR and ELOOP text): R-076-1 below. A correction to the label: the ticket calls this "CAP-064 QE G1", but CAP-064's QE G1 was criterion 8 on macOS (R-064-3). The path item is the ADR-0007 gf-arch33 residual: owner-approved, and rated LOW at CAP-065 (note 7b7e82ee, C2, with a re-rate trigger), and CAP-007 QE G1 (Orchestrator b59cc223).
4. QE G2 (JSON.parse text quotes ledger bytes): R-076-2 below.
5. QE G3 (ledger removed before the append): R-076-3 below.
6. The leftover from a swap before the append: R-076-4 below.
7. macOS (QE G4): R-076-5 below. UNKNOWN - verify.
8. Residuals unchanged: K4/R-064-1; a swap to another regular file or a hard link (passes fstat; INFO, as for CAP-070); R-064-2b (readLedger has no read bound; an Architect question, INFO, no deadline). A device node swapped into .capdesk would be opened, with O_NONBLOCK, before fstat refuses it, so any side effect of opening the device happens first. Creating a device node needs mknod (root), and a hard link from /dev crosses filesystems (EXDEV). INFO, no action.
9. Once merged, R-064-2 is fixed. The CAP-064 trigger (c) pointer to CAP-076, and the CAP-076 hard prerequisite on the M0 release, can be released once CAP-076 is Done. That is the Orchestrator's and BA/PM's call.

## Risks (risk owner: the owner)
- R-076-1, LOW (already owner-approved as ADR-0007 gf-arch33; accept, no deadline). The INTERNAL_ERROR message, the first `  stack:` line and the --json errors[0].message carry the absolute ledger path for ENXIO, EISDIR and ELOOP. CAP-076 adds two errno sources of the same class (ENXIO, EISDIR) but no new kind of data: the book path is the caller's own --book, already printed by ELOOP and by every fs throw. The CAP-065 re-rate trigger to MEDIUM still applies: stderr or INTERNAL_ERROR text persisted into the book, a run record, a report or a log, or sent off the machine. Where to fix it: one place, `internal()` / `readThrown()` in src/cli/main.ts. For a Node system error (a string `code` and `syscall`), write a fixed message such as `<code>: <syscall> failed` (optionally with the book-relative path), and swap the first stack line, which repeats the message, in the same function. The install-path `file://` frames are a separate part of gf-arch33 and stay as they are. This changes the INTERNAL_ERROR text contract, so it needs an ADR-0007 amendment first (Architect), not a per-module fix in ledger.ts.
- R-076-2, LOW (pre-existing, outside CAP-076; new to the risk record; accept, follow-up). parseLedger lets V8's JSON.parse SyntaxError through. For a regular ledger with a non-JSON line, the message quotes up to about 10 characters of the line (measured: `Unexpected token 'Q', "QQSECRET-A"... is not valid JSON`). Against ADR-0007 gf-arch15 ("text from a book file goes in field or data, never in message"), this breaks the letter of the rule. Against NFR-14 it holds: the line is parsed and never executed, and the quote is short. The quote cannot forge a line: parseLedger splits on LF, so the quoted text holds no LF; the message is value-escaped in text mode and canonical-escaped in --json; and gf-arch33 prefixes every stack line, so the CAP-055 R1 trigger does not fire. Reaching it needs write access to the ledger: the core is the only writer, so this is a corrupted ledger or the owner's own account. CAP-076 shrinks the reach: at 2269d62, a FIFO with a writer echoed the writer's bytes through this path (QE), and at HEAD the fstat check refuses it first. Fix: in ledger.ts parseLedger, catch the JSON.parse throw and throw the existing fixed `ledger: line <n> is not an entry`. That is about 4 lines, plus one test whose message holds no ledger byte. Route: BA/PM, as an XS follow-up or folded into the next ticket that touches parseLedger. Deadline: before the CAP-065 C2 re-rate trigger fires (persisted or off-machine INTERNAL_ERROR text), when it becomes MEDIUM.
- R-076-3, INFO (as before; accept). A ledger removed after readLedger and before appendEntry is recreated by O_CREAT with one entry (seq N+1, prev = the old head) and committed. By reading the CAP-008 branch, doctor's chain.ts requires line 1 to have seq 1 and prev GENESIS_PREV, so this gives CHAIN_BROKEN on line 1. That holds once CAP-008 merges; it is not verified by a run. The related QE case, a ledger removed after notABook and before readLedger, writes a fresh genesis ledger that is internally consistent. Whether doctor flags the earlier book files as untracked there is UNKNOWN - verify, and that belongs to CAP-008's review, not this one. Precondition for both: a local process that can write .capdesk while capdesk runs, which could also rewrite the whole chain, since the chain is tamper-evidence against accidents, not against a local writer. Optional hardening, not required: give appendEntry O_CREAT only when the read found no ledger (genesis), so a ledger that vanishes in the window gives ENOENT and nothing is committed. Pointer: CAP-060 or the next ledger.ts touch.
- R-076-4, LOW (accepted by the Tech Lead and the Orchestrator as today's behaviour; accept). A swap before the append leaves the step 4 files on disk with no ledger line and no commit, and the lock is released. That is the same state as an EIO or ENOSPC at the append (ADR-0004: the rest is doctor's). commitBook stages only the ledger and the paths of ledger entries not yet in HEAD, so a later write does not commit the stray file under an entry that does not list it. While the swapped object stays in place, every later write is NOT_A_BOOK, which fails safe. Doctor reports the stray file once CAP-008 merges. A pre-open of the append fd before step 4 narrows the window but does not close it (K4). Pointer: CAP-060.
- R-076-5, LOW (macOS, UNKNOWN - verify until a macos-latest leg runs). From reading, not running: XNU's open() of a socket gives EOPNOTSUPP, a write-only O_NONBLOCK open of a FIFO with no reader gives ENXIO (POSIX), O_NOFOLLOW on a link gives ELOOP, and fstat isFile works the same. Each is a throw, and the tests assert only threw, so the product property should hold on darwin. Test-only risks: the socket path against the 104-byte sun_path limit, and cap076-qe.test.ts counting fds through readdirSync("/dev/fd") (fdescfs on macOS). A wrong count shows as a red leg. If it stays constant it could hide an fd leak, but the code closes the fd in finally either way. Condition: none beyond the existing macOS CI legs. This does not block Ready for UAT.

## NFRs reviewed
NFR-14 (no read or write through a swapped link or non-regular file: holds), NFR-03 (0 ledger bytes to a swapped object: holds), NFR-10 (a refused write leaves the ledger, the lock and git as before: holds; step 4 files per R-076-4), availability (0 hangs within 5 s: holds on Linux).

## Recommendations to the Orchestrator
- Accept R-076-1 to R-076-5 under the owner's delegation (LOW and INFO). Each names the owner as risk owner.
- Route R-076-2 (the parseLedger fixed message) to BA/PM as an XS follow-up. Route R-076-1's one-place fix to the Architect for the next ADR-0007 amendment.
- Mark R-064-2 fixed when CAP-076 merges.
- Then move CAP-076 In Security/NFR -> Ready for UAT. I did not edit the board, tickets or queue.
