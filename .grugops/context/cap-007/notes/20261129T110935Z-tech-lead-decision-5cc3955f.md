---
id: 20261129T110935Z-tech-lead-decision-5cc3955f
kind: decision
by: tech-lead
at: 2026-11-29T11:09:35.933Z
verified_by: 
confidence: high
refs:
  - CAP-007
  - ADR-0007
  - CAP-055
supersedes: 
seal: sha256:1cb82b7b68585ee08e618cb2d45aa954403ee66023694420f4d0811046d41eed
---

Move: hand-off
To: software-engineer
Cause-id: 20261129T110655Z-orchestrator-failed-attempt-450b6469
Adapter: grugops-software-engineer-senior
Gate-failure stop: applies. The failed-attempt note opens with `Cause: gate`. `checkpoints.exhaust_self_fix_budget` is absent from .grugops/factory.config.json, so the default `block` holds. Nobody is dispatched until a human answer confirms this move (step 16). The ticket stays in Blocked until then. The owner wrote a delegation in answer note 20261129T100240Z-orchestrator-decision-ecadf64c ("I allow you to do similar decisions 1, 2 and 3"; decision 1 was a yes to a hand-off to the senior engineer). The Orchestrator decides whether that delegation covers this move, and records the answer in a note naming the owner. I record `Confirmed:` only after that answer note exists.

