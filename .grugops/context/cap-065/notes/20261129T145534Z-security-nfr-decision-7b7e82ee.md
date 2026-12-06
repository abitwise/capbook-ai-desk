---
id: 20261129T145534Z-security-nfr-decision-7b7e82ee
kind: decision
by: security-nfr
at: 2026-11-29T14:55:34.853Z
verified_by: 
confidence: high
refs:
  - CAP-065
  - ADR-0007
supersedes: 
seal: sha256:ae85d0efea2addbcbfba2358202513233db186b1f1876f4a76c69e072257ff7a
---

Security/NFR review of CAP-065 (subtask cap-065-sec), 2026-11-29. Linux, Node v26.12.1. Branch grugops/ticket-to-pr-CAP-065 at head eb01b90, cut from main 63dfea3.

**Result: PASS_WITH_RISKS.** There are no required fixes and no finding at or above `security.block_on` (high). G3 and S1 are closed on the branch. The residuals below are LOW or INFO. Two of them, C2 and the frame look-alike, are already owner-approved in the ADR-0007 gf-arch33 text. CAP-065 can move In Security/NFR -> Ready for UAT.

Sources read:
- AGENTS.md; roles/security-nfr.md; Workflow 16; the L1-filtered checklist;
- ticket CAP-065.md, including the deadline and triggers T1 to T4;
- Tech Lead plan 984d60ad; engineer note e6df3a1a; Orchestrator notes a46b60fa and b5dc9874; QE PASS ca79b384 with its gaps 1 and 2;
- my CAP-007 note 20261129T112757Z-security-nfr-decision-0d856c4a, sections G3 and S1;
- ADR-0007 lines 69, 71, 99 and 120-135 (gf-arch31 (b), gf-arch33, "owner-approved 2026-11-29"), 318-320 and 364;
- NFR-01, NFR-08 and NFR-10.

How I read the code: `git diff main...grugops/ticket-to-pr-CAP-065`, read-only. src/core is unchanged and package.json and package-lock.json are unchanged. The src change is src/cli/commands.ts (+3/-1) and src/cli/main.ts (+24/-5). `git grep stderr -- src` finds exactly one writer: src/cli/index.ts writes `run().stderr`.

How I probed: I used two detached scratch worktrees, the branch at eb01b90 and main at 63dfea3, each built with `npm run build`. Both are now removed. Nothing was committed or pushed.

## 1. G3 and S1: CLOSED, measured with my original repro
Probe: scratchpad/sec65probe/probe.mjs, which extends my cap-007-sec4 probes P3, P4 and P5 (sec4/probe.mjs) on the spawned dist bin. It checks each stderr line against `^(capdesk: [A-Z_]+: |  [a-z]+: )`, the `capdesk:` line count, lines that start with forged text, and any raw CR, C0, C1, U+2028-U+202E, U+2066-U+2069, U+200B-U+200F or U+FEFF. Output is in branch-out.txt and main-out.txt.

- **G3 (P3).** Entries named `capdesk: OK: forged`, `hint: x` and `  hint: x`:
  - branch: exit 2, 1 `capdesk:` line, and every line has a fixed start. The tails are `  entry: capdesk: OK: forged`, `  entry: hint: x` and `  entry:   hint: x`;
  - `--json`: `data.entries` holds the exact raw name and stderr is empty;
  - main: 3 of 3 fail (2 `capdesk:` lines, or a bare `hint: x` line).
- **S1 (P4).** `init --book <regular file>/x<tail>` gives ENOTDIR. I tried 8 tails: LF+forged, CR+forged, CRLF+`  hint: x`, U+2028, NEL, RLO, TAB, and LF+`  entry: forged`. Each ran in text mode and with `--json`, so 16 runs:
  - branch: 16 of 16 hold. Text mode has exactly 1 `capdesk:` line, line 1 is `capdesk: INTERNAL_ERROR: ...\x0a...`, and every later line starts `  stack: `. The old forged line now prints as `  stack: capdesk: OK: forged'`. `--json` has 0 `capdesk:` lines, stdout is one JSON document, and its message holds the raw path;
  - main: 16 of 16 fail. On main, text mode gives 2 `capdesk:` lines for LF, and 10 lines have no fixed start.
