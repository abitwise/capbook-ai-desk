---
id: 20261130T091639Z-security-nfr-decision-57abab26
kind: decision
by: security-nfr
at: 2026-11-30T09:16:39.221Z
verified_by: 
confidence: high
refs:
  - CAP-075
  - K1
  - NFR-14
  - NFR-15
supersedes: 
seal: sha256:a271a0be6ef6338091e7f1667c895fce8403a726941ef07fef161ec8e4840775
---

# CAP-075 Security/NFR re-review (cap-075-sec2) after K1: PASS_WITH_RISKS, R1 closed

**Result: PASS_WITH_RISKS.** K1 closes R1 (HIGH) on every reader path, including `capdesk positions diff` end to end. No list or map key can reach `toJS`. The code needs no fix. The remaining risks are the owner-accepted R2 (MEDIUM, fix in CAP-093) and LOW or INFO items. None of them blocks under `block_on: high`. CAP-075 can move In Security/NFR -> Ready for UAT once the integration round (cap-075-dev5) is green under the condition below. This note supersedes the BLOCKED result of note 43a36607. Its other rulings stand.

Reviewed: `src` at 21c26cc (on fbe71ac). Read-only diff `fbe71ac..21c26cc`. The only `src` file changed is `src/core/model/yaml.ts`: the `isCollection` import, the whole-`parseBook` RangeError-only wrapper, the alias pass, and the K1 `Pair` visit with BREAK directly before `toJS`. Probes ran on a detached scratch worktree at the branch tip 1340926, which is 21c26cc merged with local main 3a993f2. `git diff 3a993f2 1340926 -- src` is `yaml.ts` only, and `yaml.ts` is byte-identical to 21c26cc. So the probes cover K1 on the readers that will merge, CAP-009's `doctor` and `ledger adopt` included. yaml 2.9.1, Node 26.12.1, Linux, load average 8 to 16. Factory config: ASVS L1, `block_on: high`. Inputs: TL 2d3288b3, engineer e4d0ac3f, QE c0fd16f2, and the ADR-0001 rows "YAML pass order", "YAML map keys (K1, K2)" and "YAML duplicate keys (R2)" (gf-arch57, gf-arch59).

## R1: CLOSED on every reader path (was HIGH)
- **One funnel.** `src` imports `yaml` in one file only, `src/core/model/yaml.ts`. Checked at 21c26cc and at 3a993f2. `parseBook` has 3 callers at both commits: `readConfig`/`loadConfig` (config.ts), `readHeads` (versions.ts:121) and `parseVersion` (version.ts:189). CAP-009 adds no YAML reader. K1 sits inside `parseBook`, so every reader and every command that reaches a reader is covered, including later ones.
- **No collection key reaches `toJS`, structurally.** yaml `visit` walks every collection item and both sides of every `Pair`. That includes pairs inside keys and pairs that are items of a flow sequence (`[[a]: 1]`). The K1 visitor refuses any `Pair` whose key is a `YAMLMap` or `YAMLSeq`. Before K1 runs, alias keys are refused (step 7) and so is every explicit tag (step 5), which rules out `!!set`, `!!omap`, `!!binary`, `!!timestamp` and custom tags. Under the core schema with no tags, a scalar key resolves to a string, number, boolean or null. So in yaml `addPairToJSMap` → `stringifyKey`, a key always takes the `String(jsKey)` or `''` branch. The object branch, which is the R1 cost and the stderr warning, cannot be reached.
- **Fuzz, K1 build** (40000 generated texts weighted to key shapes: flow and block, `?` keys, flow-sequence pairs, keys nested in keys, anchors, quoted, empty, `.nan`, block-scalar keys; 4 seeds; each child `timeout 60` with a 4 GiB cap):
  - 18647 accepted. For each one, re-composed with raw yaml and visited: **0 keys that are not a primitive scalar**.
  - 20899 refused by K1, 454 by an earlier pass.
  - 0 `emitWarning` calls, 0 throws, and every reason is in the fixed set.
  - This agrees with QE's 60k differential fuzz (0 differences).
