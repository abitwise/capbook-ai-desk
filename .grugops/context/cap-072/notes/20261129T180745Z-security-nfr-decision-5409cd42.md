---
id: 20261129T180745Z-security-nfr-decision-5409cd42
kind: decision
by: security-nfr
at: 2026-11-29T18:07:45.926Z
verified_by: 
confidence: high
refs:
  - CAP-072
  - CAP-012
  - ADR-0001
supersedes: 
seal: sha256:b1b4bfe622d823d887e39fb4537a02917d39eef0b054a79ae85f010d9f88bb95
---

Security/NFR, subtask cap-072-sec2. This re-checks my BLOCKED review 20261129T173833Z-security-nfr-decision-4f838a18 (F-1, LOW, under pair condition M4 from cap-012 note 20261129T173202Z-security-nfr-decision-dfcc870d and Orchestrator 20261129T173244Z-orchestrator-decision-085d86df).

- Branch: grugops/ticket-to-pr-CAP-072, head 2074771.
- Commits since my review:
  - b5b1f18, the merge with CAP-012 105f7f0;
  - 6c91658, the read-back in writeChangeSet and the readInstruction refusal;
  - 855bce4, the line built once (perf ruling 80b00245);
  - 2074771, QE tests only.
- Notes I read: Tech Lead a8d080a8, Orchestrator 80b00245, engineer 37ea6a51 and fa001add, Orchestrator b98463b6, QE 5e6f0e62 (PASS, 4 INFO).
- How I worked:
  - I read the code with git show and git diff.
  - I ran probes in a detached scratch worktree at 2074771 (Node 26, Linux), plus a git-archive copy of b5b1f18 for one comparison. Both are now removed.
  - I committed nothing and did not edit the board, tickets or queue.
  - Config: asvs_level L1, compliance_regime [].

RESULT: PASS. There is no required fix and no new risk for the owner to accept. CAP-072 can go to Ready for UAT at 2074771. It merges to main only after CAP-012 has merged at 105f7f0 (see Merge order).

## F-1: CLOSED (measured on 2074771)
My earlier probe, re-run with code-built lone surrogates through applyChanges on a book made by the real init:
- I tried four paths, each placed after two valid files in the change set: `notes/a<D800>.md`, `notes/a<DC00>.md`, a reversed pair `<DC00><D83D>`, and `notes/z<D800>.md`.
- Each one throws exactly TypeError "writeChangeSet: the ledger entry would not read back; nothing was written". The message is fixed text and holds no path.
- After each throw:
  - the snapshot, `git status --porcelain -uall` and the ledger bytes are unchanged;
  - no `notes/` directory and no `.capdesk/lock` remain;
  - readLedger equals the entries from before;
  - the next write is ok, with seq + 1 and a clean status.
- The latent U+FFFD mismatch from my first review is gone. An existing `a<U+FFFD>.md` is no longer overwritten by a write to `a<D800>.md`.
- I called writeChangeSet directly with a lone surrogate in the approval instruction, and again in an approval item id. Both give the same throw, and the book is unchanged.

The `--approval` case on the merged tree, through run() with the test gated command:
- `--approval "ok <D800> end" --json`:
  - exit 2, with exactly one error: APPROVAL_REQUIRED, field approval, message "the approval holds an unpaired surrogate", the default hint, and no file or line;
  - stdout holds no `\udxxx` escape (lookbehind regex) and stderr is empty.
- `--approval=<DC00>` in text mode: exit 2. stderr is one `capdesk:` line plus the hint line, with no U+FFFD.
- After both: the book is unchanged and readLedger is unchanged. Two later gated writes with `yes` exit 0, and the ledger grows by 2. The cap-012 Q1 brick no longer happens.
- `--approval-file` with the bytes `6F 6B ED A0 80`: exit 2, with "the approval file is not valid UTF-8", file a.txt, and the book unchanged.

