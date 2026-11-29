---
id: 20261129T145156Z-security-nfr-decision-7e1df2f6
kind: decision
by: security-nfr
at: 2026-11-29T14:51:56.902Z
verified_by: 
confidence: high
refs:
  - CAP-066
  - NFR-14
supersedes: 
seal: sha256:55370c16e52dd5baf1168e9c740c8cb0bb86a6eb7277c3c9f470667639df6ae8
---

Security/NFR review of CAP-066 (subtask cap-066-sec), 2026-11-29. Result: PASS_WITH_RISKS. No required fix. Two LOW risks go to the owner. The Orchestrator may apply the owner's delegation to them. CAP-066 can move In Security/NFR -> Ready for UAT.

Reviewed: grugops/ticket-to-pr-CAP-066 at head 94422e6, cut from main 63dfea3 (the merge-base is main, 5 commits). The src diff is src/core/book/config.ts only (+60/-4). The rest is 4 new test files. Sources: CAP-066.md (8 criteria and the Deadline section); the Tech Lead plan 20261129T142401Z-tech-lead-decision-f0e8d74d; the engineer note 20261129T143119Z-software-engineer-decision-b22996de; QE PASS 20261129T144449Z-qe-e2e-observation-eb910d00; the CAP-007 S2 text (cap-007 note 20261129T112757Z-security-nfr-decision-0d856c4a) and its acceptance (20261129T112835Z-orchestrator-decision-065d6b6f). Rulings: gf-arch32, ADR-0020 rule 1, ADR-0007 Output, ADR-0004 gf-arch24 item 2. Config: lean, asvs_level L1, block_on high, compliance_regime empty.

Probes: detached worktrees of the branch and of main 63dfea3 in the scratchpad (npm ci, build), driving dist/ through loadConfig and through run() with a probe registry (opensBook true, mutates false) on a book made by init. Scripts: scratchpad probe66.mjs, race66.mjs, worst66.mjs (not committed). On the branch I also ran the config and book tests: 7 files, 106/106. typecheck 0, eslint on config.ts 0. QE and the Orchestrator already ran the full gate at 94422e6 (1813/1813), and I did not repeat it.

## 1. Does it close CAP-007 S2? Yes, measured on the branch.
Each S2 measurement, main 63dfea3 -> branch 94422e6:
- S2 probe 1 (an explicit key of 200000 k plus `\n` and `capdesk: OK: forged`, a 200113-byte file). main: field 200020 characters, 200098 bytes of stderr, 200203 bytes of JSON. branch: 1 problem, `the config file is larger than 65536 bytes`, 97 bytes of stderr, 202 bytes of JSON, 0.2 ms.
- S2 probe 2 (20000 keys, 200083 bytes). main: 20000 lines, 1620000 bytes of stderr, 1940091 bytes of JSON, 1.4 s. branch: the same 1-line size refusal, 0.4 ms.
- The worst case for the count that fits inside the bound (11130 short keys, 65531 bytes). main: 11130 lines, 877938 bytes of stderr, 1056109 bytes of JSON. branch: 201 lines (200 plus the count problem `... has 11130 faults ...`), 15908 bytes of stderr, 19213 bytes of JSON.
- The worst case for the cut that fits inside the bound (one explicit key that fills a 65536-byte file). main: field 65444 characters, 65519 bytes of stderr. branch: field 67 characters (64 plus `...`), the cut message, a 170-byte line.
- An unbounded read. See section 2.

So the S2 risk is closed on the branch. The deadline (before the first change that calls loadConfig on an existing book) stays met only if CAP-066 merges to main before CAP-008 or CAP-010 is pulled. That is the ticket's hard prerequisite, and the Orchestrator keeps it. Once CAP-066 is on main, S2 can be marked closed.

