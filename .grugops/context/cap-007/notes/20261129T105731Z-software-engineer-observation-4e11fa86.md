---
id: 20261129T105731Z-software-engineer-observation-4e11fa86
kind: observation
by: software-engineer
at: 2026-11-29T10:57:31.183Z
verified_by: 
confidence: high
refs:
  - CAP-007
  - ADR-0002
  - test/core/model/escape-source.test.ts
  - test/cli/escape.test.ts
  - test/cli/escape-qe.test.ts
  - src/core/codes.ts
  - src/core/model/yaml.ts
  - docs/commands.md
  - test/core/codes.test.ts
supersedes: 
seal: sha256:19fc1ed014746798126d9c8c6610447f4a5a46aa83d9a8602fdb0930b5cc0721
---

cap-007-r4, CAP-007 main catch-up per gf-arch28 (Architect note 20261129T105221Z-architect-design-decision-bb3bbb72), 2026-11-29. Linux, Node 26, worktree of grugops/ticket-to-pr-CAP-007. I did not push, and I did not touch main.

## Merge head
acfd594511ce9bd08e6a9ce9d99932748381b5ed (tree 2a63aa4c), parents 2aa9217 (CAP-007, unchanged ids) and afbe11c (local main). Made with `git merge main`, not a rebase. The commit message cites "ADR-0002 rule 4 (gf-arch28)".

## Resolutions (4 content conflicts, all clean unions)
- src/core/codes.ts: CAP-007's 6 guarded-writer entries, then CAP-057's 3 INPUT_FILE_* entries.
- docs/commands.md: one Codes table with all 42 rows in code-unit order, using CAP-007's wider Source column (prettier-clean), then main's "### Input files" section unchanged.
- src/core/model/yaml.ts: the union of the imports, CAP-007's yaml names plus main's `replaceEscapeSet`. The two sides edit different functions: main changes stringifyBook and CAP-007 adds parseBook. Git auto-merged the bodies.
- test/core/codes.test.ts: both CAP007 and INPUT_FILE lists kept, and one count test, "33 seeded, 6 CAP-007, 3 input-file", with keys length 42. Main's input-file hints test is kept as it was. Prettier-formatted.
- Auto-merged by git with no conflict, so the content differs from 2aa9217: src/cli/main.ts and test/core/model/yaml.test.ts.

## Declared test change (ADR-0002 rule 4, gf-arch28)
test/core/model/escape-source.test.ts. Only the `it` "no other file under src holds the set's distinctive range bounds" changes. The holders are sorted, then must equal ["src/core/book/paths.ts", "src/core/model/escape.ts"]. A new assertion checks that every match of the same bounds regex in paths.ts (new RegExp(bounds.source, "gi")) equals exactly ["0x206f"], with no case folding. The regex is unchanged, and so is every other test in the file.

## Merge fix-up (no assertion changed)
test/cli/escape.test.ts and test/cli/escape-qe.test.ts: Io gains `host: "test-host", pid: 1`, and the probe CommandSpec gains `opensBook: false, mutates: false`, the same shape as test/cli/main.test.ts.

## Byte-identical proof
- `git diff 2aa9217 HEAD -- src/core/book/paths.ts test/core/book/paths.test.ts test/core/book/writer.test.ts` printed nothing.
- src/core/model/escape.ts does not exist at 2aa9217 (`git cat-file -e` reports it absent there); CAP-055 adds it on main. So `git diff 2aa9217 HEAD -- escape.ts` necessarily shows the whole file as added. I checked it against its source instead: `git diff afbe11c HEAD -- src/core/model/escape.ts` printed nothing.

## Gate on the merged tree (run before the commit; the tree is identical to the committed HEAD)
- `npm ci`: 0 vulnerabilities.
- `npm run lint`: exit 0. It did not run out of heap here, because this worktree holds no nested .claude/.
- `npm run typecheck`: exit 0.
- `npm test`: 65 files and 1379 tests passed, 0 failed. Coverage: statements 97.59%, branches 93.78%, functions 99.47%. The threshold passed.
- vitest JSON: total 1379, passed 1379, failed 0, numPendingTests 0, numTodoTests 0, so skip count N = 0.
- `npm run build`: exit 0.
- `node scripts/check-licences.mjs`: ok.
- `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0`: No findings.
- `git merge-tree --write-tree main HEAD`: exit 0, and it printed only HEAD's own tree id (2a63aa4c), so it is clean.
- No dependency change: package.json and package-lock.json equal main's.

## Delta scope for QE and Security
- After the merge, main is an ancestor of HEAD, so `git diff --name-status main...HEAD` and `git diff --name-status main HEAD` are identical (39 entries each). That comparison therefore shows nothing new.
- To get a useful scope, I compared against CAP-007's reviewed set, `git diff --name-status 7b2a5d2 2aa9217` (36 files). The files that differ from main and were not in CAP-007's reviewed set are test/core/model/escape-source.test.ts, test/cli/escape.test.ts and test/cli/escape-qe.test.ts.
- CAP-007 files whose merged content differs from 2aa9217: docs/commands.md, src/cli/main.ts, src/core/codes.ts, src/core/model/yaml.ts, test/core/codes.test.ts and test/core/model/yaml.test.ts.

Not checked: macOS and Node 24 on the merged tree (UNKNOWN - verify; CI covers them). test/cli/escape-qe.test.ts has prettier drift that was already on main (lines 105 and 118, which I did not touch). I left it alone because it is outside this scope.
