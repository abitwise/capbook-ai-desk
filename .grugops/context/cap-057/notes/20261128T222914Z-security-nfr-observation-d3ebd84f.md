---
id: 20261128T222914Z-security-nfr-observation-d3ebd84f
kind: observation
by: security-nfr
at: 2026-11-28T22:29:14.997Z
verified_by: 
confidence: high
refs:
  - CAP-057
  - ADR-0026
  - NFR-08
  - NFR-10
  - NFR-14
  - ASVS-V5.2.1
  - ASVS-V5.3.2
  - src/core/book/input-file.ts
  - 94d6f99
  - 20261128T222410Z-qe-e2e-observation-5d2741b5
  - 20261128T221402Z-software-engineer-observation-001aa56a
supersedes: 
seal: sha256:dc6f04cfb8813a1d8f3bf061fcec0bcca4fb77ebf3c2b612975c9c89092d5d8e
---

Security/NFR, cap-057-sec. Workflow 04 step 13 review of grugops/ticket-to-pr-CAP-057, head 94d6f99 against main 7b2a5d2. Config: mode lean, asvs_level L1, block_on high, compliance_regime []. Ticket read from the current copy (7 criteria). Also read: ADR-0026 "Reading an input file" (gf-arch15), NFR-08, NFR-10, NFR-14, Tech Lead plan 20261128T221046Z-tech-lead-decision-8820bed1, engineer report 20261128T221402Z-software-engineer-observation-001aa56a, QE verdict 20261128T222410Z-qe-e2e-observation-5d2741b5. Review only: no code or test changed, nothing pushed or merged.

RESULT: PASS_WITH_RISKS.
Blocking fixes: none (no high finding).
Recommended fix F1 (medium, does not block under block_on high): take it in this PR. If it is not taken, it becomes accepted risk R1 in the decision note that goes with this observation, and the owner confirms it.
Recommended board move (not made here): In Security/NFR -> Ready for UAT.

## Gate on 94d6f99 (my run; worktree, npm ci, Linux, Node v26.12.1, uid 1000)
- npm ci: exit 0
- npm run -s lint: exit 0
- npm run -s typecheck: exit 0
- npm test: exit 0; 37 files, 889 tests passed; all files 98.63 statements, 96.43 branches, 100 functions, 98.81 lines
- npm run -s build: exit 0
- node scripts/check-licences.mjs: ok, exit 0
- git diff --quiet 7b2a5d2 94d6f99 -- package.json package-lock.json test/cli: no change
- test/core/codes.test.ts: the 3 removed lines are the old title, keys length 33 and the SEED-only sort. They are replaced by keys length 36 and SEED plus INPUT_FILE. `expect(SEED).toHaveLength(33)` is kept. Additive, not loosened.

## Finding F1 (medium, recommended, non-blocking): the returned Buffer exposes earlier input-file bytes through .buffer
QE gap 1 called this exposure theoretical. My probe shows it is real.
- Code: `const buf = Buffer.allocUnsafe(limit)` (limit 1048577), then `return { ok: true, bytes: buf.subarray(0, total) }`, in src/core/book/input-file.ts.
- Probe (scratchpad probe2.mjs, built dist): read a 1000000-byte file holding the marker `ZQXJ-SECRET-`, drop the result, gc, then read a 3-byte file. Scan `bytes.buffer` past `bytes.length`.
  - With node --expose-gc, 50 tries: 25 had the earlier file's marker in the tail; 50 had non-zero bytes in the tail.
  - Without forced gc, 50 tries: 0 had the marker; 7 had non-zero bytes in the tail.
- Retention (probe1.mjs): a 3-byte file and an empty file each come back with backing=1048577. Every successful read keeps 1 MiB alive while the caller holds the bytes.
- Impact: none in this PR, because no command calls the reader yet. The exposure starts at the first caller that touches `bytes.buffer`. Examples: `new Uint8Array(bytes.buffer)`, `Buffer.from(bytes.buffer)`, or handing the ArrayBuffer to a hash or write API. ADR-0026 step 5 says the bytes are hashed and stored in the book (`imports/<id16>.<ext>`, ADR-0014). A caller that does that from `.buffer` would write up to 1 MiB of an earlier input file into a git-tracked book, and its hash would not match. That earlier file could be an approval file or another account's import. NFR-14 still holds (at most 1048577 bytes held).
- Rating: medium, not high. No ASVS L1 requirement fails here. It is a latent memory-disclosure hazard in a shared reader that six commands will call, and it needs a caller to misuse `.buffer`. Rated by security-nfr.
- Fix (one line, no new allocation pattern): return an exact-size copy, `Buffer.from(buf.subarray(0, total))`. Alternatives are `Buffer.alloc` for the scratch buffer, or copying into `Buffer.allocUnsafe(total)` with `buf.copy`. A copy also frees the 1 MiB scratch buffer. Peak is about 2 MiB during the copy, which is within NFR-14. Pin it with a test: after a large read and then a small read, `bytes.buffer.byteLength - bytes.byteOffset === bytes.length`, or the tail is all zero.

## QE gaps 1 and 2 rated
- Gap 1: confirmed, not theoretical. It is F1, medium.
- Gap 2 (/dev/stdin read when stdin is redirected from a regular file): no risk. I reproduced it. With stdin from a regular file, /dev/stdin and /proc/self/fd/0 return ok len=472. With stdin from /dev/null, both return INPUT_FILE_NOT_REGULAR. It is a path to a regular file, so ADR-0026 accepts it. The caller already controls its own stdin, and this grants no new privilege. Information only, recorded as R3.