- **S1 (P5).** EACCES on an unreadable directory whose name holds LF (uid 1000): the branch holds, and main gives 2 `capdesk:` lines.
- **Any thrown message (P9).** A probe handler throws `new Error("boom\ncapdesk: OK: forged\rcapdesk: OK: cr‮")`. The branch writes 1 `capdesk:` line, then `  stack: Error: boom`, then `  stack: capdesk: OK: forged\x0dcapdesk: OK: cr\u{202e}`, then the frames. Main forges a line.
- **Lone surrogate (extra probe lone.mjs).** A message, a data key and a getter, each holding U+D800 and LF:
  - every line still has a fixed start, and run() never throws;
  - the lone surrogate passes the value escape raw, and Node writes it as U+FFFD. This is not a line break, and the behaviour predates this change. No action.
- One FAIL in branch-out.txt, "P8 text mode same probe", is my probe's mistake, not the product's. Text mode never serialises `data`, so exit 0 with "ok" is correct, and main gives the same result.
- Test files run on the branch: stderr-lines, stderr-lines-qe, escape, escape-qe, init-escape, init-escape-qe5, init and contract-qe-r2. 8 files, 135 of 135 pass. The full gate was run by QE and the Orchestrator (1812 of 1812); I did not repeat it.

**Ruling:** G3 and S1 are closed. The ADR-0007 gf-arch31 (b) and gf-arch33 rules hold by construction:
- refusalText writes a fixed `  entry: ` label;
- stackLines() writes a fixed `  stack: ` label with one line per LF part, empty parts kept, and writes them last;
- the `--json` fallback writes a fixed `  error: ` label;
- escapeDocument remains as a backstop.

The C3 registry test iterates DEFAULT_COMMANDS, so a future refusalText without a row fails the test.

## 2. The stackLines fast path, `/^[\x20-\x7e]*$/`: SAFE. No risk.
- It is byte-identical to escapeValue. I checked every code unit from 0 to 0xFFFF exhaustively: exactly 95 pass the regex and all 95 come back from escapeValue unchanged. No astral code point passes. The regex rejects "a\n", "a\r" and "a\t", and accepts "". It has no g, m or u flag, so it keeps no lastIndex state, and `$` matches only at the end of the input.
- It fails safe. If the fast path ever passed a wrong part, escapeDocument would still escape every unsafe character except LF and tab. A part never holds LF, because it was split on LF, and tab is outside the range.
- It is a small, sound speed-up. QE's mutants M1 to M3 show the QE suite pins it.

## 3. C2, absolute paths in stack frames and fs messages: LOW. This is the gf-arch33 residual, which the owner approved as ADR-0007 text on 2026-11-29. Risk owner: the owner.
- Measured: the INTERNAL_ERROR message and the first `  stack: ` line hold the absolute `--book` path. Frames hold `file://` paths to the install and caller locations, which name the home directory and so the user name.
- CAP-065 neither widens nor narrows this. The same text was on stderr before, as a raw stack. stdout `--json` carries only the message, as before. Nothing goes to the book.
- A nuance for NFR-08: when capdesk runs under a coding-agent CLI, which is how the product is designed to run, the agent's context, stderr included, goes to the user's model provider. A home-directory path is far less sensitive than the book contents that already go there and are disclosed. So LOW stands.
- Re-rate trigger (new, for the risk record): any change that does one of these:
  - persists stderr text, a stack or an INTERNAL_ERROR message into the book, a run record, a report or a log file;
  - sends such text off the machine through the notifier or the price provider.
  At that point C2 is MEDIUM, and that change must strip or fix the text first.

## 4. The `--json` fallback `  error: ` line: CLOSED. No risk.
- Getter probe P8: stderr is exactly one line, `  error: result could not be serialised: boom\x0acapdesk: OK: forged\x0dcapdesk: OK: cr\u{202e}`. stdout `errors[0].message` is exactly "result could not be serialised: " + m. Exit 1. Main forges a line here.
- A CanonicalJsonError whose key holds LF and U+D800 also gives one `  error: ` line, with the key value-escaped.
- INFO, no action: the message is not cut (ADR-0007 "It is not cut"), so its size is bounded only by the handler's own data or throw. This predates CAP-065 and is a bug path.

## 5. Frame look-alike after `  stack: `: INFO. An owner-approved gf-arch33 residual.
A message holding LF can make `  stack:     at f (x:1:2)`, which looks like a frame. It can never make a problem, hint or refusal-data line. Risk owner: the owner. Condition for T3: any future kit workflow or role that reads text-mode stderr must treat everything after a label as data. Better still, it should use `--json`.

