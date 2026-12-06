---
id: 20261129T231621Z-security-nfr-decision-bf9d6bd2
kind: decision
by: security-nfr
at: 2026-11-29T23:16:21.035Z
verified_by: 
confidence: high
refs:
  - CAP-078
  - NFR-14
supersedes: 
seal: sha256:d986b54b8ea9797b949f8aa7b0f4d42b1ea21eee0644ae79a40c039a689f33d4
---

Security/NFR result for CAP-078 (subtask cap-078-sec), 2026-11-29. Branch grugops/ticket-to-pr-CAP-078 at 34f0428: 76e3fed fix, 14531ac/1a3bd62 engineer tests and 34f0428 QE tests, on 876970c. The only code change is src/core/book/ledger.ts parseLedger (+15/-9). Linux, Node v26.12.1, ASVS L1, compliance_regime empty. No portfolio data is handled, so there is no Compliance Officer hand-off. Inputs: Tech Lead 50d9ce89 (review list 1-7), engineer 028628d9, Orchestrator e9e0f9c7, QE e04a8de8 (G1-G4), and my CAP-076 note 1013fb7b (R-076-2).

## Result: PASS_WITH_RISKS. No required fix. Nothing at MEDIUM or above.
CAP-078 can move In Security/NFR -> Ready for UAT. Every risk below is INFO or LOW, and every one is pre-existing or already owner-accepted. Risk owner for each: the owner. The Orchestrator can accept them under the owner's delegation.

## Own probes
I extracted three trees with git archive into the session scratchpad and built each with tsc: 876970c (old), 34f0428 (branch), and 9614e79 with the branch's ledger.ts laid over it (merged). The merged tree is valid because no commit in 876970c..9614e79 touches ledger.ts or writer.ts. Every run used timeout 300 and --max-old-space-size=4096. Nothing was left running, and the scratch trees were removed afterwards.
- P1, parseLedger at line 2 of a 3-line ledger, 11 shapes: a bare word, a valid entry plus a tail, a cut object, a bad escape, a number plus a tail, arrays and objects nested 1e5 deep, a control character, a 3 MB line, a `__proto__` key and a lone-surrogate key.
  - Old tree: 2 shapes leak the marker, `Unexpected token 'M', "MKSECRET-word" is not valid JSON` and `"MKSECRETxx"...`. 7 shapes give other V8 text, and the 2 deep shapes give `Maximum call stack size exceeded`.
  - Branch: all 11 shapes give an Error with exactly `ledger: line 2 is not an entry`. Own properties are exactly [stack, message], there are 0 symbols, no cause, and the marker leaks 0 times.
  - A valid 2-line ledger and `""` parse the same as on the old tree.
