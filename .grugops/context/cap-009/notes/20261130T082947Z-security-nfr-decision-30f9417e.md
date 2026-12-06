---
id: 20261130T082947Z-security-nfr-decision-30f9417e
kind: decision
by: security-nfr
at: 2026-11-30T08:29:47.618Z
verified_by: 
confidence: high
refs:
  - CAP-009
  - NFR-10
  - NFR-14
supersedes: 
seal: sha256:1b73a9d93b00a0b71e9fcbbe3c9622a1562b965e4ba679cb62c846e665ee232f
---

Security/NFR, subtask cap-009-sec, 2026-11-30. CAP-009 (out-of-band edits, `ledger adopt`, step 2a, the read-side scan, rule f at any size, committedCount). Reviewed at branch grugops/ticket-to-pr-CAP-009 7f98d52 against local main aba623a (`git diff aba623a..7f98d52 -- src docs`: 12 files). Config: mode lean, security.asvs_level L1, block_on high, compliance_regime []. Not pushed; nothing committed; board and ticket not edited.

## Verdict: PASS_WITH_RISKS
- Required fixes: NONE from Security. No finding at or above `block_on: high`.
- The concurrent round cap-009-dev5 (QE G1, G3, G4) is a test and docs round and is not a Security condition. This verdict covers src at 7f98d52. It carries to a later head only if `git diff 7f98d52..<head> -- src` is empty. If any src file changes, Security re-checks it.
- No compliance hand-off: compliance_regime is empty, and the change handles no personal, financial-account or payment data beyond the owner's own book files.

## Inputs read
- CAP-009.md (21 criteria, NFR-04, NFR-10, NFR-14), Tech Lead b4663efc, Orchestrator 7fdd0ffa, Architect gf-arch54 e1ded031, engineer notes c12f6dc1 and 55bc3fc9, QE b66f1027.
- ADR-0011: blocking set, step 2a, gf-arch24 "What the step 2a scan is", gf-arch52 Q1 shape and the Q3 path check with the 12 rows, and the gf-arch54 lines. ADR-0004 gf-arch54 Consequences (the unkeyed-chain limit). ADR-0012 line 105 (approval is a declaration, not authentication).
- Code: src/core/book/{adopt,writer,doctor,scan,git,read,config}.ts, src/cli/{main,commands}.ts, src/core/model/escape.ts.

## Probe (bounded; dist build of a `git archive` of 7f98d52 in the scratchpad; timeout 300, node --max-old-space-size=4096; removed afterwards)
- A strategy.md hard-linked to a file outside the book (after a ledgered write): doctor gives OWNER_EDIT, and adopt accepts it (exit 0). The outside file is byte-identical, and the temp-file-and-rename write breaks the link (outside nlink 1, a new inode in the book). No marker text from the file appears in any message or hint.
- Path spellings `./strategy.md`, `strategy.md/`, an absolute path, `../b2/strategy.md`, `STRATEGY.md`, `strategy.mdx` each give NOTHING_TO_ADOPT with fixed text. Nothing is opened and the commit count is unchanged. The argv is compared code unit for code unit, as ADR-0011 requires.
- A strategy.md symlinked outside the book gives the NOT_ADOPTABLE not-regular row. The link is not followed, and the outside file is unchanged.
- 2000 argv paths, each with ESC `[31m`: exit 2, exactly 2000 NOTHING_TO_ADOPT errors, one fixed message.
- G2 reproduced (below): a hand-made strategy.md in a fresh book gives FILE_UNTRACKED (hint "record it with capdesk ledger adopt, or remove it"). Adopt refuses it with "strategy.md is not a regular file that can be read" and the hint "restore it from git". A write is refused with OUT_OF_BAND_PENDING, whose hint names adopt.

## Surfaces checked (evidence)
- **Step 2a order** (writer.ts onLocked): notABook, then the lock, then outOfBandScan, then readConfig, then the approval check, then the build and steps 3 to 5. This is ADR-0011/ADR-0026. Any blocking finding returns before readConfig, and nothing is written. The lock is released in `finally`. errors[] holds the stripped findings (`blocking` and `raw` dropped), and warnings[] holds the lock warnings plus the one fixed OUT_OF_BAND_PENDING. A git failure never refuses: rule f is skipped (gf-arch24).
- **Adopt gate**: adopt is always gated. `readInstruction(ctx.approval?.input)` runs when mode is adopt, so a missing approval is APPROVAL_REQUIRED before the path check (criterion 20). Under readonly, PROFILE_DENIED comes first, in bookGate and again in the writer (NFR-04). Adopt mode filters to CHAIN_BROKEN only, so a broken chain always refuses adopt with no OUT_OF_BAND_PENDING.
- **What adopt can accept**: exactly two shapes. (a) `strategy.md` whose only finding is OWNER_EDIT. That needs a ledgered path, a regular file and a differing hash. It is then read once through the book read (lstat per component, no-follow, non-blocking open, 1048576-byte bound) and passes a fatal UTF-8 decode. (b) `.capdesk/config.yaml` with FILE_MODIFIED, recording the bytes that readConfig validated (book read, 65536 bound, schema 1). Every other shape gets a fixed row: symlink, FIFO, socket or device (scan gives FILE_MODIFIED not-regular, so rule 5), untracked, a deletion, a path outside the book, prices and mappings (interim), and every other class.
  - Validated bytes = hashed bytes = written bytes. The adopt items are built from those bytes, and the caller's items are ignored.
  - The adopt commit stages only the ledger and the adopted paths. QE checked this with other edits pending.
