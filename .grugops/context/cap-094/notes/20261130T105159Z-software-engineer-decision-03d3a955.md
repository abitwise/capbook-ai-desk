---
id: 20261130T105159Z-software-engineer-decision-03d3a955
kind: decision
by: software-engineer
at: 2026-11-30T10:51:59.708Z
verified_by: 
confidence: high
refs:
  - CAP-094
  - NFR-15
supersedes: 
seal: sha256:61f4c95dbfa10159dc078a15659f4f3eb3ee26423b082322bb3dc7f89dfa06ad
---

Software Engineer (senior), subtask cap-094-dev: CAP-094 P4 built on branch grugops/ticket-to-pr-CAP-094, stacked on grugops/ticket-to-pr-CAP-093 at 702e4d8 (CAP-093 R2+K2 on local main 3c2a883, which has CAP-075 K1). CAP-093's passes were not edited. Followed the Tech Lead plan (note 20261130T083024Z-tech-lead-decision-cce71516) and ADR-0001 rows "YAML pass order" and "YAML parse work (P4)", including the gf-arch58 `\x18` weight, block ws 15.

## T0 base check
- CAP-075 is in the base: `function parseBookPasses` is at src/core/model/yaml.ts. CAP-093 is in the base too.
- CAP-010 is NOT in the base (there is no src/core/policy). So T8 and criterion 8, the policy half, are out of scope here and stay with CAP-010's rework round.
- No store-path dry run exists in src. The only `dry` hits are a comment in diff.ts and a CLI hint. So criterion 4's dry-run clause stays with CAP-017 c28 and CAP-020 c20.

## Commits (on grugops/ticket-to-pr-CAP-094, not pushed)
- a4ffad5 test(model): the P4 counter, reader and writer cases (red)
- c21b7fc feat(model): the P4 parse-work count as step 1 of parseBook, plus the declared positions-diff-heap re-base
- 0d00d04 feat(positions): parseVersion maps the P4 refusal to its stored-version message
- aae9794 feat(positions): storeScopedVersion refuses a built version over the parse-work budget
- 391c0c5 docs(commands): the second VERSION_TOO_LARGE message
- 797222b test(model): the criterion 2 calibration guard (not a red test)

## Red evidence (a4ffad5 run on the base, before any src change)
31 tests failed, 1 passed (the control), 4 skipped (the criterion 4 cases, after their beforeAll failed).
- Criteria 1 and 5 (test/core/model/parse-work.test.ts) fail on the missing exports: `PARSE_WORK_MAX` is undefined, and `parseWork is not a function`.
- Criterion 4 (test/core/positions/parse-work-write.test.ts): the builder child fails with `parseWork is not a function`.
- Criterion 3 (test/core/positions/parse-work-read.test.ts): the base hands the 16777169-byte version to parseDocument. The test's parseDocument wrapper throws "parseDocument reached on a text of 16777169 characters". This differs from the plan: the wrapper refuses any text over 1 MiB, so the worker never parses the 16 MiB version, even on a base without the count (the AGENTS.md safety rule). The failure is therefore that throw, not a toEqual mismatch.
- A second difference from the plan: the plan's (d) "parseDocument count 0 after (a) to (c)" cannot hold. The store path parses the small state.yaml and config.yaml through parseBook. So (d) is split:
  - after (a) and (b), the call count is 0;
  - after (c), no call was on a text over 1 MiB and none was on a text holding ZZMARK.
- The positions-diff-heap red: I ran the pre-re-base file, as it is at a4ffad5, against the c21b7fc src. H1 exits 2 (`expected 2 to be +0`): its 284342-row fixture is refused by P4. With the re-base the file goes green in the same commit.

## Green
- Criterion 1: 30/30, including the pinned Lexer tokens for every row, the stop rule and the default budget (`"[".repeat(1310720)` is 144179135, `"[".repeat(1310721)` is 144179245).
- Criterion 5: `"[".repeat(1048576)` = 115343295 and `"[".repeat(65536)` = 7208895. The fast-check property (seed 9494, 2000 runs, at most 512 characters) holds: count <= 110 x UTF-8 bytes.
- Criterion 3: the fixture is 282852 cash rows, 16777169 bytes, with one account ZZMARK. Results:
  - (a) gives exactly the FILE_MODIFIED with the stored-version P4 message, keys code/file/hint/message;
  - (b) parseBook gives `{ok:false, reason}` with no line key;
  - (c) gives the same one error, and the book is byte-identical (snapshot, HEAD, porcelain empty, no lock);
  - ZZMARK is absent from every result.
- Criterion 4: the head is 14 accounts x 17576 = 246064 rows, 14518657 bytes. The solved k is 12771, which gives:
  - k rows: 258835 rows in total, 15336125 bytes, count 144178841, stored, read and parsed ok;
  - k + 1 rows: 15336189 bytes, count 144179212, exactly 1 VERSION_TOO_LARGE with the parse-work message and the existing hint, keys code/hint/message, no data. Book unchanged: snapshot, ledger count, HEAD, porcelain empty, no lock;
  - over both limits (pad to 16777217 bytes): the byte message.