Determinism:
- The same writes (init, a write of three files including a well-formed pair, then a delete plus a write, then a gated write with an approval) give byte-identical ledger.jsonl on b5b1f18 and on 2074771. Both hashes are sha256 3aae474b...06a4.
- Building the entry before step 4 changes no stored byte.

Tests: test/core/book plus test/cli/approval*: 33 files, 543/543 pass. The full gate result (2334/2334, coverage passing, 0 skips) comes from QE and the Orchestrator; I did not re-run the full suite.

## M4: MET
- (1) The general writer rule is in writeChangeSet, before the first byte. Order in writer.ts at 2074771:
  1. checkChanges (PATH_REFUSED and FILE_IMMUTABLE still come first);
  2. readLedger (a torn ledger still throws first);
  3. files from the sorted order, sha256 taken from the change-set bytes;
  4. makeEntry, then `line = entryLine(entry)`, then readsBack(line) or the throw;
  5. then the step 4 loop, which only writes or removes.
  - The check is not in makeEntry or appendEntry.
  - One check covers every core write: init.ts:189 calls writeChangeSet directly, applyChanges and applyChangesOrUnchanged reach it through writeBuilt, and storeScopedVersion goes through applyChangesOrUnchanged.
  - The read-back covers every entry field: path, command, profile, at, run, the approval instruction, item kind and id, and mode.
  - It is also sound against what lands on disk. The line is checked as a JS string. A line that passes the check is well-formed, so writeSync's UTF-8 encoding and readLedger's utf8 decode give back the same string. The `length === 1` test also refuses a line split by a raw LF.
- (2) Tests show the book byte-identical and the ledger readable after a lone surrogate in a change-set path (W1, W2, the QE roundtrip file) and in `--approval` text (C1, C2, the QE CLI file). I confirmed both above.
- (3) The readInstruction refusal is in place: an isWellFormed test before the blank test, APPROVAL_REQUIRED, field approval, fixed message. It has a run() test, and docs/commands.md approval item 3 and the guarded-writer sentence are updated. Both docs lines match the measured behaviour.

The optional `line` parameter on appendEntry (QE INFO 2): acceptable, INFO.
- appendEntry writes `line` verbatim and does not check it. That is not a check placed in appendEntry, so it keeps the placement rule.
- The only src caller is writeChangeSet, which passes the exact string it has just read back. The string is immutable, and nothing runs between the check and the append except the synchronous write loop.
- The library entry src/index.ts exports nothing, so no outside caller exists.
- A future caller could append a line that does not match its entry. writer-append-line*.test.ts pins the current use (one canonicalJson pass; the appended line equals the checked line).
- Suggestion, not required: the CAP-064 writer-call grep could also watch for new appendEntry callers.

## QE INFO 1 (init leaves folders after a code-built throw): INFO, no acceptance needed
- Measured: initBook with `now` + `<D800>` throws the fixed TypeError before any ledgered byte. It leaves the skeleton it made earlier, with no ledger, and a re-init gives BOOK_EXISTS.
- Any throw at that point in init does the same, for example an I/O error in the write loop. This is not new.
- Before M4, the same input gave a book that could not be written.
- Not reachable: the CLI builds `now` with toISOString.
- Owner of a possible cleanup: the doctor (CAP-008/CAP-009) or a future init-cleanup ticket.

## The merge with CAP-012: nothing new
- b5b1f18 has parents b12c8e9 and 105f7f0. Its tree is c4281743, the merge-tree result (QE checked it), and the two branches share no file. No conflict was resolved by hand.
- The CAP-012 surfaces now inside this branch interact with CAP-072 as follows:
  - The approval record in the ledger entry is covered by the read-back (measured above).
  - approval_mode in config.yaml goes through parseBook's surrogate refusal. Measured: `"approval_mode": "chat\uD800"` gives CONFIG_INVALID at line 2 with the fixed message and no echo, on a read and on a gated write. The config check runs before the approval check, so the book is unchanged.
  - The `--approval-file` fatal decode is unchanged.