- **End to end, the built bin at 1340926** (each run a child process with `--max-old-space-size=1024` and a 10 s kill). 80 cases: 4 shapes × 4 paths × not ledgered / ledgered with `recordHandEdit`. The shapes: owner flow d=515, block n=800, implicit d=600, and 3000 flat list keys. The paths: `config.yaml`, `state.yaml`, the head version (self-named), and a ref version in `positions diff <a> <b>`. Commands: `positions diff`, `doctor`, and `ledger adopt`, which is new from CAP-009.
  - Worst wall time 219 ms. 0 killed. Exit 2 on every case. stderr 0 bytes on every case. 0 cases with key text (`ZZMARK`) in stdout or stderr. The book snapshot (file hashes, HEAD, commit count) is unchanged in all 80.
  - Codes are as specified: `CONFIG_INVALID` "the config file is not valid YAML: a map key is a list or map" with `line` 6 and no `field`. `FILE_MODIFIED` "the heads file is not valid YAML" with no line. `FILE_MODIFIED` "the stored version is not a valid position version" naming the file.
  - On the merged head, a hand-placed file that is not ledgered also adds `OUT_OF_BAND_PENDING` warnings (CAP-009) to `positions diff`. The parse still runs and still refuses with K1. `doctor` reports `FILE_MODIFIED`/`FILE_UNTRACKED`/`UNCOMMITTED` alongside it. `ledger adopt` of state or a version stops at `APPROVAL_REQUIRED` (gated). `ledger adopt` of an R1 `config.yaml` is refused by K1 in `bookGate`.
- **Before K1 (origin/main fbe71ac and local main 3a993f2).** Neither has `isCollection` in `yaml.ts`, and both ship `positions diff` (`opensBook`, non-mutating, `loadConfig` in `bookGate`). QE showed red first: all 12 P1–P4 children killed at 10 s with the pre-K1 `yaml.ts`. **R1 stays live (HIGH) on main until CAP-075 merges.** That is not a CAP-075 defect. It is a reason to merge CAP-075 promptly. Merge is the human's call.

## R2: stays MEDIUM, not R1-class (owner-accepted; fix CAP-093)
This is yaml's quadratic `uniqueKeys` check in compose. It runs before K1 at the parser-error step, and collection keys never compare equal, so the whole n² loop runs. Measured on the K1 build, one cold child per case, `timeout 60`, 4 GiB cap:

| shape | bytes | time | max RSS |
|---|---|---|---|
| `{[],[],…}` (densest, 3 B/key) | 64 KiB | 1.5 s | 112 MB |
| same | 128 KiB | 2.9 s | 150 MB |
| same | 256 KiB | 15.0 s | 203 MB |
| `{{},{},…}` | 64 KiB | 1.5 s | 111 MB |
| `? []\n` block | 64 KiB / 256 KiB | 0.3 s / 3.7 s | 111 / 196 MB |
| QE G3 `? [a]\n: 1\n` | 1 MiB | 34 s (loaded host; QE 19 s) | 427 MB |
| flat scalar keys `kNN: 1` | 64 KiB / 1 MiB | 0.26 s / >60 s (killed) | 86 / 238 MB |

- **Why MEDIUM and not R1-class.**
  - The cost is CPU only. Memory stays linear, at most about 430 MB at 1 MiB against the 1536 MiB NFR-15 limit. There is no native-zone growth and no heap abort. The process stays interruptible, the book is unchanged, and nothing leaks.
  - Scalar keys cost the same per key. Collection keys are only denser per byte (3 B/key versus about 8 B), so they are not a new class. R1 was a 4 KB file that exhausted memory super-linearly. R2 needs size, and its cost grows as the square of the key count.
  - On the 64 KiB files every command reads (config, state), the worst case is **1.5 s**, the densest shape. That is a refinement of note 43a36607 (it gave under 0.3 s for scalar keys), not a change of class.
  - The large cases need hand-placed stored versions (up to 16 MiB, already in the R2 statement as "hours") or input files (not shipped yet; the ADR R2 deadline is before CAP-010, CAP-011 and CAP-020).
- **For CAP-093:** its linear-pass timing test should include `{[],[],…}` at 64 KiB and 1 MiB, besides QE G3's `? [a]\n: 1\n`. This is the worst shape per byte. The ADR rule already makes the pass cheap here: "a key that is not a scalar equals no key".

## RangeError guard: PASS, LOW stays accepted
- The wrapper catches only `RangeError` and returns the fixed `the file is not valid YAML` with no line. Any other error propagates, as before. K1's visit is inside the wrapper.
- Deep values with no keys: flow sequences and maps 100 to 30000 deep, and block sequences up to 1500 deep, at the default stack and at `--stack-size=300`. Results: `ok` or `the file is not valid YAML`. 0 throws, 0 warnings, at most 112 ms.

