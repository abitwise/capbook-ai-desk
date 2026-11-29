---
id: 20261129T105221Z-architect-design-decision-bb3bbb72
kind: decision
by: architect-design
at: 2026-11-29T10:52:21.734Z
verified_by: 
confidence: high
refs:
  - ADR-0002
  - CAP-007
  - CAP-055
supersedes: 
seal: sha256:ffb29b728bcc28448d244724809b9a51de3f2ea14ba4e31b842cc125b94251c3
---

Architect ruling gf-arch28, 2026-11-29: how CAP-007's path fold set in src/core/book/paths.ts relates to the CAP-055 one-copy rule (ADR-0002 rule 4). This answers step 1 of Orchestrator route 20261129T104800Z-orchestrator-decision-780585bb. Recorded as one line in ADR-0002 rule 4, under "One module", marked (gf-arch28).

Inputs read: the CAP-015 failed attempt 20261129T104645Z-software-engineer-failed-attempt-05ea8f44; Security R2 20261128T231407Z-security-nfr-decision-7df29340 and re-check 20261129T104544Z-security-nfr-decision-8ec321b2; ADR-0002 rule 4; ADR-0004 rule e; paths.ts at 2aa9217; escape.ts and escape-source.test.ts at main afbe11c.

## Verified (Linux, Node v26.12.1)
I trial-merged main afbe11c into a detached scratch worktree at 2aa9217 with `merge --no-commit`, ran `npm ci`, and removed the worktree afterwards. Nothing was committed.
- Textual conflicts: docs/commands.md, src/core/codes.ts, src/core/model/yaml.ts and test/core/codes.test.ts, as reported. I resolved them as unions in scratch only, so that vitest's build-dist global setup could run. In codes.test.ts the two "holds exactly N codes" tests also need one merged count, 33 + 6 + 3 = 42.
- `npx vitest run test/core/model/escape-source.test.ts`: 1 failed, 10 passed. The failure is "no other file under src holds the set's distinctive range bounds": holders were [src/core/book/paths.ts, src/core/model/escape.ts]. The only bound paths.ts matches is `0x206f`, in `(cp >= 0x206a && cp <= 0x206f)`.
- `tsc --noEmit -p tsconfig.json`: exactly the 4 reported errors. In test/cli/escape.test.ts and escape-qe.test.ts, Io lacks host and pid, and CommandSpec lacks opensBook and mutates.

## Ruling: a separate set, with its one home in paths.ts. The CAP-055 guard learns about it
- The concepts differ. The output escape set (ADR-0002 rule 4) is a display-safety policy: characters that hide or reorder text, or act as terminal controls, and are written as escapes in output. The path fold set (ADR-0004 rule e, Security R2) is git compatibility: exactly the code points git's is_hfs_dotgit ignores (U+200C to U+200F, U+202A to U+202E, U+206A to U+206F, U+FEFF). It is a subset of the escape set today, but it has a different owner and a different reason to change. Growing the escape set must not grow the fold, and shrinking the escape set must not shrink the fold, because that would weaken R2.
- paths.ts does NOT import from escape.ts. escape.ts exports NO second named set.
- ignorable() in paths.ts stays the fold set's single home. Its code does not change, byte for byte. The fold changes only through an ADR-0004 rule e amendment that Security/NFR rules on.

## Files that change in CAP-007's main catch-up (by the senior engineer, step 2 of the route)
1. test/core/model/escape-source.test.ts: a PLANNED, DECLARED test change (CAP-055's guard), cited as ADR-0002 rule 4 (gf-arch28) in the merge commit. Only the one `it` "no other file under src holds the set's distinctive range bounds" changes:
   - the accepted holders become exactly ["src/core/book/paths.ts", "src/core/model/escape.ts"] (sort before the compare);
   - add one assertion: every match of the same bounds regex (global flag) in src/core/book/paths.ts equals "0x206f".
   - The regex itself does not change. No other test in the file changes.
   - I prototyped this in scratch. It passes on the merged tree. A mutation that widens paths.ts to `0x2066 .. 0x206f` (a step toward copying the escape set) makes it fail again.
2. test/cli/escape.test.ts and test/cli/escape-qe.test.ts: a plain merge fix-up, no ruling needed. The fixtures get `host: "test-host", pid: 1` on Io and `opensBook: false, mutates: false` on the fake CommandSpec. That is the same shape CAP-007 already gave test/cli/main.test.ts. With both flags false, bookGate does nothing, so these tests behave exactly as on main. No assertion is touched, and both files still hold no raw member of the set (they are on the guard's criterion 19 list). Prototyped: tsc 0.
3. The four textual-conflict files are resolved as unions. That is the engineer's normal merge work, not a ruling. The codes.test.ts count assertion becomes the union: 42 codes, SEED + CAP007 + INPUT_FILE.
- Unchanged: src/core/book/paths.ts, src/core/model/escape.ts, and the R2 tests in test/core/book/paths.test.ts and writer.test.ts.

## R2 does not weaken
The fold code is untouched, and the R2 tests stay unedited and green. In the scratch merge, with the prototype edits, these files gave 185 of 185 passing: escape-source, test/cli/escape and escape-qe, test/core/book/paths, writer and writer-qe2, test/cli/book-qe3 and test/build/invisible-chars. Every folded segment git refuses stays refused.

## For the QE and Security delta checks (step 3)
- Diff check: the merge diff leaves paths.ts's ignorable() byte-identical to 2aa9217. In escape-source.test.ts only the one `it` above changes.
- Not run: the full suite, lint, build and macOS on the merged tree. That is the engineer's full gate. Status: UNKNOWN - verify.

No ticket, board, queue or code was edited. Nothing was committed. ADR edit: memory-bank/50-decisions/ADR-0002-determinism-enforcement.md, rule 4 "One module" sub-bullet (gf-arch28).