- R-066-1 still holds with CAP-012 present. My original `? "kk\uD83D"` key and a `"\U0000DC00"` value both give exactly one CONFIG_INVALID at line 6, with no field, the fixed message, and no `\udxxx` in --json. This holds on the ungated read and on the gated write.
- CAP-012's own accepted risks (R-a MEDIUM, G1 LOW) are unchanged. They stay owned on CAP-012 with their deadlines (Orchestrator 085d86df) and are not re-accepted here: once CAP-012 merges first, CAP-072's merge carries none of that code.
- No other branch touches writer.ts, ledger.ts, approval.ts, yaml.ts or init.ts (checked against every ticket-to-pr branch). Local main is still 58227f0. `git merge-tree` of main with 2074771 is clean, and so is main with 105f7f0.

## R-066-1: mark it CLOSED when CAP-072 merges to main
- The read side is closed: config.yaml and the heads and version files through parseBook, and the ledger through parseLedger.
- The write side cannot brick the book any more (F-1 above).
- Condition: CAP-072 merges at 2074771, or at a later head that differs only by a re-merge of CAP-012 with a green gate (see below).

## Merge order: confirmed, with one condition
- 105f7f0 is an ancestor of 2074771. CAP-012 merges first at 105f7f0, after its UAT and the owner's accept. Then CAP-072 merges, and its merge carries only its own commits.
- CAP-072 must not merge before CAP-012. That would bring CAP-012's code to main without its UAT.
- The condition was already in the Tech Lead plan a8d080a8. If CAP-012 gets any new commit before it merges, CAP-072 merges the new CAP-012 head again and re-runs the gate. A Security delta is needed only if the new commits touch approval.ts, writer.ts, ledger.ts, config.ts or yaml.ts.
- Nothing else is needed.
- For UAT: CAP-072's branch holds CAP-012's code until CAP-012 is on main, so the UAT Planner should scope CAP-072's UAT to CAP-072's own delta (58227f0..b12c8e9 plus 6c91658..2074771).

## Checklist (ASVS 5.0, L1 filter) and NFRs
- V2.2.1, an expected structure on input: PASS. The core refuses a string its own read refuses, on both the write and the read side.
- V2.2.2, validation in the trusted layer: PASS (core writeChangeSet and readInstruction).
- V1.2.3, JSON output keeps its structure: PASS. I measured 0 `\udxxx` escapes in --json for every case above.
- V5.3.2, file paths: a path that is not well-formed is now refused before any write (as INTERNAL_ERROR, not PATH_REFUSED). That is enough, because no user text reaches a path.
- NFR-02: PASS. NFR-10 (a refusal has a fixed reason and leaves the book unchanged and usable): PASS. F-1 was the open part, and it is closed.
- NFR-03 (every core write is in the ledger): PASS. The ledger/disk name mismatch through U+FFFD is closed.
- NFR-14: PASS.
- No Compliance hand-off: the change only narrows what the core accepts, and it adds no data flow.

## Risks and ratings
- F-1, LOW: CLOSED. No fix remains.
- QE INFO 1 (init skeleton after a throw): INFO.
- QE INFO 2 (appendEntry's unchecked `line`): INFO.
- QE INFO 3 (a doc line over 80 columns) and QE INFO 4 (a process note): INFO.
- None of these needs the owner's acceptance.
- Windows argv: UNKNOWN - verify (not a supported platform). Even there, a lone surrogate in `--approval` is now a usage refusal, and the writer's read-back covers every other field.
- Not checked: Node 24 and macOS.

Move: none by me. Security/NFR owns In Security/NFR -> Ready for UAT on PASS. CAP-072 can go to Ready for UAT at 2074771 under the merge-order condition above. The board is the Orchestrator's to move.
