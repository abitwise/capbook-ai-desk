---
id: 20261129T112757Z-security-nfr-decision-0d856c4a
kind: decision
by: security-nfr
at: 2026-11-29T11:27:57.845Z
verified_by: 
confidence: high
refs:
  - CAP-007
  - NFR-14
  - ADR-0007
supersedes: 
seal: sha256:cc56286d41df668a2e4f2516fdcf3e0e098a5a94cd6f22be2750efd2f2262424
---

Security/NFR delta check of CAP-007 (subtask cap-007-sec4, Workflow 04 In Security/NFR), 2026-11-29. Scope: grugops/ticket-to-pr-CAP-007, 2aa9217..a2211f7: merge acfd594 (local main afbe11c: CAP-055 escaping, CAP-056 checker, CAP-057 input files), QE tests d3a2bba, fix c9ac112 (G1/G2), QE tests a2211f7. Base: my PASS_WITH_RISKS at 2aa9217 (20261129T104544Z-security-nfr-decision-8ec321b2). The owner-delegated acceptances in 20261129T104708Z-orchestrator-decision-b59cc223 stand.

## Result: PASS_WITH_RISKS
No required fix. R1 and R2 hold after the merge. G1 and G2 are closed and `--json` stays exact. Three risks are rated low and one is informational. None is high, so with security.block_on: high none blocks. Each needs the owner's acceptance; the Orchestrator may apply the owner's delegation, because all of them are low or informational. CAP-007 can go to Ready for UAT once the Orchestrator records those acceptances.

Inputs read: Orchestrator 20261129T105839Z-orchestrator-observation-8071a379 and 20261129T112300Z-orchestrator-decision-ba17ec58; QE 20261129T110604Z-qe-e2e-observation-846b8780 and 20261129T112224Z-qe-e2e-observation-0ea4ceef; Tech Lead 20261129T111731Z-tech-lead-decision-def1367e ("For Security"); Architect gf-arch31 20261129T112036Z-architect-design-decision-d9a73f5d. Code read with git show and git diff, read-only. Probes ran in a detached scratch worktree at a2211f7, which is now removed. Nothing committed or pushed. Board, tickets and queue not edited.

## Gate at a2211f7 (Linux, Node v26.12.1, fresh npm ci)
- lint 0, typecheck 0, build 0, check-licences 0.
- vitest JSON: 1402 total, 1402 passed, 0 failed, 0 pending, 0 todo. skip-integrity --skip-count 0: no findings.
- Not run: macOS and Node 24.11: UNKNOWN - verify (CI matrix). The sec3 macOS items (O_NOFOLLOW/ELOOP, G4 U+0130 fold) stay open as recorded.

## R1: still holds
- `git diff --quiet 2aa9217 a2211f7` exits 0 for src/core/book/{paths,open,config,writer,lock,ledger,init,git}.ts and for test/cli/book-sec.test.ts, book-qe3.test.ts, test/core/book/paths.test.ts, writer.test.ts, writer-qe.test.ts, writer-qe-gaps.test.ts, writer-qe2.test.ts. The only src/core/book change is the new input-file.ts.
- bookGate is byte-unchanged. The main.ts diff touches only the escape helpers (clean() replaced by escapeDocument/escapeValue).
- book-sec, paths, writer and book-qe3 tests: 138 of 138 pass.
- CLI probe: init with `.capdesk` symlinked to an outside directory gives BOOK_EXISTS exit 2, and the outside directory gets no ledger and no config.
- Writer-residual and N1 deadline triggers: not tripped. DEFAULT_COMMANDS is still only init. src/index.ts exports nothing. No non-test caller of applyChanges, readLedger, appendEntry or loadConfig outside bookGate. init's takeLock is on the book init just created.

## R2: still holds
paths.ts is byte-identical to 2aa9217. ignorable() keeps exactly the ranges I ruled. The paths and writer R2 tests are unedited and green. The gf-arch28 guard in escape-source.test.ts pins paths.ts to the single bound 0x206f, and QE's mutation 2 showed it fails on a widening of the fold.

## G1 and G2: CLOSED. `--json` exact.
c9ac112 wraps the entry name (refusalText) and the book path (text) in escapeValue. Built-CLI probes:
- G1: entry "a" + LF + "capdesk: OK: forged " + U+202E. Text exit 2, exactly 1 stderr line starts with `capdesk:`, and the name prints as `a\x0acapdesk: OK: forged \u{202e}`. `--json` data.entries equals the raw name.
- G2: `--book <dir>` + LF + "capdesk: OK: forged". Text exit 0, stdout is one line holding `\x0a`, and no stdout line starts with `capdesk:`. `--json` data.book equals the raw path.
- QE's a2211f7 tab/CR tests close the LF-only-escape mutation.