## closeSync deviation: QE acceptance upheld (not overruled)
A close error after a successful open is swallowed in `finally` (marked `shortcut:`). The descriptor is O_RDONLY, so no data can be lost. On Linux, close releases the descriptor even when it reports EINTR or EIO, and retrying close is the known-unsafe pattern. Rethrowing would break the "bytes or exactly one problem" contract. Close is attempted once on every path after a successful open. The fstat refusal, a fstat or read throw, TOO_LARGE and success are all inside the try/finally, with nothing between openSync and the try. The QE adversarial test pins this (M5, M10 killed). The cost is that a failed close leaves no log or metric. The core has no logger, so this is accepted as low risk R2.

## ASVS L1 (only the items this change touches; evidence for each)
- V5.2.1 (accept only files of a size the app can process): PASS.
  - Bounded loop of at most 1048577 bytes, one allocation of that size.
  - The stat size decides nothing. An 8 GiB sparse file gives TOO_LARGE in 0.3 ms at RSS 53 MB. Exactly 1048576 bytes is ok. 1048577 bytes is TOO_LARGE.
  - /dev/zero, /dev/urandom, /dev/tty, a FIFO and a folder each give NOT_REGULAR in 0.0 to 0.1 ms at RSS 52 MB. They are refused at stat and never opened. The QE open-count test pins "never opened".
  - The ticket's bound (RSS under 200 MB within the default test timeout) is met with a wide margin.
- V5.2.2 (extension and magic-byte check): not applicable to the reader. It is content-agnostic. Content validation belongs to each caller's schema parse (CAP-010, -011, -012, -017, -020, -033), as NFR-14 requires.
- V5.3.1 (no execution of uploaded files): not applicable. No HTTP, nothing executed, nothing stored.
- V5.3.2 (paths from user input): PASS within design.
  - The path is caller-named input outside the book, accepted by design (ADR-0026 "Paths").
  - It is opened read-only, only to read.
  - The reader builds no path from untrusted data and joins nothing.
  - A NUL in the path is refused before any open (UNREADABLE, ERR_INVALID_ARG_VALUE). A non-regular target is refused.
- V1.2.5 and V1.3.2 (OS command injection, eval): PASS. The reader runs no child process and no dynamic code.
- V2.2.1 (validate input against limits): PASS. Size cap and file-type check, as above.

## NFRs
- NFR-14 (resource bounds; untrusted input): PASS.
  - The reader never holds more than 1048577 bytes.
  - A FIFO or a device is refused within the bound. A non-regular file found by stat is never opened.
  - The file is read once. There is no readFileSync and no second read. The QE growing-file and shrinking-file tests show that only the one read counts.
  - The reader adds no write path. F1 is a latent disclosure, not a bound breach.
- NFR-08 (privacy): PASS.
  - The only import is node:fs plus type-only imports. There is no network module or fetch, and lint passes on the src/core rule.
  - Messages are fixed ASCII. UNREADABLE embeds only err.code, filtered by /^[A-Z][A-Z0-9_]*$/, otherwise UNKNOWN. It never embeds err.message or err.path.
  - In 18 probe cases, no message held the path or the temporary folder (pathInMsg=false every time). The key set was always exactly code,message,file,hint.
  - The QE tests prove that the ZQXJ marker bytes, the given text and the absolute path never appear in a message.
- NFR-10 (failure behaviour): PASS for the reader's share.
  - Each of the 3 codes is registered `{ kind: "error", exit: 2 }`, so exitCodeFor gives 2. The codes test asserts this, and the docs table equals the registry in code-unit order.
  - Each refusal is one problem with `file` as given and no line or field.
  - The open is O_RDONLY | O_NONBLOCK. There is no write API in the file, so 0 bytes are written.
  - "Book unchanged" is a caller-level assertion, out of scope here (each caller ticket).

## Other observations (information only, no fix asked)
- R3: pseudo-files that stat reports as regular are read. Probe: /proc/self/environ ok len=3808, /proc/self/cmdline ok len=131, /proc/self/maps ok len=10398. /proc/self/mem gives UNREADABLE (EIO).
  - Reading these grants nothing the caller does not already have, because it is the same user.
  - Caller tickets must keep the ADR-0026 rule: bytes are stored only after a successful parse, and a refusal message never echoes bytes. This matters most for CAP-033 (artifact submit stores bytes) and CAP-017.
- R4: the open has no O_NOCTTY. A terminal device swapped in between stat and open is opened before fstat refuses it. A process that is a session leader with no controlling terminal could acquire that terminal. This needs a race and write access to the folder of the named path. Information only. architect-design decides whether ADR-0026 step 2 should list O_NOCTTY.
- macOS and Node 24 were not run here (Linux, Node v26.12.1). UNKNOWN - verify on the CI matrix (ADR-0016).
- Compliance hand-off: none. The reader is content-agnostic. It neither interprets, stores nor sends portfolio data. The callers that parse and store financial data carry that trigger in their own tickets.

## Trace
Reviewed: ASVS V5.2.1, V5.2.2, V5.3.1, V5.3.2, V1.2.5, V1.3.2, V2.2.1; NFR-08, NFR-10, NFR-14; ADR-0026. Result PASS_WITH_RISKS. Accepted risks R1 (only if F1 is deferred), R2, R3 and R4 are in the decision note published with this observation.
