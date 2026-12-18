---
id: 20261218T130750Z-software-engineer-senior-decision-f9917208
kind: decision
by: software-engineer-senior
at: 2026-12-18T13:07:50.504Z
verified_by: 
confidence: high
refs:
  - CAP-166
supersedes: 
seal: sha256:509db88d6d0596038430167008548c4f39870730b57ac9192185f314b206d2b1
---

Review: pass
Commit: 8adb701f70f4ba23ea5fb6c3e9d180f914a80293

This is the agent code review of CAP-166 (cap166-review), done by a context that did not write the code. Diff 0bf5db89..8adb701f on `grugops/ticket-to-pr-CAP-166`, worktree /tmp/capdesk-cap166, 10 files. Read against the ticket, Tech Lead plan 9360847d, engineer notes cd5bc2a9 and f0a89c0d, and ADR-0032 decisions 6 and 7.

## Changes asked for
None. The four findings below are LOW or NIT, and none of them blocks the merge. E-166-2 (the `cap026-engine-qe.test.ts` subject test that is now refused) is QE's to rule on, so it is not a finding here.

## What I checked
- **Decision 6, where it runs.** In `src/core/context/pack.ts`, `sectionText` runs the check after every part has rendered, so a part's own refusal keeps its errors (a test pins this), and before the text is returned. `buildPack` (both loops) and `show` (`src/core/packs/show.ts:64`) therefore get it with no other change. In `show`, a faulty section gives the guard before the hash16 compare, as the docs say.
- **Heading.** `^[A-Za-z][A-Za-z0-9 ,()'-]{0,79}$`, with no m flag. In JS, `$` without m matches only at the end of the input, so an LF fails. The 80-character heading is accepted and the 81-character one refused (both tested).
- **Characters.** `RAW` is one class built once at load: U+0000-0008, U+000B-001F, then every `ESCAPE_SET` range imported from `../model/escape.js`, each bound written as `\u{..}`, with the u flag and no g flag. It holds no literal escape-set bound, and `escape-source.test.ts` passes.
- **Fences.** Open is `^(`{3,})[a-z]+$`. Close is `^ {0,3}`{n,}[ \t]*$`, with n the length of the opening run. A fence still open at the end of the body fails. A longer, indented close is tested.
- **Lines.** The scan uses `indexOf`, not `split`. Every regex has no g flag, so there is no `lastIndex` state.
- **Deviation (the line class differs from the draft because of eslint no-control-regex): accepted.** The class `[^\t\n\v\f\r !-/:-@[-`{-~]` no longer lists C0 or DEL. `RAW` runs on the whole body before any line is scanned. It refuses every C0 control except tab and LF, and it refuses DEL because `ESCAPE_SET` starts with [0x7f, 0x9f]. Tab and LF are in the line class. So the set of accepted bodies is the same as the draft's. The result does not even depend on DEL staying in the escape set: if CAP-165 removed DEL, a line starting with DEL would still meet the decision 6 text, because DEL is not ASCII white space or punctuation.
- **Probes of the line rule** (the same regex, run in node):
  - Refused: `-x`, `- 1. x`, `- 1) x`, `1)`, `1.`, `- -5.00`, `+ x`, `* x`, `_x`, `~~~md`, `   ```md`, a tab-led line, `|x`.
  - Accepted: `1234567890. x` (10 digits is not a list marker), `2026-11-27 x`, `1.x`, `- 1.5 x`, `- Change: -5.00`, `| x`, `É`, and an NBSP-led or U+3000-led line. Decision 6 says "ASCII white space", so accepting the last two is correct.