## 2. The read bound: PASS
- At most 65537 bytes are held. The code does `Buffer.allocUnsafe(BOOK_FILE_MAX_BYTES + 1)`, and the loop is `while (total < limit)` with the length `limit - total`, so it never reads past the buffer. It reads once, and there is no other read of config.yaml in src: `git grep` shows only bookGate main.ts:183 and writer.ts:235 calling loadConfig, and init writes the file. The size check runs before the TextDecoder and before parseBook, so an oversized file is never decoded. The tests show this: 65537 bytes of 0xFF gives the size message, and a 4-byte character that straddles the bound gives the size message. The fd is closed in `finally` on every path after open. ENOENT still gives `missing`, and other errnos are rethrown as before, so there is no new throw class.
- The scratch buffer `buf.subarray(0, total)` is local and goes only to the TextDecoder. It is never returned, so the tail of the uninitialised allocUnsafe memory is not exposed. input-file.ts copies its buffer because it returns the bytes. Info, no action.
- lstat runs before open. `lstatSync(file).isFile()` stays first, and QE's mutation of open-before-lstat turns 2 tests red.
- A FIFO, a symlink (valid, dangling, to a directory, or to a big file), a directory and a missing file all give fixed messages. QE covered them, and the FIFO test runs in a child process with a 10 s SIGKILL.
- A device. Making a device node needs root, so the only ways a device can sit at the path are a symlink, which lstat refuses, or the race in section 5. The race simulation (lstat patched to swap the path for a symlink to /dev/zero after the real lstat) gives this. branch: `the config file is larger than 65536 bytes` in 1 ms, RSS 68 MB. main: readFileSync did not return within 8 s and was killed. So the bound also caps the memory a device swap can cost.
- The `.capdesk` directory as a symlink is not this change's surface. bookGate refuses it through notABook before loadConfig. The writer path is CAP-064 R1.
- ASVS L1 V5.2.1 (file size) passes for config.yaml. NFR-14 ("oversized files") passes for config.yaml, with evidence in criteria 6 and 7 and the QE bound tests.

## 3. The output cap and cut as output-size DoS controls: PASS
- The cut walks `for...of` by code point, stops at the 65th, and uses `slice(0, end)` on the code-unit offset. It builds no array of the key and never splits a pair: QE's astral cases are well-formed. The cut runs before the stable byCodeUnit sort, so the output is deterministic. QE ran two runs in each mode and got byte-identical output (NFR-01). Only the key segment is cut, so `git.` is kept.
- The cap runs after the sort over the whole list, using `problems.length = 200` and then one count problem. That problem holds only numbers and fixed text, with no field, line or hint, and `data` stays `{}`.
- The worst output at the bound, measured with 239 distinct keys of tag characters (U+E0000-E007F, 9 escaped bytes each) in a 65330-byte file: 201 lines, 136516 bytes of stderr, the longest line 681 bytes, 178221 bytes of JSON. main gives 159891 and 211128 bytes for the same file. So the output now has a hard ceiling of about 2.1x the file size in text and 2.7x in JSON. Before CAP-066 it grew with the input and had no limit. Info, no action.
- CPU at the bound is dominated by the YAML parse (about 0.5 s for 11130 keys). This is unchanged from main, and the cut, cap and sort add nothing measurable. 30000 nested `[` and 12000 nested `{a:` both fail as a fixed YAML-error line (0.1-0.3 s), with no stack-overflow crash. The alias bomb was already handled in parseBook.
- ASVS L1 V1.2.3 (JSON encoding) and V2.2.1 (validation against limits) pass for this surface.

## 4. QE gap 1, a lone surrogate in `field`: LOW (risk R-066-1). Accept with a deadline. Not a CAP-066 fix.
- Measured: `? "kk\uD83D"` gives field `kk\ud83d` on main and on the branch (identical). A YAML escape is processed after the fatal UTF-8 decode, so ADR-0007 gf-arch15's premise ("decoded input holds no lone surrogate") does not cover parsed YAML strings. The cut never splits a pair itself, and keeps a lone surrogate only when one is already in the key.
- What the output carries:
  - `--json` writes `\ud83d`. That is valid JSON grammar, but RFC 8259 §8.2 says receivers handle it unpredictably: some parsers refuse it, others replace it with U+FFFD.
  - Text mode: the escape set does not cover U+D800-DFFF, so the run() string holds the lone surrogate. When that string is UTF-8 encoded for stderr, the bytes are EF BF BD (U+FFFD), so the stderr bytes stay valid UTF-8. This corrects QE's "written to stderr as a lone surrogate", which is true only of the run() string.
  - So text shows U+FFFD while the library and `--json` hold the surrogate. Values match between the library and `--json`; the text rendering differs.
- A lone surrogate cannot forge a line or inject anything. It is not a data change either: stringifyBook writes it back as `\ud83d`, and it parses back equal, which I probed.
- Why LOW: the input is the owner's own book (or a pull of it). The only impact is that a strict JSON consumer may refuse one envelope, and text shows a replacement character.
- Not CAP-066 scope. It applies to every string parsed from book YAML, not only config keys, and ADR-0007 has to decide the form.
- Follow-up, owner of the fix: the Architect. Correct the ADR-0007 gf-arch15 premise and pick one form: parseBook refuses an unpaired surrogate escape with a fixed reason, or the value escape writes U+D800-DFFF as `\u{d83d}` in text mode and canonicalJson keeps `\ud83d`. Then BA/PM places the build. It can ride with gf-arch31, the ADR-0007 output change already waiting for the owner for S1/G3, or with CAP-067.
- Deadline: "Before the first of: the M0 release; or the first kit workflow or agent step that parses capdesk `--json` with a parser that refuses an unpaired surrogate escape."
- Proposed risk owner: the owner (Olger Oeselg). LOW, so the Orchestrator may apply the delegation.