## G3 (bare entry name that reads as a problem line): LOW. Accept with a deadline. Does not block.
- Reproduced: an entry named `capdesk: OK: forged` prints as a bare stderr line after the real INIT_TARGET_NOT_EMPTY line and the hint.
- Why low: no control byte, no line split, no behaviour change. Exit 2 and the real problem line come first. `--json` is exact. The name is at most one filename (no `/`). The attacker must place a file in the directory the owner is about to init. It is a display look-alike (CWE-451), and it bears on the "Untrusted input is data" invariant only when an agent reads text-mode stderr.
- Security view of the options: (b) with the fixed `  entry: ` label is the right control. It makes the gf-arch21 promise hold by construction, and it covers CAP-017's hostile CSV values. I agree with the Architect's rejection of (a) and (c). (b) awaits the owner and is not in this branch. That is acceptable for CAP-007.
- Deadline for the risk record: before the first of (1) the M0 release, (2) CAP-017 or any other command using refusalText for values from an import or another third-party source, (3) any kit workflow or agent that reads capdesk text-mode stderr line by line instead of `--json`. If the owner says no to (b), Security/NFR re-rates G3 before (2).
- Proposed risk owner: Olger Oeselg (owner). Low, so the Orchestrator may apply the delegation.

## Backslash point: INFORMATIONAL. Accept, no deadline, no change.
A name holding the literal text `\x0a` prints the same as one holding LF. Four printable characters cannot split or start a line, so line structure and the no-forged-line promise hold. Only text-mode fidelity is lost, which ADR-0007 "Not reversible" already accepts, and `--json` is exact. A `\x5c` fix would change CAP-055, ADR-0002 rule 4 and ADR-0007 for no security gain. Proposed risk owner: the owner (delegation applies).

## S1, the run() stack-trace path (gf-arch31): REACHABLE in M0. LOW. Accept with a deadline.
- What: run() writes a thrown Error's `stack` to stderr through escapeDocument only, which keeps LF. Node fs errors put the path in the message raw. The INTERNAL_ERROR problem line itself is value-escaped; the stack above it is not.
- Reproduced on the built CLI at a2211f7:
  - `capdesk init --book <regular file>/x` + LF + `capdesk: OK: forged`: mkdirSync throws ENOTDIR. Exit 1. stderr line 1 is `Error: ENOTDIR: not a directory, mkdir '<...>/x`, and line 2 is `capdesk: OK: forged'`, a bare forged line. Then the frames, then the real `capdesk: INTERNAL_ERROR: ... \x0a...` line.
  - The same happens with `--json`: stdout JSON is exact, but stderr carries the forged line.
  - An unreadable directory whose name holds LF: readdirSync throws EACCES, with the same result.
- Which values can reach it in M0: only the book path, which is `--book` argv or the working directory. I checked every throw site under init: git output is never echoed, ledger and lock messages are fixed, CanonicalJsonError writes keys through JSON.stringify, and the writer joins only fixed genesis paths to the root. No directory entry name, book content or git text reaches a thrown message in M0.
- Why low: the value is the caller's own argv or cwd, the same trust class as G2, which was low. The real problem line and exit 1 follow. It became reachable with CAP-007, because init is the first command whose fs calls take argv paths. ADR-0007 currently allows a stack through the document pass only, so this is not a defect against the written rule, but it contradicts the gf-arch15/gf-arch21 line-structure promise.
- Fix direction (for the Architect; it is an ADR-0007 change, so it goes with gf-arch31 and the sec3 INTERNAL_ERROR pointer): run() writes the stack with its message part value-escaped (for example, replace the leading `<name>: <message>` with `<name>: escapeValue(message)`, or print only escapeValue(message) plus frames), or prefixes each stack line with a fixed label, as gf-arch31 does for refusal data. Add a CLI test with an LF in `--book` under a regular file.
- Deadline: before the first of (1) the M0 release, (2) any kit workflow or agent that reads capdesk text-mode stderr line by line, (3) the first command that builds an fs path from book content, import data or agent text (the R2/G4 trigger: runs/<id>/proposals/<name>, artifact submit, CAP-017 imports). At (3) the value is no longer the caller's own, and S1 re-rates to medium.
- Proposed risk owner: the owner. Low, so the Orchestrator may apply the delegation.

