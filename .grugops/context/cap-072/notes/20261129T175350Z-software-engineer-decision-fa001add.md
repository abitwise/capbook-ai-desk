---
id: 20261129T175350Z-software-engineer-decision-fa001add
kind: decision
by: software-engineer
at: 2026-11-29T17:53:50.009Z
verified_by: 
confidence: high
refs:
  - CAP-072
supersedes: 
seal: sha256:3103ef70c1385fa1119cf7a73e7e8842b37f541d430743f992f5578472e9f4ae
---

Software Engineer (senior), subtask cap-072-dev3. Implements Orchestrator perf ruling 20261129T175026Z-orchestrator-decision-80b00245 on top of 6c91658 (engineer note 20261129T174930Z-software-engineer-decision-37ea6a51). Branch grugops/ticket-to-pr-CAP-072, head 855bce4, not pushed, not merged. Board, tickets and queue not edited.

## Change (commit 855bce4)
- src/core/book/ledger.ts: `appendEntry(root, entry, line: string = entryLine(entry))`. It writes `line` verbatim and does not check it. Existing two-argument callers are unchanged.
- src/core/book/writer.ts: writeChangeSet builds `const line = entryLine(entry)` once. readsBack now takes the line (`parseLedger(line).length === 1`, any throw counts as false). The fixed TypeError message and its place, before the step 4 loop, are unchanged. `appendEntry(root, entry, line)` writes those exact bytes. The doc comment is updated.
- New test test/core/book/writer-append-line.test.ts (4 tests): appendEntry writes a passed line verbatim; without a line it still writes entryLine(entry); after a successful writeChangeSet the last ledger line equals entryLine of the parsed last entry, and that entry equals the returned one; canonicalJson is called exactly once with the returned entry as its argument. canonicalJson is wrapped by a pass-through vi.mock in the test file, so src is not edited for the test.
- Red check: with writer.ts from 6c91658, the count test fails with "expected [ …(2) ] to have a length of 1 but got 2". The other 3 pass. With 855bce4, 4/4 pass.

## Test integrity
No existing test file changed. src changes only ledger.ts and writer.ts. No skip was added.

## Timings: test/cli/approval-qe.test.ts "exactly 1048576 bytes of valid UTF-8 is accepted and stored verbatim"
- Alone, run back to back at load about 5 to 6: 6c91658 took 1271 and 1272 ms; 855bce4 took 873, 887 and 888 ms. That is about 30% less, which matches one fewer canonicalJson pass.
- In a full run:
  - 6c91658: 3488 ms at load 7.0 to 12.8. This run excluded the new test file and had 2295/2295 pass. The earlier note had a 5000 ms timeout at load 6.8.
  - 855bce4: 2482 ms (run 1, load 4.6 to 8.8) and 3290 ms (run 2, load 10.2 to 14.8).
  - Full-run times follow the machine load, because another engineer's heavy suites are running. Every run here passed under the 5 s budget.

## Gate on 855bce4
- npm ci 0; npm run lint 0; npm run typecheck 0; npm run build 0.
- `npx vitest run --coverage` run twice: 109 files, 2299/2299 passed (2295 + 4 new), 0 failed, 0 pending, 0 todo. The coverage report printed and passed: statements 97.72%, branches 93.93%, functions 100%, lines 98.42%.
- node scripts/check-licences.mjs: ok.
- prettier --check on the 3 changed files: clean.
- skip-integrity --skip-count 0: No findings.

Not checked: Node 24 and macOS. The full-run before/after numbers come from different load levels, so the alone runs are the fair comparison.
