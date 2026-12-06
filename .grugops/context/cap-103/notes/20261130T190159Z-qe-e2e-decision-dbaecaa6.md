---
id: 20261130T190159Z-qe-e2e-decision-dbaecaa6
kind: decision
by: qe-e2e
at: 2026-11-30T19:01:59.284Z
verified_by: 
confidence: high
refs:
  - CAP-103
  - CAP-094
  - ADR-0001
  - ADR-0006
  - NFR-15
supersedes: 
seal: sha256:5bdccb06d1c5905e8be366bb947ccd1b463e5ee68f6008e35ecabac29d337374
---

QE/E2E cap-103-qe: CAP-103 (P4b, Parts A and B, gf-arch72 harness) at branch grugops/ticket-to-pr-CAP-103. Reviewed ce32f65 (B-3 alone; e975b14 before it; base CAP-094 8333e22). QE head 20b7fc6 = ce32f65 + 2 QE test commits (94ad211, 20b7fc6). They touch no file B-3 touches, so they can be reordered before B-3. Node 26.12.1, Linux, uid 1000. Every probe ran under `timeout`; every large parse ran in a child at --max-old-space-size=1536 with a 120 s SIGKILL, one at a time.

## Verdict: FAIL (BLOCKED_NEEDS_FIX, route: Architect, then Security/NFR)
- All 12 listed criteria and B1 to B5 hold, and the gate is green (below).
- G1-QE refutes the ticket's Value line ("no command aborts on heap") and NFR-15's planned "Closed by P4 and P4b". A shape at the budget, not on the criterion 7 list, still aborts on heap.
- The ticket's own rule (criterion 7: a shape that aborts stops the ticket for the Architect) applies. No weight, budget or shape was touched.
- The PR is still a strict improvement over 8333e22: the shape aborts there too. Whether CAP-103 merges as a narrowing step, with the NFR-15 Known gap left open for this class, is the Architect's and Security/NFR's call.

## G1-QE (MEDIUM, same class as CAP-094 G1; the owner owns the rating): nested flow lists inside block items abort on heap at the budget
- Shape: `("- " + "[".repeat(d) + "a" + "]".repeat(d) + "\n").repeat(n)`, at the largest n with parseWork <= PARSE_WORK_MAX. n+1 is over the budget in every case.
- Results at the head (1536 MiB child; abort = SIGABRT "Ineffective mark-compacts near heap limit ... JavaScript heap out of memory"):

  | d | n | bytes | count | result |
  |---|---|---|---|---|
  | 6 | 170424 | 2726784 | 144178719 | ok, 1607 MiB, 11.2 s |
  | 7 | 149253 | 2686554 | 144178413 | ok, 1614 MiB, 19.7 s (GC thrash) |
  | 8 | 132761 | 2655220 | 144178461 | heap abort, 4 of 4 runs |
  | 10 | 108732 | 2609568 | 144178647 | heap abort |
  | 16 | 70468 | 2536848 | 144177543 | heap abort |
  | 32 | 36353 | 2472004 | 144176013 | heap abort |