- Criterion 6: ZZMARK is on one account per criterion, and is absent from every result.
- Criterion 7 review item: `git grep -n 144179200 src` gives 1 hit (yaml.ts:69). store.ts imports `parseWork` and `PARSE_WORK_MAX` from yaml.ts. There is one frozen weight table, not exported. `codes.test.ts` is unedited.

## Calibration (criterion 2, re-run on this base with the CAP-075 and CAP-093 passes present; Node 26.12.1, linux, yaml 2.9.1, child --max-old-space-size=1536)
- `[[:],...]`: n 600746, 2402986 bytes, maxRSS 1513 MiB, parse wall 5.8 s
- `[[""],...]`: n 600746, 3003732 bytes, maxRSS 1548 MiB, wall 4.7 s
- `- ? ""`: n 750933, 5256531 bytes, maxRSS 1446 MiB, wall 6.4 s
- `- - -`: n 600746, 3604476 bytes, maxRSS 1499 MiB, wall 6.2 s
All four exit 0 with ok: true, and no heap abort. The n values equal the Tech Lead's. maxRSS is within the Tech Lead's 1404 to 1548 MiB range.

## gf-arch57's 258846-row figure does not hold on this base: measured 258835
- The largest cash-only version within the budget is 258835 rows in two shapes: criterion 4's (246064 head rows plus 12771 ZZMARK rows) and the positions-diff-heap builder's (258835 rows each for V1 and V2, matching the Tech Lead's 258835 / 15272191 bytes).
- The gf-arch57 figure is 258846 rows / 15272147 bytes. I report the measured figure and did not change the ADR. The count is per token, so the row count does not depend on the account id length. Only the bytes differ: 15336125 with the longer ZZMARK rows.

## Heap and time (recorded, never asserted)
- Criterion 4 (iii) store child: maxRSS 1553 MiB, wall 24.0 s under 1536.
- Criterion 4 (i) and (ii) children: 8.9 s and 9.8 s per case.
- positions-diff-heap after the re-base: H1 maxRSS 1509 MiB, 36.9 s; H2 1545 MiB, 32.6 s (the stdout figures are 23814481 and 25884910 bytes). Exit 0, H1 and H2 assertions unchanged.

## Gate
Run at head d618dd6. Node 26.12.1, linux.
- `npm ci`: 0.
- `npm run lint`: 0.
- `npm run typecheck`: 0.
- `npm run build`: 0.
- `npx vitest run --coverage --coverage.reportOnFailure=true`: exit 0, 217 files, 4305 passed, 0 skipped, 0 todo. Lines 98.93% (threshold 80%), duration 99.9 s.
- `node scripts/check-licences.mjs`: ok.
- `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0`: 0, no findings.

The first full run, at 797222b, failed 2 of my own new tests. Both are fixed in d618dd6, and no assertion changed:
- test/build/invisible-chars.test.ts flagged raw U+FEFF characters in parse-work.test.ts. They are now written as the `\ufeff` escape, the same strings.
- The parse-work.test.ts default-budget case hit the 5 s default timeout under machine load. The cases that lex texts of 1 to 2.6 MB now declare 60 s.

The second full run was green. No load-timeout re-run was needed beyond that.

Not run: `npx prettier --check src test`. It is not a gate, and it flags 3 files from before this branch (escape-qe, cap064-qe, cap082-qe), none of them mine.

Branch head: d618dd6 (the commits above, plus d618dd6, the test fix).

## Existing-assertion changes
- The only one is test/cli/positions-diff-heap.test.ts (CAP-062 T7), signed off by the owner (note 8f5c6600). It was made in c21b7fc, the commit that turns it red:
  - the builder takes the most cash rows with parseWork at most PARSE_WORK_MAX, computed with dist's exported counter, and the source pad is dropped;
  - `size > VERSION_FILE_MAX_BYTES - v.row` and `size >= 16_000_000` are replaced by `v.work <= PARSE_WORK_MAX` and `v.workNext > PARSE_WORK_MAX`;
  - `size <= VERSION_FILE_MAX_BYTES` is kept;
  - the describe title becomes "... at the writer's largest accepted size ..." (the `it` title never held "16 MiB");
  - H1 and H2 are unchanged.
- No other existing assertion changed, and none needed to: no STOP.

## Safety
- Every probe ran under timeout with --max-old-space-size=4096.
- On the base, no large or dense YAML was parsed in-process: the criterion 3 wrapper refuses it, and the criterion 4 builder fails before any store.
- Every test child has a heap cap and a SIGKILL timer.
- No Node.toString() was called on a YAML node.