- **NFR-14**: every NOT_ADOPTABLE row, NOTHING_TO_ADOPT and OUT_OF_BAND_PENDING is fixed ASCII. The only interpolations are an errno that passes `^[A-Z][A-Z0-9_]*$` (errnoOf) and the constant 1048576.
  - The read warnings are `<CODE>: <doctor fixed message>`. Scan messages are fixed or carry an errno; CHAIN_BROKEN carries the line number only.
  - Paths appear only in `file`, and text mode escapes `file` (QE: ESC and LF). No book root appears in a step 2a or read-hook result (QE).
- **NFR-10**: every refusal returns before writeChangeSet. These are step 2a, the config check, the approval, the path check, and checkChanges, which runs before any temp file. The criteria tests assert a byte-identical book (files, ledger, HEAD, commit count) on each refusal path.
- **Rule f git reads** (git.ts headLedger):
  - Reads are ls-tree, `cat-file -s` and `cat-file blob`, all through gitRead: the read list, a 10 s timeout with SIGKILL, `--literal-pathspecs` and an explicit git-dir.
  - The blob id is hex-checked before cat-file. The size is parsed as digits only and must be a safe integer. The blob is read with maxBuffer of N + 1, and only when N <= disk + 64 MiB; otherwise the result is the fixed "too-short" CHAIN_BROKEN.
  - The prefix proof hashes the disk prefix in git's object format.
  - committedCount reads by size, then the blob with maxBuffer N + 1, and any failure gives 0. It is on the commit path, with no timeout, as ADR-0004 gf-arch48 allows.
- **Escape regex** (escape.ts): one character class with the g and u flags, built from ESCAPE_SET. It is linear with no backtracking (no ReDoS). `String.replace` resets lastIndex, so it holds no state between calls.
- **L1 checklist, items that apply here**, each checked against the change:
  - V1.2.3 JSON encoding: problems are emitted as data, and text mode escapes values.
  - V1.2.5 OS commands: execFileSync takes an argv array, uses no shell, and passes `--literal-pathspecs`.
  - V1.3.2: no eval.
  - V2.2.1 and V2.2.2 positive validation in the core: class shapes are anchored regexes and exact strings, config uses schema 1, and strategy.md must be UTF-8.
  - V2.3.1 step order: the fixed ADR-0026 order, and the CHAIN_BROKEN, config and approval checks cannot be skipped.
  - V5.2.1 size limits: strategy.md 1 MiB, config 64 KiB. The ledger is unbounded by design (ADR-0004 gf-arch32; see R5).
  - V5.2.2 content check: the fatal UTF-8 decoder.
  - V5.3.2 paths: argv paths are never opened. The only bytes read are at the two fixed paths, through the no-follow book read.
  - V8.2.1 and V8.3.1: the profile and approval gates run in the core writer, not only in the CLI.
  - V15.3.1: internal finding fields are stripped.
  - V11.4.1 (SHA-1 in the prefix proof): severity override to INFO. Reason: it is git's own object id for a SHA-1 repository and the owner's repo format. A crafted collision cannot get into the repository past git's collision-detecting SHA-1. Rules a to e still check the disk bytes, so a false proof skips only the HEAD read, never a line rule (gf-arch52 residual). Owner: architect-design.

## Risks (each accepted, with a rating and an owner; none blocks)
- **R1 G2, a hand-made strategy.md or any untracked core-managed path. LOW (security, availability); MEDIUM (UX, as QE rates it).**
  - Every write fails closed, and nothing is lost. The owner restores writes by moving the file out (the only remedy that works).
  - The remedy text contradicts itself. doctor's FILE_UNTRACKED core hint and the step 2a hint both name `ledger adopt`. Adopt refuses an untracked strategy.md with "not a regular file that can be read / restore it from git", which is untrue for a new regular file. For untracked paths under reports/, runs/, positions/, policy/, imports/ or .capdesk/, adopt is refused permanently, not only until CAP-086.
  - Any process with book write access can stop all writes by dropping one file under a core directory. This is by design: fail-closed, and doctor names the path.
  - Recommended before the M0 release, not before this merge: the Architect amends the ADR-0011 hint texts (a FILE_UNTRACKED core hint per class, or "remove it" first) and decides whether a new strategy.md is adoptable. BA/PM cuts the follow-up.
  - Owner: architect-design (ADR-0011 text), then ba-pm (follow-up ticket).