- P2, G3 (a valid line parsed with the caller's stack almost full, depths 0 to 13925 in steps of 25): on the branch, 557 parses succeed and 1 gives `not an entry`. On the old tree, the same depth let a RangeError through.
- P3, merged tree, books made by initBook. The ledger is tampered 5 ways: CRLF, a leading space, a UTF-8 BOM, an FF byte inside the `command` string, and a C3 28 sequence plus a marker inside that string. Each tamper is checked uncommitted and again after committing it.
  - checkChain gives `{ok:false, line:1}` for every tamper, with HEAD's blob, without it, and with the tamper committed as HEAD.
  - doctor() gives exactly one `CHAIN_BROKEN`, message `the ledger chain is broken at this line`, line 1. The marker is in no part of the doctor result.
  - The write path (applyChanges, autocommit on):
    - BOM: refused with `ledger: line 1 is not an entry`; no file written, no lock left.
    - CRLF, leading space and both invalid UTF-8 cases: accepted. The entry is appended and committed.
  - In every accepted case the tampered bytes stay byte-for-byte as the file's prefix, and doctor still gives CHAIN_BROKEN line 1 after the write.
  - Control (no tamper): the write succeeds and doctor reports no errors.
- P5, merged tree: commitBook against a forged entry whose path is git pathspec magic. Result under Risks.
- P4, branch tree: the 4 CAP-078 test files plus ledger.test.ts and ledger-surrogate{,-qe}.test.ts give 132/132 passed. I did not repeat the full gate; the Orchestrator e9e0f9c7 and QE e04a8de8 ran it.

## Rulings on the Tech Lead's review list (50d9ce89)
1. PASS. The thrown value holds nothing of the SyntaxError or RangeError: no message, stack, cause, own property or symbol (P1; QE checked the same over 72 cases). In the CLI `stack:` lines, the first line is `Error: <fixed text>` and the rest are frames (QE CLI matrix). The frames hold install paths only (gf-arch33, accepted).
2. PASS. By diff, the try wraps only the `JSON.parse(line, reviver)` expression. The reviver body is unchanged apart from indentation. `wellFormed`, the shape check and the one throw site are unchanged, so the CAP-072 refusal gives the same text at the same `<n>` (ledger-surrogate*.test.ts pass unedited; QE checked value and key cases).
3. Accepted, INFO; see R-078-1. The only throws a bare catch can hide come from JSON.parse and its reviver. The reviver sets a flag and returns; it has no other path that throws. That leaves a SyntaxError, a RangeError from deep nesting or a nearly full caller stack, and a V8 string-length RangeError on an extremely long line. A real out-of-memory in V8 is fatal and cannot be caught. Each case is a refusal with fixed text, so the read fails closed.
4. PASS (NFR-10). An unparseable ledger still throws at writer.ts:218 `readLedger`, before step 4. The tests check, in text mode and with --json and on both write paths, that the book snapshot (files, HEAD, commit count) and the ledger bytes are unchanged and no lock remains. P3 (BOM) shows the same: no file and no lock.
5. PASS. writer `readsBack` keeps `try { parseLedger(line) } catch { return false; }`, so the M4 guarantee is unchanged. A line that reads back still returns true, and any throw, whatever its text, returns false.
6. PASS (NFR-14). 0 ledger bytes in any parseLedger message, in text mode and with --json (criteria 1-3; P1). R-076-2 is CLOSED (fixed) once CAP-078 merges. This also meets the letter of ADR-0007 gf-arch15: no book-file text in `message`.
7. Still open and untouched by this change: R-076-1 (absolute path in errno text, CAP-079), R-064-2b (no read bound on readLedger; INFO) and R-076-3 (O_CREAT at append; INFO).

## QE G1 and G2: integrity against the hash chain
- Doctor's chain check on main 9614e79 (chain.ts checkChain, called from scan.ts and doctor.ts) works on raw bytes:
  - it splits at the LF byte;
  - it decodes with `TextDecoder("utf-8", {fatal:true, ignoreBOM:true})`, so invalid UTF-8 throws and the line fails, and a BOM is kept and then fails JSON.parse;
  - rule c requires `canonicalJson(v) === text`, which fails a CR, leading or trailing whitespace and any other non-canonical spelling;
  - the hash is checked over canonicalJson of the body, which equals the line's bytes once rule c holds;
  - rule f compares HEAD's blob bytes with the disk bytes.
  So G1 and G2 are both caught: P3 gives CHAIN_BROKEN line 1 for each tamper, even when the tamper is committed.
- The writer does not launder a tamper. parseLedger is lenient, but the writer never re-serialises the earlier lines: it appends only, and the tampered bytes stay on disk exactly as they were (P3). From an earlier line, only `hash` (checked against HEX64, so ASCII) and `seq` (a safe integer) reach the new bytes, as `prev` and `seq`. No U+FFFD text and no line text crosses over.
- The remaining gap is R-078-2: until CAP-009 adds step 2a, the write path accepts a non-canonical but parseable ledger and appends and commits after it. It is pre-existing, the same on 876970c, and outside CAP-078's scope.

## Other places where ledger or book bytes could reach a message (reading 9614e79 plus this branch)
- ledger.ts: every message is fixed text now. The exception is readLedger and appendEntry errno text, which carries the absolute path (R-076-1, CAP-079, owner-accepted). writer.ts: the read-back TypeError is fixed text. commitBook maps every failure to GIT_FAILED.
- chain.ts and scan.ts: fixed messages plus a line number or an ASCII errno. doctor.ts installList catches its own JSON.parse. lock.ts `stale` catches its JSON.parse and returns false. yaml.ts parseBook uses fixed reasons plus a line number. read.ts results never carry err.message.
- main.ts:162 copies Node's parseArgs message. That message comes from argv, not from book bytes, so it is out of scope here.
- No new path was found.

## Risks (risk owner: the owner)
- R-078-1, INFO (QE G3; accept). The bare catch also maps a RangeError to `ledger: line <n> is not an entry`. The RangeError comes from a line nested about 1e4 deep or more, or from a valid line read while the caller's stack is almost full (P2: 1 case in 557 depths). The read fails closed, with fixed text. The message is misleading only in the near-full-stack case, and today's callers parse at shallow depth, so that case cannot be reached. Before the fix the same input threw `Maximum call stack size exceeded`, which also fails. No action.
- R-078-2, LOW (QE G1 and G2; pre-existing, unchanged by CAP-078; accept, pointer CAP-009). parseLedger accepts a line that is not canonical but still parses: CR before LF, leading or trailing spaces, or invalid UTF-8 read as U+FFFD (readFileSync utf8). writeChangeSet then appends and, with autocommit, commits after it. Doctor flags it as CHAIN_BROKEN at the first such line, and the original bytes are never rewritten (P3), so it is detected and not hidden. Precondition: something other than the core wrote the ledger (an accident, or the owner's own account). Fix route: CAP-009 step 2a (`writer.ts`: "CAP-009 inserts ADR-0011 step 2a here") runs the same checkChain before the write. Raise to MEDIUM if CAP-009 is dropped or step 2a is left out of the write path.
- Checked, not a risk: commitBook takes the `files[].path` of uncommitted entries from parseLedger, which does not check paths. P5 (merged tree): I appended a forged entry, seq N+1 with a valid-looking hash, whose path was `:/` and in a second run `:(glob)*` (with a file of that name on disk). Then I ran applyChanges. The write succeeded. Neither the owner's untracked file nor the ignored file was staged or committed. The file literally named `:(glob)*` was committed under its literal name. Cause: git.ts passes `--literal-pathspecs` on every git call. A forged entry's own literal path is committed, but that is already inside R-078-2: a ledger the core did not write, which doctor flags.
- Carried, unchanged: R-076-1 LOW (CAP-079), R-064-2b INFO, R-076-3 INFO, gf-arch33 install paths in stack frames (accepted).
- QE G4 (approval-qe 1 MiB timeout under load) is a test-environment flake, not a security risk.

## NFRs reviewed
- NFR-14: 0 ledger bytes in a parseLedger message. Holds; this closes R-076-2.
- NFR-10: a refused write changes nothing. Holds.
- ADR-0007 gf-arch15: no book-file text in `message`. Holds for parseLedger.
- Chain integrity: doctor catches G1 and G2 from the raw bytes. Holds on main 9614e79.

## Recommendations to the Orchestrator
- Close R-076-2 as fixed when CAP-078 merges.
- Accept R-078-1 (INFO) and R-078-2 (LOW) under the owner's delegation. Give CAP-009 a note that its step 2a is the fix route for R-078-2.
- Move CAP-078 In Security/NFR -> Ready for UAT.
- Merge order: CAP-008 is already on local main 9614e79, so CAP-078 merges second and re-runs the full gate on the merged tree. My merged-tree probe (P3) found no interaction.
- I did not edit the board, the tickets or the queue, and I committed nothing.