## Leakage: PASS
- Every `parseBook` reason is one of 8 fixed strings. Only the line number varies.
- K1 takes its line from the key node's `range[0]` and puts no key text in the reason. The stderr warning (gap 2) cannot be reached: the e2e runs gave 0 bytes on stderr, and the fuzz gave 0 `emitWarning` calls.
- Callers' messages are unchanged and have no `field`.
- The LOW residual from 43a36607 (a non-RangeError library throw goes to `INTERNAL_ERROR` and stderr) is unchanged. None was seen in 40000 fuzz texts.

## Accepted files: no change
- The only `src` file changed against fbe71ac is `src/core/model/yaml.ts`. `codes.ts`, `BOOK_PARSE_OPTIONS`, `REASONS` and passes 1 to 3 are unchanged. `docs` is unchanged.
- The only existing main test changed is `test/core/model/yaml.test.ts:84-88`, a declared tightening to the exact alias reason at line 2. The owner signed off the edits (a)–(h) (owner-decisions 284624a9 item 1), and QE verified them.
- K1 refuses no file the core writes. `stringifyBook` callers at 1340926 pass plain objects and arrays only (config.ts:44, init.ts:53–57, versions.ts:87, version.ts:142), so every key is a string. K1 also refuses no file a reader accepts, because every reader schema has fixed string keys (43a36607, unchanged).

## Condition for Ready for UAT (not a code fix)
At 1340926 the hand-placed fixtures fail: 15 tests in 4 files (positions-diff-map-key-qe P1–P4, map-key-refusal B2, map-key-version V2, yaml-tojs-overflow-qe). In each, a CAP-009 out-of-band warning or refusal appears before or beside the expected result. That is cap-075-dev5's adaptation.
- The adapted tests must still reach `parseBook`, for example by ledgering the hand edit with `recordHandEdit`. Do not accept an earlier out-of-band refusal as the expected result. Otherwise B2, V2 and the QE scan would stop exercising K1 on the writer path.
- This verdict carries to the integrated head if, after the dev5 round, `git diff 21c26cc <head> -- src/core/model/yaml.ts` is comments only and `git diff 3a993f2 <head> -- src` is `yaml.ts` only. If either fails, re-review.

## Risks (none blocks; owners named)
- **R2, MEDIUM, owner-accepted.** Risk owner: the owner (owner-decisions 020fae18). Fix: CAP-093, which must merge before CAP-010, CAP-011 and CAP-020. Add the `{[],[],…}` shape to its timing test.
- **R1 on main, HIGH, live until this merges.** Owner: the human who merges. Mitigation: merge CAP-075. No other change.
- **LOW, carried and accepted (43a36607):** the RangeError-only guard; a non-RangeError library throw reaching stderr. Owner: Orchestrator (delegation).
- **LOW, new, pre-existing, not CAP-075:** the stack-overflow boundary is not deterministic within one process. The same 1500-deep block-sequence text (about 2.2 MB, so reachable only through a stored version) gave `ok` in some runs. In others it gave `the file is not valid YAML` at line 1393 or line 1363, depending on JIT and stack state. It fails closed, there is no leak, and the deepest core-written nesting is 5. Owner: Tech Lead, to route it (a depth cap or P4 calibration in CAP-094, or accept).
- **INFO:** stale comments. `yaml.ts:86-88` says "a deep map used as a key", and the sentence order in the doc comment is off (QE G4). The QE scan and F4 comments are stale too. dev5 makes the comment-only fixes.

## NFRs reviewed
- NFR-14 (untrusted input): **PASS** for R1. R2 is still open as MEDIUM, owner-accepted.
- NFR-15 (1536 MiB): **PASS**. The R1 class is closed, and the R1 shapes on the K1 bin finish in at most 219 ms (TL measured 77 to 95 MB RSS per cold child). The NFR-15 known gap for files of about 3 MiB or more stays P3 and goes to CAP-094.
- NFR-10 (one refusal, book unchanged): **PASS**. In all 80 e2e cases the snapshot is unchanged and the reader code is correct.

## Required fixes
None in code. Only the integration-round condition above.

Safety: R1 shapes ran only against K1 code (1340926 build), in children with a 1 GiB cap and a 10 s kill. Every other probe ran under `timeout 60` with a 4 GiB cap. No pre-K1 code was run. No `Node.toString()` was called. The scratch worktree is removed, and nothing was committed or pushed.
