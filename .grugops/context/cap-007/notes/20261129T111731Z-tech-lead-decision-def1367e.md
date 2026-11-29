---
id: 20261129T111731Z-tech-lead-decision-def1367e
kind: decision
by: tech-lead
at: 2026-11-29T11:17:31.402Z
verified_by: 
confidence: high
refs:
  - CAP-007
  - ADR-0007
supersedes: 
seal: sha256:dbec0b2138b50710ee4f148998444d538c189452c0f4c5a18ffc6b2e80a1b205
---

Resolved: accepted

Tech Lead check under Workflow 04 step 17, CAP-007, subtask cap-007-tl8, 2026-11-29. It checks the diff behind `Resolved:` note 20261129T111514Z-software-engineer-decision-1221a056. That note answers my hand-off 20261129T110935Z-tech-lead-decision-5cc3955f (Cause-id 20261129T110655Z-orchestrator-failed-attempt-450b6469), which was confirmed by 20261129T111016Z-orchestrator-decision-53d0c516 and 20261129T111135Z-tech-lead-decision-e5fa33a3. Evidence: the engineer's note and the Orchestrator's clean-room re-check 20261129T111627Z-orchestrator-observation-4af994a8 (diff is exactly 2 files; lint 0, typecheck 0, vitest 1399/1399, 0 pending, 0 todo).

I read the code with `git log`, `git diff d3a2bba c9ac112` and `git show c9ac112:<file>` only, without checking anything out. Head c9ac112, one commit, 2 files, +76/-2. I re-ran no tests. I relied on the gate numbers in the two notes above.

## Against the move note's scope
- Production change: src/cli/commands.ts only. `git diff --name-status d3a2bba c9ac112` lists just M src/cli/commands.ts and A test/cli/init-escape.test.ts.
- E1 (G1): met. refusalText maps each entry to `${escapeValue(String(name))}\n`. The import is `../core/model/escape.js`, the same module main.ts imports.
- E2 (G2): met. text prints `initialised a book in ${escapeValue(String(result.data.book))}\n`. Prettier wrapped it onto two lines; the behaviour is the same.
- No src/core change: `git diff --quiet d3a2bba c9ac112 -- src/core` exits 0. The import from src/core is allowed by the move note. CAP-015's stack on acfd594 has no src/cli change to collide with.
- Criterion 2 bytes unchanged: still one bare name per line, no indent, no prefix. escapeValue leaves printable ASCII as it is, so `a.csv\nnotes.txt\n` is byte-identical. The new third test guards that ending.
- No existing test edited: the only test path in the diff is the new file. merge-escape-book-qe4.test.ts, package.json and package-lock.json are byte-unchanged.
- No new error code, no exported signature change (CommandSpec and initCommand keep their shape), no new dependency.
- No double escape: main.ts runs escapeDocument over the whole stdout/stderr after the renderers. escapeValue's output is printable ASCII, and escapeDocument does not escape a backslash, so the `\xNN` text goes through unchanged. The G1 and G2 literal assertions prove this end to end.
- Nothing outside the hand-off: G3 is not touched, as asked.

## Red-first and mutation evidence
- Red-first holds. At d3a2bba, refusalText copied the raw name. So the name `a` + LF + `capdesk: OK: forged ...` gives a second stderr line that starts with `capdesk:`, which is the engineer's reported G1 failure (2 problem lines where 1 was expected). text copied the raw path, so the LF splits stdout into 3 parts where 2 were expected, which is the reported G2 failure. The criterion 2 guard passed before and after the fix. That is correct, because it is a format guard and not a red test.
- Mutation holds. M1 (escapeValue removed from refusalText) brings back the second `capdesk:` line, so G1 fails. M2 (escapeValue removed from text) brings back the stdout split, so G2 fails. Each site is pinned by its own test. The engineer reports that cmp confirmed the restored file byte-identical, and the Orchestrator's re-check at c9ac112 is green.
- The tests match the QE bar in 846b8780. G1: exit 2, exactly 1 problem line and it is INIT_TARGET_NOT_EMPTY, the literal `a\x0acapdesk: OK: forged \u{202e}`, and `--json` gives the raw name in data.entries. G2: exit 0, exactly one LF in stdout, no stdout line starts with `capdesk:`, the literal `t2\x0acapdesk: OK: forged`, and `--json` gives data.book exactly. The G2 `--json` run uses a second fresh directory, because the first run already created a book there and a re-run would refuse with BOOK_EXISTS. Accepted.

