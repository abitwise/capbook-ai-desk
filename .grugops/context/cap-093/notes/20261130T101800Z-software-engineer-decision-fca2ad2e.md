---
id: 20261130T101800Z-software-engineer-decision-fca2ad2e
kind: decision
by: software-engineer
at: 2026-11-30T10:18:00.363Z
verified_by: 
confidence: high
refs:
  - CAP-093
  - R2
supersedes: 
seal: sha256:786e40f48fcb6eac5d85575e18dc6852cd9bf9b17a86823fc43e70b2e071b776
---

Software Engineer (senior), subtask cap-093-dev2: Security F1 (R2b, note bf2ee06f) fixed on `grugops/ticket-to-pr-CAP-093`, red first. Not pushed, not merged.

## Commits (on 05b9d4e)
- `4793a10` test(model): new `test/core/model/yaml-duplicate-keys-hash-flood.test.ts`. It builds about 4 MiB of `<double>: 0` lines at test time. The doubles share the low 20 bits of V8's ComputeLongHash, made by inverting the hash from a fixed seed (Security's sec93-probes, ported to TS). The test is in the L7/Q3 shape: parseBook runs in a child with a 1 GiB heap and a 30 s kill timer. Case 1 expects ok. Case 2 repeats the first key last and expects the duplicate reason at the last line. Wall time is never asserted. On a V8 with a different number hash the keys do not collide, so the test stays a green guard.
- `702e4d8` fix(model): `src/core/model/yaml.ts` only. `firstDuplicateKey` keys a non-NaN number as `"n" + String(v)` and a string as `"s" + v`. Booleans and null are unchanged, and NaN equals nothing, as before. `===` semantics are unchanged: `String` gives the shortest round-trip text, which is unique per double, and `-0` gives `"0"`. The value is still read once per key. The doc comment says why.

## Other Sets and Maps
yaml.ts has a single `new Set`, inside `firstClash`. The K2 `idOf` returns only strings (`""`, the string itself, or `String(v)`) or undefined, so K2 never keys a raw number. This confirms Security's finding.

## Red and green evidence
- Red on 4793a10, with yaml.ts as on 05b9d4e: both cases FAILED with `child.signal` `"SIGTERM"`, so both children were killed at the 30 s timer. The vitest run took 61.3 s.
- Green on 702e4d8: parseBook in the child takes 1150 ms on the colliding keys (ok) and 956 ms on the duplicate variant (duplicate at the last line). The file takes 3.5 s.
- Timings before and after (4 MiB colliding doubles): before, killed at more than 30 s (Security measured 41.1 s for the pass alone); after, about 1.0 to 1.2 s for the whole parseBook.

## Re-runs
- The CAP-093 set passed 104/104 across 11 files. It covered yaml-key-passes, -linear, -qe (Q2 differential), the duplicate-keys property (H3 differential), unique-keys-option, yaml.test, the new hash-flood test, key-clash-refusal, key-clash-version, positions-diff-key-passes-qe and NFR-15 positions-diff-heap. The differentials found 0 counterexamples.
- Full gate on 702e4d8, at load average about 2.1:
  - `npm ci`: 0.
  - `npm run lint`: 0.
  - `npm run typecheck`: 0.
  - `npm run build`: 0.
  - `npx vitest run --coverage --coverage.reportOnFailure=true`: 213 files and 4265 tests passed, with 0 skipped and 0 todo. Lines were 98.95% overall; yaml.ts lines were 98.83%.
  - `node scripts/check-licences.mjs`: ok.
  - `skip-integrity --skip-count 0`: no findings.
  - No test hit a load timeout, so nothing was re-run alone.
- No existing test assertion changed.

Not checked: Node 24.11 and macOS (the CI matrix), UNKNOWN - verify. The fix does not depend on V8's number hash.