## 6. Can T1 to T4 be marked met?
Not yet. CAP-065's deadline reads "merged to `main` before the first of ...", and its hard prerequisite reads "Done". A Security PASS and Ready for UAT do not meet either.
- **CAP-017 (T2, and T4 for its imports):** met for CAP-017's pull once CAP-065 is merged into local `main` and CAP-017's branch is cut from that `main`. This follows the CAP-007 precedent, "met for development from local main". CAP-017 still waits on CAP-064 and CAP-067. Its refused-import refusalText must use a `  <label>: ` start and add a C3 row; the test enforces both. Pointer for BA/PM: CAP-017.md line 156 still carries the "if the owner approves (b)" wording.
- **M0 release (T1):** met only when CAP-065 is Done, meaning the merge is on origin/main after the owner's push.
- **T3 and T4 generally:** once CAP-065 is merged, the S1 MEDIUM re-rate at T4 lapses. A non-contained fs or git throw can no longer forge a stderr line. CAP-008's Security section 4 items a to d stay in its plan for their other reasons: fixed GIT_FAILED text and no argv or git stderr in messages.
- When CAP-065 is merged and Done, the G3 and S1 risk records close. C2 and the frame look-alike stay as residuals, with the trigger in section 3.

## 7. New items
- **Merge condition with CAP-012 (MEDIUM if missed; not a CAP-065 fix).** CAP-012 at c0aa96d, In Review, rewrites the same fallback line as `result could not be serialised: ${escapeValue(thrown)}\n`, with no label. That line breaks gf-arch33. Whichever branch lands second must resolve the conflict to `  error: result could not be serialised: ${escapeValue(thrown)}\n`. CAP-065's C9 and QE tests go red otherwise, so the gate catches it. The Tech Lead's order is CAP-065 first. CAP-012 adds no refusalText.
- **QE gap 1 (LOW, docs, not security).** The docs/commands.md line 33 code span renders with one leading space. It does not block from Security. The Orchestrator's one-line docs fix route is fine, and a docs-only change needs no Security re-review.
- **Flaky-gate observation (INFO, reliability).** The pre-existing 5 s fast-check test in contract-qe-r2 has about 1 s of headroom under coverage load. It is not caused by CAP-065, and the fast path removes the slowdown CAP-065 would have added.

## Checklist (ASVS L1, filtered) and NFRs
- V1.2.1 and V1.2.5 (L1, output encoding for the context, applied by analogy to the CLI stderr channel): PASS, with no G3 or S1 residual left. Evidence: sections 1 and 4.
- V16.5.1 (stack traces to the consumer) is L2, outside the L1 filter. Its subject is covered by C2 (section 3).
- NFR-01: PASS. Two runs gave the same bytes (QE); the stack is on stderr, which no book or JSON byte holds.
- NFR-10: PASS. Exit codes are unchanged from main (QE spawn compare, and my P3, P4 and P5).
- NFR-08: no new exposure (section 3).
- compliance_regime is empty, and the change adds no new handling of personal or financial data. So there is no hand-off to the Compliance Officer.

## Risks for the Orchestrator
| Item | Severity | Disposition | Owner |
|---|---|---|---|
| C2, absolute paths on stderr | LOW | already owner-approved in ADR-0007 gf-arch33; re-rate trigger added (section 3) | the owner |
| Frame look-alike after `  stack: ` | INFO | already owner-approved in ADR-0007 gf-arch33; T3 condition (section 5) | the owner |
| `error:` message not cut | INFO | no action | the owner (delegation) |
| Lone surrogate shown as U+FFFD | INFO | no action, predates CAP-065 | the owner (delegation) |
| CAP-012 merge must keep `  error: ` | MEDIUM if missed | merge condition, enforced by tests | Orchestrator, at the merge |

None is high, so none blocks. The LOW and INFO items fall under the owner's delegation. Next: the Orchestrator moves CAP-065 In Security/NFR -> Ready for UAT. I did not edit the board, tickets, queue or code. I did not run `claim.js done`, because the caller said not to touch the queue.

Evidence (scratch, not committed), under /tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/d3de2b48-b0a0-4f93-b04f-4cc6e5065c8e/scratchpad/sec65probe/: probe.mjs, branch-out.txt, main-out.txt, fast.mjs, lone.mjs.
