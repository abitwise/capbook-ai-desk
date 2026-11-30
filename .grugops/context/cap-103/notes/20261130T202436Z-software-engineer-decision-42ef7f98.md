---
id: 20261130T202436Z-software-engineer-decision-42ef7f98
kind: decision
by: software-engineer
at: 2026-11-30T20:24:36.031Z
verified_by: 
confidence: high
refs:
  - CAP-103
  - ADR-0001
  - ADR-0006
  - NFR-15
supersedes: 
seal: sha256:ddfbd728e58eb4458c8cc256a8ec34b935313afeb29b917b803b602fc6a7e96c
---

Software Engineer cap-103-dev3 (senior): CAP-103 gf-arch73 dev round on branch grugops/ticket-to-pr-CAP-103. Never pushed; main untouched.

## Commits (on 20b7fc6; QE's 94ad211/20b7fc6 and B-3 ce32f65 already precede them, none moved)
1. afd0bb6 fix(model): G2-QE fail closed. In `firstErrorParse` (src/core/model/yaml.ts), after the held/first checks, a composed doc whose `doc.errors` or `doc.warnings` is non-empty is refused with the first entry, error before warning, code mapped by step 3's REASONS, line from `pos[0]` via the same LineCounter. New light test test/core/model/yaml-fail-closed.test.ts: QE's 16 texts pinned to today's result; under the simulation (`Object.defineProperty(Composer.prototype, "onError", …)` keeping only the constructor's callback, deleted after each test) plus a premise test that a later assignment is ignored. Red before the fix: 8 of 16 accepted (`a: 1\n b: 2\n`, `k: 'x\n`, `k: "x\n`, `%YAML 1.2\na: 1\n`, `k: [a\n`, `a: b: c\n`, `k: |0\n x\n`, `\ta: 1\n`). Green after: 16/16 today's reason and line.
2. 1e66568 test(build): G3-QE guard line in test/build/heavy-files-qe.test.ts: every file under test/ that is not `*.test.ts` (helpers and fixtures, 38 files) must carry no heap cap in any spelling. Red probe: a temporary helper with `"--max_old_space_size=" + String(1536)` failed it; removed.
3. a6f4597 test(model): calibration additions passing WITHOUT g, in parse-work-calibration-p4b.test.ts (heavy, 1536 MiB child, 120 s kill): nest-2..7-items, `[[a],…]`, `? [a]` (K1 at line 1), `- [:]`, `- [a]` CRLF. nest-6/7 passed 5 of 5 runs at ~1622 MiB maxRSS (thin margin; see risk).
4. ec8124b fix(model): part g, OWNER SIGN-OFF PENDING (part g). `PARSE_WEIGHTS.close` [6, 10] -> [6, 60]; parse-work-p4b.test.ts CLOSE [6, 60] and its `[[a]]`/`{[a]}` sums 366 -> 416; the three merged lines needing the owner's name: parse-work.test.ts:16 `CLOSE = [6, 60]`, :121 title "(flow 60)", :323 literal 366 -> 416; calibration nest-8/16/32-items and nest-8-flow-list (G1-QE regression; all four SIGABRT heap OOM without g, complete with g). No other existing assertion changed.

Head before part g: a6f4597 (drop ec8124b if the owner declines g). Final head: ec8124b.

## Calibration maxRSS (MiB) at the budget, one child at a time
- Without g (a6f4597 tree): nest-2 1539, nest-3 1595, nest-4 1585, nest-5 1580, nest-6 1609-1622, nest-7 1621-1625, `[[a],…]` 1549, `? [a]` 1437, `- [:]` 1514, CRLF 1416; nest-8 / 16 / 32 / flow-list-8: SIGABRT heap OOM.
- With g, full file 51/51: nest-2 1412, -3 1418, -4 1411, -5 1406, -6 1427, -7 1421, -8 1416, -16 1419, -32 1418, flow-list-8 1397, `[[a],…]` 1307, `? [a]` 1450 (highest), `- [:]` 1382, CRLF 1442, `- [a]` 1426, writer cash 1309 (258835 rows); slowest wall 6.8 s.

## Gates (Node 26.12.1, Linux)
- a6f4597: npm ci, lint, typecheck, build 0; vitest --coverage 231 files, 4464/4464, 0 skipped, 0 todo, lines 99.01%; check-licences ok; skip-integrity No findings.
- ec8124b: same, 4468/4468, 0 skipped, 0 todo.
- Trial merge of ec8124b into a detached scratch copy of local main 898d3c3 (removed after): conflict only in vitest.config.ts, resolved as scratchpad dev103b/trial-resolved-vitest.config.ts plus the QE heavy file test/core/model/parse-work-p4b-qe.test.ts (dev103c-trial-vitest.config.ts). Gate in the CAP-099 skip-guard form: npm ci, lint, typecheck, build 0; vitest 249 files, 6550/6550, JSON pending 0, todo 0, guard exit 0, lines 99.02%; check-licences ok; skip-integrity No findings.

## Risk
- Without g, nest-6/7 calibration pass at ~1622 MiB RSS on a 1536 MiB heap cap (GC-heavy); a slower or different CI leg could abort them. If the owner declines g and these flake, they are the first suspects (Architect).
Not checked: Node 24.11 and macOS (UNKNOWN - verify, CI matrix); the trial-merge gate ran `npm test` only as the skip-guard-form vitest run, not a second `npm test` alone.
