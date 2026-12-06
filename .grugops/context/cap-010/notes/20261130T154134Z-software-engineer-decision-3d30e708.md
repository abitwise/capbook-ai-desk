---
id: 20261130T154134Z-software-engineer-decision-3d30e708
kind: decision
by: software-engineer
at: 2026-11-30T15:41:34.394Z
verified_by: 
confidence: high
refs:
  - CAP-010
  - CAP-094
  - CAP-093
supersedes: 
seal: sha256:16742245415d001640f48899dee7e04df4c73fbe970c9fbcc44d059ffb979daf
---

Software Engineer (senior), subtask cap-010-rework, CAP-010 rework round per Tech Lead plan 20261130T104055Z-tech-lead-decision-9f44fe04. Branch grugops/ticket-to-pr-CAP-010, head 00d3ab2 (from dddab88). Not pushed; main not touched; board and ticket not edited.

## Result
BLOCKED on one decision; everything else in T0-T8 is done. The full gate passes except for 1 test: CAP-010's own row test/core/policy/commands.test.ts:49-56, "setPolicy: a broken file named with the built id16 (A2) > apply". After the merge, CAP-009's writer step 2a refuses the hand-placed untracked policy/0001-<id16>.yaml with FILE_UNTRACKED before plan() reaches the A2 same-id16 check. The dry-run row still covers A2, because a read has no step 2a. Fixing the row means changing an existing assertion, or its arrange, outside A1-A4 and outside the plan's listed files. The dispatch says to stop and report such a change, so I did not make it. Options for the Tech Lead or owner:
- (a) the apply row expects step 2a's refusal: errors equal doctor's FILE_UNTRACKED finding and warnings equal [OUT_OF_BAND_PENDING];
- (b) keep the assertion and record the broken file in the ledger in the arrange.
I recommend (a). The A2 branch on the apply is reachable only if step 2a misses a file, and the dry run keeps its coverage.

## Base
dispatch said 8333e22 contains local main 3b1fe93. That is false: merge-base is 702e4d8. So I did both merges as the plan says: 6de6c7d merges CAP-094 8333e22 (CAP-093 702e4d8 is an ancestor, verified), and 5553af3 merges local main 3b1fe93 (CAP-096, CAP-093, CAP-098, CAP-100), which was clean.

## Conflicts (exactly the 8 predicted)
- yaml.ts: base side whole (parseBookNoAliases gone).
- codes.ts: base entries plus CAP-010's 6, second VERSION_TOO_LARGE dropped.
- cli/main.ts: CAP-009 bookGate kept; `mutates` evaluated once from flags for the profile check and the scan; flags passed.
- cli/commands.ts: both import sets and spec groups; mutates widened; cwd kept; registry init, doctor, positions diff, ledger adopt, policy validate/show/set.
- docs/commands.md: --approval gated list; the policy section as its own ### after positions diff; codes table merged row by row. A later fix, 00d3ab2, removed 4 exit-code rows that the row merge had copied in; contract-qe caught it.
- book.test.ts, codes.test.ts, ledger-replay.ts: base side in the merge; A1-A4 in their own commits.
Mechanical: check.ts, schema.ts, schema.test.ts and version-size.test.ts import parseBook. The plan did not list version-size.test.ts; it is CAP-010's own test file. yaml-alias.test.ts deleted.

## Commits
6de6c7d, 5553af3 (merges); 31e4f6e A1+A2; 4ba3484 A3; e1bc74d A4/T7; b72d49b T2 red; a957ba3 T2; ea4bf2c T5a-c red; f8f01fc T5a-c; 2fb31ff T5d; a41daa9 T6 red; 1f10dd9 T6 + docs; ceaf021 T3; a00cbbf T1; 00d3ab2 docs fix.

## Red then green
- T0 targeted run: 13 failed: codes 2 (A3), ledger-replay-kind 8 (A4), book 2 (A1/A2), commands.test.ts A2 apply 1. Lint: exactly commands.ts:180 (restrict-template-expressions, no-base-to-string). Typecheck 0.
- A4: ledger-replay-kind 8 failed on the base helper, then 16/16; ledger-replay, -qe, -arch37, -adopt, approval-qe, ledger-adopt, cap009-qe and policy.test.ts pass unedited.
- T2: CAP-082 seam. (a) was already green, because readVersion refuses. (b), armed on nextNumber's listing only, was red on both forms (ok true, a [object Object] name), then green. On the apply the seam passes step 2a's listings first (the cap082 armAfterScan pattern), because step 2a lists policy/ before plan(). The plan's (a) expectation for the apply assumed no step 2a.
- T5a: 4 rows red, then green; the budget = count and over-both rows are controls. T5b and T5c: red on the message only, then green. parseDocument is wrapped to refuse texts over 1 MiB; spy.large is 0.
- T5d is a guard, not red. Head 6291450 bytes (185032 sleeves), master 6225883 bytes (109226 rows; the count at the bound passes and one more row is over); show exit 0, 4.7 s, maxRSS 1010 MiB; validate exit 0, 6.8 s, 794 MiB (a probe measured 1240 MiB); set exit 0, 0.4 s, 230 MiB. The child SIGKILL timer is 120 s: validate takes 7 s idle, so 10 s would flake in the gate.
- T6: 8 vectors, criterion 8 and a forged-pair row red, then green. stderr-lines.test.ts was not edited: its C3 loop checks labels only.
- T3: the [scan] assertions are derived from doctor(root). The mutant Boolean(spec.mutates) fails exactly the new dry-run row; restored.
- T1: 6 G4 confirmation rows green.

## Gate (head 00d3ab2, clean reset, Node 26, Linux)
npm ci 0; lint 0; typecheck 0; build 0; vitest --coverage: 237 files, 5485 passed, 1 failed (the row above), 0 skipped, 0 todo, lines 98.76%; JSON run: pending 0 + todo 0 = N 0, same single failure; check-licences ok; skip-integrity --skip-count 0: No findings. No timeout, so nothing re-run.
`git diff --diff-filter=M` on test against both 8333e22 and 3b1fe93: only book.test.ts, codes.test.ts, ledger-replay.ts and stderr-lines.test.ts (CAP-010's 2 additive rows). No delete or rename of a base test.

## Untrusted YAML readers added (C3 merge-order evidence)
All go through parseBook (P4 first); no parseDocument or yaml import outside yaml.ts.
- src/core/policy/check.ts:178, the policy input file of at most 1 MiB, via readInputFile. This is the untrusted 1 MiB reader under CAP-094 Security C3(b), so CAP-103 Part A must be on local main first.
- src/core/policy/schema.ts:378 readStoredPolicy (a stored policy version, also the self-read of the built bytes).
- src/core/instruments/master.ts:92 readInstruments (book instruments.yaml).

## Review items
parseWorkBudget defaults to the imported PARSE_WORK_MAX, and maxVersionBytes to the imported VERSION_FILE_MAX_BYTES. Both VERSION_TOO_LARGE refusals share one local builder in policy/commands.ts.

Not checked: Node 24.11 and macOS. Risk for a human: the open A2-apply decision above; the merge-order gate on CAP-103 Part A.