Tech Lead step 15 decision for CAP-007, subtask cap-007-tl7, 2026-11-29. Inputs:
- failed-attempt 20261129T110655Z-orchestrator-failed-attempt-450b6469 (Cause: gate);
- QE delta 20261129T110604Z-qe-e2e-observation-846b8780 (BLOCKED_NEEDS_FIX: G1 medium, G2 low, G3 low);
- engineer merge note 20261129T105731Z-software-engineer-observation-4e11fa86 (merge acfd594);
- my plan 20261128T213939Z-tech-lead-decision-0ac65d46, section "CAP-055 and ADR-0002 rule 4": "If CAP-055 merges first, CAP-007 applies its value escape to each entry line";
- my acceptance 20261129T101433Z-tech-lead-decision-2f04ef20 and my hand-off 20261128T231835Z-tech-lead-decision-4a25662a, with its confirmation 20261129T100347Z-tech-lead-decision-e5457cdc.
Design: ADR-0007 Output, gf-arch15 (the value escape covers "any text a command's text renderer copies from argv ... or a directory listing"; Line structure, L4) and gf-arch21 (refusal data in text mode), plus CAP-007 criterion 2 ("Each name goes through the ADR-0007 value escape once CAP-055 has landed").
Code read with git show at d3a2bba (branch head = acfd594 + QE's test-only commit): src/cli/commands.ts lines 84-89, src/cli/main.ts problemLine (lines 551-561), src/core/model/escape.ts.

## Move count and why a hand-off
- Earlier Tech Lead notes on CAP-007 with a `Move:` line: 82060276 (Move: re-plan, confirmed yes by aa75e1c6) and 4a25662a (Move: hand-off, confirmed yes by e5457cdc). Plan 0ac65d46 and acceptance 2f04ef20 have no Move line.
- The one other move is spent (the re-plan). So re-plan, split and an Architect pass are all spent.
- The escalation is used up: the engineer is already senior, the top level.
- So step 15 says hand-off, to the role whose job covers the cause.
- The cause is an implementation omission against rules that already exist: CAP-055 landed first, so the merge had to route init's two text renderers through escapeValue. Criterion 2, gf-arch15 and gf-arch21 already require it, and my plan assigned it. Neither design nor scope is the cause. Receiving role: Software Engineer.
- New cause. The earlier causes were 5797c327 (QE gaps) and 69530f3c (R1/R2). No disputed round is counted.
- Hand-offs for cause 450b6469: 1 of 3. Hand-offs on CAP-007 in total: 2 (4a25662a, then this one). The stop before a fourth hand-off is not reached. A hand-off counts toward no move limit.
- Not Fundamental: no requirement, ADR, rule or checkpoints value changes.
- Level stays senior. Re-score of this fix, for the record:
  - F1 = 0: 2 files.
  - F2 = 0: exact lines and red tests.
  - F3 = 2: security, output integrity (L4).
  - F4 = 0: same shape as problemLine in main.ts.
  - F5 = 1: new CLI tests in one layer.
  - F6 = 0: initCommand only.
  - Sum 3. Rule 7 gives at least mid. Moving the level down would be a re-score (a re-plan move), and that move is spent. The owner's delegation also named senior. So the adapter stays grugops-software-engineer-senior.

## Plan for the engineer (branch grugops/ticket-to-pr-CAP-007, continue from head d3a2bba)
Hard rules:
- Change exactly one production file, src/cli/commands.ts. Do not change any file under src/core. CAP-015 (grugops/ticket-to-pr-CAP-015-r3) is stacked on acfd594 in another worktree, and a src/core change would collide with it. Importing from src/core is fine.
- Do not edit any existing test. test/cli/merge-escape-book-qe4.test.ts (d3a2bba), the criterion 2 test, escape.test.ts, escape-qe.test.ts and every other file under test/ stay byte-unchanged. No skip, no todo, no only, no `it.fails`, no loosened assertion, no longer timeout. If you dispute a test, say so in a note and leave the test unedited.
- No format change. Entry lines stay one bare name per line, with no indent and no prefix. The criterion 2 bytes `a.csv\nnotes.txt\n` stay as they are. G3 is outside this hand-off (see below).
- No new error code, no exported signature change, no new dependency.

E1. G1 (medium, blocks). File: src/cli/commands.ts, initCommand.refusalText (line 88).
- Change: wrap each name in escapeValue: `${escapeValue(String(name))}\n`. Add `import { escapeValue } from "../core/model/escape.js";`, the same import main.ts uses.
- Red test, taken from the QE note (put it in a new test file, for example test/cli/init-escape.test.ts):
  - Given a temp directory holding one file whose name is built at run time as "a" + LF + "capdesk: OK: forged " + String.fromCodePoint(0x202e),
  - when `capdesk init --book <dir>` runs in text mode through run(),
  - then it exits 2, exactly 1 stderr line starts with `capdesk:`, and stderr contains the literal text `a\x0acapdesk: OK: forged \u{202e}` (the backslashes are literal characters).
  - And when the same run uses `--json`, then `data.entries[0]` is exactly the raw name. The escape is for text mode only.

E2. G2 (low, blocks). File: src/cli/commands.ts, initCommand.text (line 84).
- Change: `initialised a book in ${escapeValue(String(result.data.book))}\n`.
- Red test, taken from the QE note (same new file):
  - Given `--book` set to `<tmp>/t2` + LF + "capdesk: OK: forged" (built at run time),
  - when `capdesk init` runs in text mode,
  - then it exits 0, stdout is exactly one line (one LF, at the end), no stdout line starts with `capdesk:`, and stdout contains the literal text `t2\x0acapdesk: OK: forged`.
  - And with `--json`, `data.book` is the exact resolved path.

Mutation check, to record in the observation note: remove escapeValue from each of the two sites, one at a time. Each removal must make at least one new test fail. Restore the code afterwards.

Gate (Workflow 05):
- lint, typecheck and build exit 0. Prettier is clean on the changed and new files.
- `npm test` has 0 failed, including all 17 tests in merge-escape-book-qe4.test.ts and the criterion 2 test. Coverage is at or above the threshold.
- `node scripts/check-licences.mjs` ok.
- Skip count N measured (expected 0). skip-integrity says "No findings."
- Self-fix budget: quality.self_fix_attempts = 2. After that, report BLOCKED with a failed-attempt note.
- This host has no gate stamp, so the results go in an observation note.

After the fix:
- The engineer answers this hand-off per step 17 in a `Resolved:` decision note that names this note.
- My step 2 pass then checks the diff d3a2bba..head.
- Then QE does a short delta check of that diff (In Review).
- Then the Security/NFR delta check cap-007-sec4 runs on the fixed head. That is where Security confirms G1 and G2 and rates G3.

## G3: not part of this move. Accepted with a carrier, and CAP-007 does not block on it
Why it does not go to the Architect now as a block:
- QE rates G3 low and says it does not block this delta. The gate cause is G1 plus G2, and this move answers the gate cause.
- An Architect pass on CAP-007 is spent: the re-plan used the one other move. The only route left would be a hand-off. That would park a ticket whose gate cause can be fixed today behind a finding nobody has said blocks.
- Every possible fix changes ADR-0007 gf-arch21 or the criterion 2 format. Both are Fundamental and need the owner's approval. Inside CAP-007 that means a long wait for a low finding.
- The gap is not a CAP-007 defect. The bare-name-per-line format comes from gf-arch21 and criterion 2. CAP-007 builds what they say. The conflict is between gf-arch21's promise ("It never writes a `capdesk: <CODE>:` problem line") and its own format. When the line starts with a copied value, no value escape can keep that promise. The same may hold for any other text renderer that starts a line with a copied value.

Carrier:
1. The Orchestrator queues a separate Architect design subtask on context cap-007, refs ADR-0007 and CAP-007. It is not a CAP-007 move and it does not block CAP-007. The Architect rules on gf-arch21 against line-start values in text renderers. These are options for the Architect to weigh; I choose none of them:
   - (a) Narrow the promise to line structure only: no value splits a line, line consumers use `--json`, and refusal-data lines are data.
   - (b) Give refusal-data lines a fixed indent or prefix, as the hint line already has. This changes the criterion 2 format.
   - (c) Neutralise a leading `capdesk:` in a value at line start. This would touch CAP-055's escape.ts.
   - Each option is Fundamental (an ADR or criterion change), so the owner approves before anything changes.
2. Security/NFR rates G3 in cap-007-sec4. If Security rates it high (security.block_on: high), it becomes a blocking cause and comes back to me at step 15 as a new cause.
3. Otherwise the owner accepts G3 as a residual, through the Orchestrator, until the ruling's follow-up lands. Deadline for the follow-up (BA/PM cuts it after the ruling): before the M0 release, or earlier, before the first kit workflow or agent that reads capdesk text-mode stderr line by line instead of `--json`.

## Side note for Security (sec4), not a cause
escapeValue does not escape a backslash, as escape.ts documents. So a file whose name holds the literal text `\x0a` prints the same as an escaped LF. Text output is display only, and `--json` is exact. Security may confirm or rate it.

## Board and dispatch
- CAP-007 stays in Blocked.
- When the human answer exists and I have published `Confirmed: yes` naming this note, the `## Blocked` owner becomes the Software Engineer. Step 16 then queues grugops-software-engineer-senior under a new subtask id, ref .grugops/context/cap-007/, on grugops/ticket-to-pr-CAP-007 from d3a2bba. The engineer owns the exit from Blocked per step 17.
- On `Confirmed: no`, this move is neither carried out nor counted.
- The Orchestrator queues G3's Architect subtask separately.
- I made no edits to the board, tickets, queue or code.

## Question for the owner (the Orchestrator asks once, or applies the owner's delegation if it judges it covers this)
Move (yes/no): Do you confirm handing CAP-007 back to the senior engineer, on the same branch? The fix is two lines in src/cli/commands.ts, so that init's text output escapes directory entry names and the --book path. QE's two failing cases are the bar. No existing test is edited, and src/core is not touched.
G3 (accept as residual / block on it): accept the bare-file-name look-alike line as a low residual while the Architect rules on the format separately, or hold CAP-007 until that ruling?