## 5. QE gap 5, the lstat-to-open race: LOW (risk R-066-2). Accept with a deadline. Unchanged from main.
- Measured with lstat patched to swap the path after the real lstat:
  - A symlink to /dev/zero: refused by the bound (section 2). This is better than main.
  - A symlink to a regular file outside the book: it is read, and its unknown key comes out as `field: secret_from_outside_the_book`. main does the same. On the branch the output is capped at 64 code points per key and 200 problems.
  - A FIFO: `openSync(file, "r")` blocks without end (killed at 6 s), on main and on the branch.
- Precondition: a process that can write `.capdesk/` while capdesk is running, which means the owner's own account or an already-compromised one. A git pull cannot set up the race: git stores no FIFO, and a committed symlink is refused by lstat.
- Fix direction, about 5 lines: open with `constants.O_RDONLY | constants.O_NONBLOCK | constants.O_NOFOLLOW`, then `fstatSync(fd).isFile()` before the read, as input-file.ts does and as CAP-008 and CAP-015 already require for book reads.
- Deadline: "Before the first of: the M0 release; or the change that moves the config read onto the book read (CAP-008 or CAP-009, CAP-066 check (c)), which must then open config.yaml with lstat on each component, O_RDONLY|O_NONBLOCK|O_NOFOLLOW and fstat. It becomes MEDIUM if an unattended or scheduled run opens the book before then, because a hang there is silent."
- Proposed risk owner: the owner (Olger Oeselg). LOW, so the Orchestrator may apply the delegation.
- This risk is separate from K4 (the gate-to-writer swap on `.capdesk`). K4 stands as recorded.

## 6. Anything new
- No new exposure. config.ts reads the same file at the same path, built from the CLI book root plus a constant. It adds no CommandSpec, no loadConfig or applyChanges caller and no export beyond the two constants. `opensBook: true` gives 0 hits.
- CAP-064 check: no match. CAP-065 T4 check: no match. The node:fs calls are lstat, open, read and close on path.join(root, CONFIG_FILE). Neither is a prerequisite.
- QE gap 4 (the cut can separate a combining mark or a ZWJ sequence from its base): info. It is a display matter, pinned by a QE test, as ADR-0007 specifies. No action.
- Out of scope and unchanged: ledger.ts readLedger, lock.ts and writer.ts readIfExists still use readFileSync. The ledger stays unbounded by ruling (ADR-0004 gf-arch24 item 2, gf-arch32; CAP-067 Out of scope). The lock read is CAP-064 N1.
- Nothing at medium or above. Nothing reaches block_on high.

## Required fixes
None.

## Risks for the owner
- R-066-1 LOW: an unpaired surrogate from a YAML escape reaches `field`. It is pre-existing. Architect follow-up on ADR-0007 gf-arch15. Deadline as in section 4.
- R-066-2 LOW: the lstat-to-open race on config.yaml (a FIFO swap hangs; a symlink swap reads one outside file, capped). It is pre-existing, and the bound now caps a device swap. Fix with O_NONBLOCK|O_NOFOLLOW plus fstat. Deadline as in section 5.
- Info: the worst output at the bound is 201 lines, 136516 bytes of text and 178221 bytes of JSON. The scratch buffer is not exposed. QE gap 4.

## NFRs reviewed
- NFR-14 passes for config.yaml: symlink refused, non-regular refused, oversized refused, no custom tags. R-066-2 is the recorded residual.
- NFR-01 passes (QE byte-identical runs; the cut runs before a stable sort).
- ASVS L1: V5.2.1, V1.2.3 and V2.2.1 pass for this surface. V5.3.2 is unchanged: the path is a constant under the CLI root.
- compliance_regime is empty, and config.yaml holds no personal or financial data, with no new exposure. So there is no Compliance Officer hand-off.

## Next
The Orchestrator records R-066-1 and R-066-2 as LOW under the owner's delegation, with the deadlines above. It routes R-066-1 to the Architect (ADR-0007 gf-arch15, possibly with gf-arch31) and R-066-2 to BA/PM to track next to CAP-008/CAP-009 check (c). It moves CAP-066 In Security/NFR -> Ready for UAT, and marks CAP-007 S2 closed when CAP-066 merges to main. I edited no board, ticket, queue or code, and committed nothing. The probe worktrees were removed after the review.