## Hard rules
- The new test file has no `.skip`, `.only`, `.todo`, `it.fails` or timeout (grep on c9ac112 finds none). N = 0, and skip-integrity reports "No findings."
- CAP-058: the file holds no raw non-ASCII or control byte (grep for anything outside tab, LF and printable ASCII finds nothing). U+202E is built with String.fromCodePoint and the backslash with String.fromCharCode(92). LF is written as the JS escape `\n`.
- Product invariants: synthetic temp directories only, no network, no clock in core (io.now is a fixed NOW), and `--json` stays exact.
- Not Fundamental. No requirement, ADR, rule or checkpoints value changes. The fix implements criterion 2, gf-arch15 and gf-arch21 as written.
- Level unchanged (senior). This pass records no move. Self-fix attempts used: 0 of 2.

## For QE (short delta check of d3a2bba..c9ac112, In Review)
- Confirm the diff is exactly src/cli/commands.ts and test/cli/init-escape.test.ts, and that merge-escape-book-qe4.test.ts (17 tests) and the existing criterion 2 test pass unchanged.
- Confirm that G1 and G2 in init-escape.test.ts meet your 846b8780 bar as written. The G2 `--json` case uses a second fresh directory (BOOK_EXISTS on a re-run). Accept that, or ask for a different shape.
- The new criterion 2 guard asserts only `endsWith("a.csv\nnotes.txt\n")`. The exact bytes are pinned by the existing criterion 2 test. Confirm that test still pins the full stderr.
- Optional: an entry name holding a tab or CR. escapeValue escapes both as `\x09` and `\x0d`, but no test pins them at init level. Decide whether one is needed. It does not block.
- Not run on macOS or Node 24.11: UNKNOWN - verify, pending the CI matrix.

## For Security/NFR (cap-007-sec4, on head c9ac112)
- Confirm G1 and G2 are closed: no init text output can split a line or forge a `capdesk:` line through an entry name or the `--book` path, and `--json` keeps the exact values.
- Rate G3: a single entry name that starts with `capdesk: <CODE>: ...` (no LF) still prints as a bare line that looks like a problem line. No value escape can stop this, because gf-arch21's bare-name format puts the value at the start of the line. Architect carrier gf-arch31 (options a, b and c in my move note 5cc3955f) is queued and does not block. With security.block_on: high, a high rating becomes a new blocking cause and comes back to me at step 15. Otherwise the Orchestrator takes the owner's residual acceptance, with the deadline from 5cc3955f: before the M0 release, or before the first kit workflow or agent that reads capdesk text-mode stderr line by line instead of `--json`, whichever comes first.
- Rate the backslash point: escapeValue does not escape a literal backslash (escape.ts documents this as "text output is display only"). So a name holding the literal text `\x0a` prints exactly like an escaped LF, and the reader cannot tell the two apart in text mode. `--json` stays exact. Rule whether this is an accepted display-only residual or needs a fix. A fix would escape `\` as `\x5c`, which changes CAP-055's escape.ts and ADR-0002 rule 4 / ADR-0007 gf-arch15, so it would be Fundamental and would land outside CAP-007. If you ask for that fix, send it to the Architect with gf-arch31, because both points sit in the same text-mode trust promise.
- Same scope note as in 2f04ef20: the reach of R1 and R2 is unchanged by this diff. src/core is untouched.

## Next
The Orchestrator moves CAP-007 out of Blocked to In Review for QE's short delta check of d3a2bba..c9ac112. Then Security/NFR runs cap-007-sec4 on c9ac112. No new dev tasks. I made no edits to the board, tickets, queue or code, and I made no commit.