- d=16 below the budget: 90% (63421 items) ok, 1615 MiB, 15.4 s; 80% (56374) ok, 1475 MiB.
- Where the memory goes: firstErrorParse alone (yaml's Composer, before steps 4 to 10) aborts at d=16. So the weight table under-charges nested flow opens inside a block item; no later pass is the cause.
- At the base (8333e22, the same d=8 text): heap abort in 2 of 3 runs; 1 run passed at 1618 MiB in 24 s. So the gap is pre-existing, not a regression, and the base admits larger n.
- Not reached by 1 MiB inputs (C3(b) unaffected): d=16 at 1 MiB, 846 MiB, 3.4 s; d=64 at 1064580 bytes, 905 MiB, 3.1 s.
- Who can reach it: a hand-placed file read under the 16 MiB bound (stored versions, instruments.yaml). Availability only; the book is unchanged.
- Shapes near the margin that complete at the budget (maxRSS / wall alone):
  - `- [[a]]` (393932 items): 1524 MiB. It needs a heap cap between 1281 and 1344; the calibrated worst, `- [a]`, passes at 1280.
  - `- [[[a]]]`: 1590 MiB.
  - `- [[[[a]]]]`: 1615 MiB.
  - `- [[[[[a]]]]]`: 1581 MiB.
  - `? [a]` items: 1430 MiB, 19.3 s.
  - `- [a]` with CRLF: 1417 MiB.
- Repro: one line above, or scratchpad qe103/repro-fn.mjs `<head|base> <d> [n] [heap]` (MODE=fe for the composer alone).
- Not committed as a test: it is red on the product, and the fix (a weight or a new bound) is the Architect's. Suggested for the fix's calibration list: d in {2..8, 16, 32} at the budget.

## G2-QE (LOW): the private onError override fails open if yaml stops reading it
- Simulated a yaml release whose Composer ignores later assignments to `onError` (a #private field or a bound closure). parseBook then accepts texts that it refuses today:
  - `a: 1\n b: 2\n`, `k: 'x\n`, `k: "x\n`, `%YAML 1.2\na: 1\n`, `k: [a\n`, `a: b: c\n`, `k: |0\n x\n`, `\ta: 1\n` all gave ok: true;
  - error tokens, aliases, tags and duplicates were still refused.
- Risk:
  - package.json has `yaml: ^2.9.1`;
  - the package is private, and the lockfile pins 2.9.1;
  - criteria 3 and 4 fail in CI on such an upgrade.
- Cheap fail-closed guard (for the Tech Lead or Architect): after compose, refuse when `doc.errors.length + doc.warnings.length > 0`. On yaml 2.9.1, with the override live, both are always 0 (the composer's direct pushes are for top-level error and early doc-end tokens, which rules 1 and 2 filter, plus an "Unsupported token" default branch that yaml's Parser never reaches).
- ADR-0001 R-103-1 covers "the field goes", not "the field stays but is no longer read".

## G3-QE (LOW, now covered by a test): heavy files could escape the gf-arch72 guard
- Node honours `--max_old_space_size=1536` and a concatenated `"--max-old-space-size=" + x` (both measured at a 1632 MiB heap limit). The guard regex in heavy-files.test.ts reads neither.
- New light test test/build/heavy-files-qe.test.ts reads every spelling. The list still holds (11 files with the QE file).
- Still outside every guard (the Architect decides whether the definition covers them):
  - a cap passed from a helper module outside test/**/*.test.ts;
  - an uncapped child (default heap limit 4192 MiB on this machine);
  - worker_threads resourceLimits.

## G4-QE (INFO, CPU G2): long walls alone, not asserted
- `? [a]` items at the budget: 19.3 s. d=7 nested items: 19.7 s.
- The 120 s safety timer is far off, but a CI leg under load: UNKNOWN - verify (R-103-2).

## (1) The first-error parse: no difference found
- My generators: markers and special characters; nested and mixed flow and block; depth up to 300; lines with BOM, lone CR, NEL, LS, PS, tabs, surrogates, block indicators |1 |2- >+ and multiple documents and directives; arbitrary UTF-16.
- 5 generators x 40000 texts (seed 103). firstErrorParse against parseDocument(fixed options), on code, line, toJS and range: 0 differences.
- parseBook at the head against parseBook at 8333e22 (the base yaml.ts built into a scratch dist), on the full result: 0 differences.
- Depths 1000 to 20000 of `{ [ ? -`, open and closed: the head and the base give the same result, "not valid YAML" at line 1.
- Hypothesis refuted: yaml's Composer flushes held errors into document 1 at a doc-end while a directive is pending. yaml 2.9.1 always emits a document token after directives, so rule (5) matches.

## (2) Weights: the CAP-010 QE tag shape and variants
- `"[" + "!a a,".repeat(n) + "]\n"`, refused with "explicit YAML tags are not allowed" at line 1:
  - base: 512 KiB 7.1 s / 429 MiB; 1 MiB (1048573 bytes) 26.3 s / 601 MiB;
  - head: 64 KiB 0.10 s / 94 MiB; 512 KiB 0.46 s / 247 MiB; 1 MiB 0.91 s / 374 MiB;
  - head at the budget (901119 items, 4505598 bytes): 3.6 s / 1220 MiB.
- 1 MiB sweep: 54 shapes (tags, anchors, aliases, nested flow and maps, long keys, ? complex keys, flow pairs, commas, block scalars with |1 |2 >1- |+, escapes, CRLF, BOM, directives, surrogates, merge keys, error at the end). All ended normally in at most 1.6 s; max 986 MiB, `[` x 1048575 unclosed.
- At-budget sweep: 46 shapes logged plus 7 depth probes, every one in its own child.
  - Every shape except the nested-flow-in-block class completed.
  - Max RSS of the others: 1430 MiB `? [a]`, 1434 MiB `- [[a], b]`, 1524 MiB `- [[a]]`.

## (3) Writer pins
- parse-work-write-p4b.test.ts pins exact literals: 258835 rows, 15272191 canonical bytes, count 144178931, and 258836 rows count 144179488. They pass in the gate run.
- parse-work-write.test.ts and positions-diff-heap.test.ts are unedited and pass.

## (4) The heavy project and the guard
- vitest list: light 219 + heavy 11 = 230 = 227 + 3 QE files. No heavy file is in light.
- Coverage is collected in the heavy project: a heavy-only run covers 27% of src/core/model/yaml.ts.
- The guard's escapes are under G3-QE.

## Test integrity (against 8333e22)
- Every changed hunk in a merged test falls inside a signed range, A-1 to A-3, B-1 and B-2 (old line numbers):
  - parse-work.test.ts: 2-6, 15, 20, 42-261 (table), 306, 312-313, 317, 330-335, 366-374;
  - parse-work-qe.test.ts: 2-7, 14-49, 68-96, 114-117;
  - parse-work-read.test.ts: header, mock, comments and the control title. Values unchanged.
  - yaml-unique-keys-option.test.ts: header, mock, call[1] -> call[0].
- parse-work-diff-qe.test.ts: comment lines only (declared).
- No merged test's timer, timeout, seed or run count changed. No case was removed. No assertion was loosened, apart from the unsigned B-3.
- B-3 sits alone in ce32f65: parse-work.test.ts:399-411 only. It still needs the owner's name.
- No other merged test file changed. The new files have no skip, only, todo, runIf, skipIf or retry.

## Tests added (QE head 20b7fc6)
- test/core/model/parse-work-p4b-qe.test.ts. HEAVY: added to HEAVY_TEST_FILES in vitest.config.ts. Criterion 6 evidence, 2 children:
  - the 1 MiB tag shape, refused with the tag reason at line 1 (374 MiB, 1.3 s);
  - `[` x 1048575 + `\n` at 1048576 bytes, refused as not valid YAML at line 1 (976 MiB, 1.9 s);
  - timeouts are 180 s each (1 x 120 s + 60 s).
- test/build/heavy-files-qe.test.ts. Light: G3-QE.
- test/core/model/yaml-first-error-differential-qe.test.ts. Light, never skipped:
  - 5 generators, seeds 10331 to 10335, runs 4000/3000/150/4000/4000, 120 s bound each;
  - local walls 0.3 / 0.4 / 15.2 s (at 300 runs, now 150) / 0.5 / 0.1 s.
- No assertion change needs the owner's sign-off. The vitest.config.ts list addition is the documented way to add a heavy file (gf-arch72).

## Gate at 20b7fc6 (uid 1000)
- npm ci: 0. npm run lint: 0. npm run typecheck: 0. npm run build: 0.
- `npx vitest run --coverage --coverage.reportOnFailure=true`: exit 0.
  - 230 files, 4450 tests, 4450 passed, 0 failed, 0 skipped, 0 todo.
  - Before QE: 227 files, 4441 tests. The 9 added tests are the QE's: 2 + 2 + 5.
  - Lines 99.01%, statements 98.46%; threshold 80, unchanged.
  - Took 692 s: another agent's full suite ran on the machine at the same time (1-minute load about 21). There were 0 kills.
- check-licences: ok. skip-integrity --skip-count 0: "No findings", exit 0.
- One full suite was run, not two.

## Safety
- All probes were sequential. Heavy children ran one at a time, each capped at 1536 MiB with a 120 s kill.
- The scratch dist of the base lives in the scratchpad.
- No background process is left: checked with ps.