## S2, CONFIG_INVALID "unknown key" copies a book-file key into `field` with no cap: LOW. Accept with a deadline.
- Measured through run() with a probe registry (opensBook true, mutates false) on a book made by init:
  - An implicit YAML key is capped near 1024 characters by the YAML parser (a field of 1020 characters).
  - An explicit key (`? "<200000 x k> + LF + capdesk: OK: forged"` then `: 1`) gives a 200020-character `field`. Text mode prints one 200 KB line, value-escaped (LF as `\x0a`), with exactly 1 `capdesk:` line. `--json` carries the exact 200020-character field.
  - 20000 unknown keys give 20000 problem lines (1.6 MB of stderr).
  - loadConfig reads config.yaml with an unbounded readFileSync (lstat isFile, so no FIFO).
- Reach: none through the CLI on this branch. No command has opensBook true with mutates false, and applyChanges has no caller.
- Why low: it is escaped in both modes, so there is no line forging. The key comes from the owner's own book, which a pull from the owner's remote can carry. The impact is output volume and memory: availability and noise only.
- Fix direction: cap a book-file key copied into `field` at the gf-arch15 64-code-point cap, with a marker. Cap the number of unknown-key problems (first N plus a count). Bound the config.yaml read, as readInputFile bounds an input file.
- Deadline: before the first change that calls loadConfig on an existing book: the first opensBook read command, CAP-008 doctor, or the first applyChanges caller (writer-residual trigger (a)). It can ride with the writer-residual and N1 fix.
- Proposed risk owner: the owner. Low, so the Orchestrator may apply the delegation.

## argv `--book` in NOT_A_BOOK, BOOK_EXISTS and INIT_TARGET_NOT_EMPTY: CONFIRMED. No risk.
- problemLine value-escapes message, file, field and hint.
- Probe: NOT_A_BOOK with `--book` holding LF and U+202E prints one `capdesk:` line with `\x0a` and `\u{202e}`. `--json` message equals `not a book: <raw path>` exactly.
- BOOK_EXISTS and INIT_TARGET_NOT_EMPTY take the same escape (G1 probe message, R1 probe).
- ADR-0007 allows echoing the caller's own argv.

## What the merge brought in, checked against bookGate
- CAP-055 (escape.ts, problemLine, document pass): strictly safer than CAP-001's clean(). It adds the value escape for LF and CR in every problem field and escapes the ADR-0002 set (bidi, zero-width, tag characters).
- yaml.ts (all strings double-quoted, set members as YAML escapes): config.yaml bytes change, but loadConfig and parseBook read them back (QE round-trip). Determinism holds. No path or gate effect.
- canonical.ts (brand checks, escape-set \u output): `--json` stays exact after a parse. Error paths quote keys with JSON.stringify, so they hold no raw LF.
- CAP-057 input-file.ts: no non-test caller in src, so it has no interaction with bookGate today. It follows symlinks by design (stat), uses O_NONBLOCK, fstat and a bounded read, and its messages are fixed. Pointer (INFORMATIONAL, no risk record): readInputFile is for caller-named files outside the book. A future caller must not use it to read a file inside the book, because that bypasses the R1 lstat/O_NOFOLLOW rule. Book files go through the book readers.
- CAP-056, package.json "private": no runtime surface.

## Unchanged and still holding
Writer residual, N1, QE G1 (ELOOP text), G4 (U+0130, macOS) and the K4 line from 20261129T104708Z-orchestrator-decision-b59cc223, plus K1, K3-K8 and K2 (until CAP-061), stand as recorded. ASVS L1 surface: V5.3.2 passes for every path through bookGate. The output-encoding items for this surface pass in text and JSON, with G3, S1 and S2 as the recorded residuals. NFRs: NFR-14 passes (writer-residual deadline unchanged). NFR-03, NFR-10 and NFR-04 as before. compliance_regime is empty and there is no new exposure of book data, so no hand-off to the Compliance Officer.

## Next
The Orchestrator records owner acceptance of G3, S1 and S2 (low) and the backslash point (informational) under the delegation, with the deadlines above. BA/PM tracks the S1 and S2 deadlines next to the writer-residual and N1 trigger (gf-plan23). The Architect takes the S1 stack-format change with gf-arch31. Then CAP-007 moves In Security/NFR -> Ready for UAT. Security/NFR asks for no further re-review of CAP-007 unless src/ changes again.

Evidence (scratch, not committed): /tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/d3de2b48-b0a0-4f93-b04f-4cc6e5065c8e/scratchpad/sec4/probe.mjs, probe-out.txt, probe2.mjs, probe2-out.txt, vitest.json.