- **Decision 7, workflow.** `src/cli/commands.ts`, `contextCommand.checkFlags`. It reads argv only: `RUN_ID.exec(run)?.[1]`. A malformed id skips the check and goes on to `RUN_NOT_FOUND`, and no path is built. The `--subject` check keeps its meaning. The message and field are exact. A test in a folder with no book gives the same single error, which shows the check runs before the book opens.
- **Decision 7, as-of.** In `storePack` (`src/core/run/commands.ts`) the check comes directly after `readOpenRun` and before `build()`. `asOf` is the effective as-of. The error is exactly one `AS_OF_MISMATCH` with field `as-of`, the exact message and the hint `pass --as-of <manifest as_of>`. `data` is `{run, as_of}` through `refusal`, the same path `RUN_NOT_OPEN` uses. A finished run gives `RUN_NOT_OPEN` alone (tested).
- **Error shape.** The guard is `brokenRules()`, which is returned, never thrown. It carries code and message only. The tests assert `errors` equal to that one object, `data` `{}` (the envelope's empty object, as in the CAP-026 guard tests), empty stdout, and no `stack:`.
- **Registry.** `AS_OF_MISMATCH: usage` is appended at the end of `CODES`, after `RUN_OPEN`, so the codes.ts:98 that CAP-160 cites is unmoved. Its comment holds no `import(`. In docs, the row comes after `AS_OF_INVALID`. E-166-1 is exactly as planned: the `CAP166` constant, its spread, the title, and 82 -> 83. Nothing else in the file changed.
- **Docs.**
  - `docs/commands.md`: the workflow check sits beside `--subject`. The as-of refusal comes after `RUN_NOT_OPEN`, with field, data, message and hint. The section check sits beside the INTERNAL_ERROR sentence. The guard is also stated under `show`. No raw escape-set character appears.
  - `docs/privacy.md`: both criterion 8 texts are verbatim and in the places criterion 8 gives.
- **Tests run.** I ran these on one core (`taskset -c 0`, `--maxWorkers=1`, none of them heavy): `cap166-section-check`, `cap166-pack-guards`, `cap166-privacy`, `escape-source`, `codes`. 5 files, 94 tests, all passed. Prettier passes on all 8 changed TS files.
- **Test quality.** One case per criterion 1 fault, at engine level (required, and non-required while omitted) and through the CLI with and without `--run`. Each case checks a byte-identical snapshot and that no packs dir exists.
  - The criterion 2 record is computed from the would-be bytes, so without the guard `show` would print the section. The test therefore tells the two apart.
  - The criterion 3 accepted bodies compare the text and id with hand-built bytes.
  - The criterion 5 test checks the manifest and ledger bytes, plus the snapshot.
  - The engineer's mutation record (46 of 63 fail with the check off, and the 4 as-of and workflow tests fail with those checks off) fits what I read.
- **The 12 rules.**
  - No extra feature or option.
  - `cp` repeats the two-line helper in `escape.ts`. The plan forbids exporting from `escape.ts`, so this is right.
  - `open[1] ?? ""` only satisfies the type checker.
  - The `checkFlags` rewrite is the least change that lets the two checks collect.
  - The `storePack` doc comment edit only adds the new check.
  - No adjacent code changed.

## Findings
1. **LOW, tests.** `test/core/context/cap166-section-check.test.ts:61-74`. The ordered-list part of the line rule is pinned by one case only, `1. first`. These mutations would each survive the suite: `[.)]` to `\.` (no `1)` case), `(?:\s|$)` to `\s` (no bare `1.` at the end of a line), and `\d{1,9}` to `\d+` (no 10-digit case that should be accepted). There is also no case with a tab-led line, or with a C0 or DEL at the start of a line (the case the deviation relies on `RAW` for). Suggest a few more pure cases: `1) x`, `1.`, `123456789. x` refused; `1234567890. x` accepted; a tab-led line, `- \tx`, and a line led by U+0001 or U+007F refused. This is cheap and engine-only, and it is not required by a criterion.
2. **LOW, docs.** `docs/commands.md:418`. "a heading of a letter and then at most 79 letters, digits, spaces and `,()'-`". The rule is ASCII only (`[A-Za-z0-9]`), so a reader may think `É` is allowed. Suggest "an ASCII letter and then at most 79 ASCII letters, digits, ...".
3. **NIT, docs.** `docs/commands.md:436`. Under `show`, the guard sentence is in the `REF_*` paragraph and not in the numbered order, where it acts between step 4 (the resolver's read faults) and step 5 (`REF_NOT_FOUND`), with exit 1 and not the list's exit 2. The behaviour is right, and only the place in the order is left implicit.
4. **NIT, tests.** `test/core/context/cap166-section-check.test.ts:137`. Criterion 3 says the 7 golden bodies are taken "through `bodyOf`". The test takes them from the golden files minus the begin and end lines. These are equal, because `render-golden.test.ts` pins render output (begin + body + end, with the body hash in the begin line) to those files, and plan 9360847d allows this route. I note it only so that QE reads criterion 3 the same way.

## Not covered
- The full suite, the T1 gate and coverage were not run (they are the Orchestrator's, under the suite lock). Lint, typecheck and build are the engineer's record.
- E-166-2 and the failing `cap026-engine-qe.test.ts` case are QE's, and were not run here.
- The criterion 9 ADR pointers (Architect, f10ac544) are not on the ticket branch. They were not reviewed here and are QE's to check.
- Security review is separate (cap166-sec).