- **R2 G6, the unkeyed ledger chain. LOW as a CAP-009 change; the design-level limit stays as accepted.**
  - A process with book write access can append or rewrite a correctly chained entry, with or without an approval block, and commit it (case T5). That passes step 2a and doctor and bypasses adopt's approval gate.
  - The adopt approval is a declaration, not authentication (ADR-0012 line 105). CAP-009 does not widen this: step 2a and adopt both add checks on top of it.
  - Recorded in ADR-0004 gf-arch54 Consequences and ADR-0012. The G1 replay rule lives only in test/helpers.
  - Owner: architect-design (ADR-0004/ADR-0012), with the product owner holding design section 11.
- **R3 TOCTOU between the step 2a scan and the write. LOW.**
  - The capdesk lock excludes capdesk writers only. An editor or agent that changes a file after the scan and before steps 3 to 5 is not refused. Examples: the build reads an input the scan hashed earlier, and writeChangeSet re-reads the ledger with readLedger.
  - In adopt, an owner save to strategy.md between the bounded read and the rename is overwritten by the earlier, adopted bytes (loss of invariant-5 text). The window is the path check plus readLedger plus the write, about 0.1 to 0.5 s at 20,000 entries.
  - Detection is kept: the next doctor or step 2a reports any change that the write did not overwrite. No filesystem lock can exclude a hand editor, so this is inherent.
  - Owner: architect-design.
- **R4 Step 2a and read-hook cost (availability). LOW; no NFR target exists.**
  - Every write and every read command now pays O(ledger) chain checks, a walk of the whole book, a hash of every ledgered file's bytes, and up to 5 timed git reads. Each git read is capped at 10 s, so a hanging git costs up to about 50 s per command.
  - QE measured: scan 280 to 331 ms at 20,000 entries alone and 566 to 1325 ms under heavy load; 1 MiB of U+00AD 109 to 140 ms alone and up to 435 ms. A write takes about 0.5 s at 20,000 entries.
  - UNKNOWN - verify: the cost on a book with many large ledgered files (position versions up to 16 MiB each are hashed on every write and read).
  - Accept now. NFR-16 (Architect P2: under 2 s at 20,000 entries, under 1 s at 1 MiB) is still the owner's open decision.
  - Owner: architect-design (target), qe-e2e (evidence).
- **R5 Ledger read with no bound, now on every read and write. INFO (pre-existing, ADR-0004 gf-arch32).**
  - The J7 read allocates the fstat size plus 1 up front. A huge or sparse ledger planted by a process with write access can exhaust memory, or fail with an allocation error that gives CHAIN_BROKEN (caught in readPath).
  - This is local-only and needs write access, which already allows deleting the book.
  - Owner: architect-design.
- **R6 Rule f skipped when git fails or HEAD reads as unborn. INFO (ADR-0011 gf-arch24; accepted residual in Orchestrator 7702dfdf).**
  - Corrupting `.git` or the branch ref lets a cut ledger tail pass step 2a. The write then ends GIT_FAILED under autocommit, and doctor reports it.
  - It adds no ability beyond R2.
  - Owner: architect-design.
- **R7 Hard-linked strategy.md. INFO.**
  - Adopt records the linked file's bytes (and git commits them) under an approval. It gives no ability beyond copying the file, and the rename breaks the link (probe).
  - Owner: none required (noted for the Architect).

## Carried items, status
- R-078-2 (writes appending after non-canonical lines): CLOSED by step 2a. No line is skipped (gf-arch54). The no-skip guards (f) to (j) and the tamper pairs (c) to (e) pin it.
- R-c (CAP-008, init and commit-step git hang): unchanged. committedCount stays on the untimed commit path, per ADR-0004 gf-arch48.
- Merge condition G1 (the replay helper accepts `adopt` items): MET. test/helpers/ledger-replay.ts handles `ledger adopt` entries with `<path>@sha256:<hex>` items. Security re-ran test/helpers/ledger-replay-adopt.test.ts on the 7f98d52 scratch: 5/5 passed.

## Not done
- No full gate run (QE ran it: 3445/3445 on run 2).
- No macOS run.
- No timing probe of my own; the QE and engineer figures are used.
