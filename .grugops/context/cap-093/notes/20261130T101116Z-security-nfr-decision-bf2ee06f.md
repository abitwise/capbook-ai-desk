---
id: 20261130T101116Z-security-nfr-decision-bf2ee06f
kind: decision
by: security-nfr
at: 2026-11-30T10:11:16.374Z
verified_by: 
confidence: high
refs:
  - CAP-093
  - R2
  - K2
  - NFR-14
  - NFR-15
supersedes: 
seal: sha256:bbfadf6aab27d926806c1226c1fac5653d793e516c43a3816320952a4e20c177
---

Security/NFR result for CAP-093 (subtask cap-093-sec): R2 (parseBook's own linear duplicate-key pass) and K2. Reviewed read-only `git diff ca872fe..05b9d4e`. The only src change is `src/core/model/yaml.ts`. Probes ran in a detached scratch worktree at 05b9d4e, built with `tsc`, using yaml 2.9.1 and Node 26.12.1 on Linux with load 3 to 8. Every probe ran under `timeout` (60 to 300 s) with `--max-old-space-size=4096`. No old or quadratic reference code ran on large inputs, and `toString` was never called. The worktree is removed. Inputs: the ticket; ADR-0001 rows "YAML pass order", "YAML duplicate keys (R2)" and "YAML map keys (K1, K2)" (gf-arch57, gf-arch59); CAP-075 Security notes 43a36607 (R2) and 57abab26; TL 2405c523; engineer 78d33ae1; QE a5c5a09f. Config: ASVS L1, `block_on: high`.

## Result: BLOCKED, one required fix (F1)
R2 is closed for every shape that is not crafted. It is NOT closed for keys crafted to collide in V8's number hash: the duplicate pass is still quadratic on them. The cost is about 3 to 5 s at 1 MiB and more than 75 s at 16 MiB, and the run was killed there. Severity MEDIUM, the same class as R2 at a smaller scale. It blocks for this reason, not because of its severity: the owner accepted R2 only "until this ticket merges" (020fae18 item 3). After the merge this residual would have no accepted owner. The ticket's own goal also says "no input of any size makes the duplicate check quadratic". The fix is about 5 lines in the same function, and I measured a prototype of it (below). There are two ways forward:
- (a) recommended: F1 lands in CAP-093, red first, and I re-check it quickly;
- (b) the owner explicitly accepts R2b as MEDIUM with a deadline before CAP-010, CAP-011 and CAP-020. Then the result becomes PASS_WITH_RISKS.
Everything else passes: K2, leakage, NFR-10, NFR-15, and the linear cost on the uncrafted shapes.

## F1 (required, MEDIUM): numeric keys flood the duplicate pass's Set
- **Cause.** `firstDuplicateKey` puts the raw scalar value into a JS `Set`. V8 hashes numbers in a Set or Map with an UNSEEDED function: `ComputeUnseededHash` for int32 values and `ComputeLongHash` for doubles. Strings use the per-process random seed. Both number hash functions can be inverted. So an attacker can compute any number of finite doubles, or up to about 33k Smi integers, whose hashes share their low bits. All of them land in one bucket chain, and each `has`/`add` walks the whole chain.
- **Measured: Set only.** 20000 colliding doubles take 561 ms, against 1.7 ms for random doubles; 5000 take 35 ms (x16 for x4 keys). 32745 colliding Smi keys (each under 2^30, about 400 KB as YAML) take 1.5 s, against 1 ms.
- **Measured: the shipped pass** (`firstDuplicateKey` on a composed block map of colliding doubles, `-5.249775970215685e+298: 0` lines):

  | size | duplicate pass | K2 pass |
  |---|---|---|
  | 64 KiB | 11 ms | 1 ms |
  | 1 MiB | 3.0 s (parseBook in full 6.0 s) | 88 ms |
  | 1 MiB flow `{d,d,…}` | 5.3 s | 57 ms |
  | 2 MiB | 14.4 s | 61 ms |
  | 4 MiB | 41.1 s | 130 ms |
  | 16 MiB | parseBook killed at 75 s (about 10 min extrapolated) | |

  Random doubles at 1 MiB take 16 ms. RSS stays linear (167 to 325 MB at up to 4 MiB), so the cost is CPU only. P4 (CAP-094) does not bound it: at about 144 work units per key, a 16 MiB file is 89M against the 144M budget.
- **Reach.** The 64 KiB `config.yaml` and `state.yaml`: no material cost (11 ms). The 1 MiB input files of CAP-010, CAP-011 and CAP-020: seconds. A hand-placed 16 MiB stored version or `instruments.yaml`: minutes. The book stays unchanged, and the process can be interrupted.
- **Fix (prototype measured in the scratch tree, diff not committed).** In `firstDuplicateKey`, never put a JS number into the Set.
  - A non-NaN number maps to `"n" + String(v)` and a string to `"s" + v`. Booleans and null stay as they are. Two Sets keyed the same way work too.
  - `String` is exact for `===` on non-NaN numbers: shortest round-trip text, and `-0` gives `"0"`, as `-0 === 0`. The prefix also keeps a key out of the integer-index string hash.
  - The value is still read once per key.
- **Prototype results.**
  - Colliding 1 MiB: 33 ms. Colliding 4 MiB: 73 ms. Colliding 16 MiB: parseBook ok in 5.1 s in total, compose included.
  - Uncrafted 1 MiB flat and `{[],…}`: unchanged at 62 and 100 ms.
  - `eslint` on yaml.ts exits 0. The CAP-093 core files (yaml-key-passes, -linear, -qe, -property, unique-keys-option, yaml.test.ts) pass 86/86. Caller tests plus NFR-15 (positions-diff-heap, positions-diff-key-passes-qe, key-clash-refusal, key-clash-version) pass 16/16.
- **Test (red first).** Add a kill-timer child in the L7/Q3 shape:
  - it generates colliding doubles at test time by inverting `ComputeLongHash` with a fixed seed, about 4 MiB as a block map;
  - it expects ok, and a duplicate last gives the duplicate reason at the last line;
  - the child is killed at 30 s;
  - red on 05b9d4e (41 s here), green on the fix.
  It depends on the V8 hash: on a V8 with a different number hash it stays a green guard and can never fail falsely. Wall time is never asserted.
- **K2 is not affected.** Its ids are strings, which have a seeded hash. Integer-index strings were measured as not colliding: 40000 keys at multiples of 2^22 took 9 ms, the same as sequential keys.

## R2: everything else is linear (shipped code, bounded)
Pass times are given as duplicate + K2, after compose:

| shape | size | passes | compose |
|---|---|---|---|
| flat `kN: 1` | 64 KiB | 6 + 2 ms | |
| flat `kN: 1` | 1 MiB | 46 + 30 ms | |
| flat `kN: 1` | 16 MiB | 0.90 + 0.54 s | 8.4 s, 2.0 GB RSS |
| flow flat | 1 MiB | 62 + 34 ms | |
| `{[],[],…}` | 64 KiB | 9 + 7 ms | |
| `{[],[],…}` | 1 MiB | 120 + 106 ms | |
| `{[],[],…}` | 4 MiB | 424 + 399 ms | |
| 16 MiB `{[],…}` | 16 MiB | not reached | yaml compose OOM at 4 GiB (exit 134) |
| `- {a,b}` | 4 MiB | 278 + 270 ms | |
| deep flow maps, depth 1000 to 30000 | | at most 50 ms per pass | |

- The 16 MiB `{[],…}` OOM is the pre-existing, owner-accepted NFR-15 P3 gap, closed by P4 (CAP-094). It is not CAP-093.
- Deep flow maps refuse or end ok inside the RangeError guard.
- Keys longer than 16383 chars share V8's trivial string hash. 1022 keys of 16 KiB at 16 MiB cost 493 ms for the duplicate pass and 280 ms for K2 (INFO). Such plain keys are yaml errors at step 3 anyway.
- Old R2 for comparison (57abab26): `{[],…}` 64 KiB 1.5 s; 1 MiB flat over 60 s.
- Memory: the Set is a local of one `Map` visit callback. Nothing outlives the visit but the result node. QE measured a retained heap of at most 0 KB over 200000 maps. The NFR-15 test (positions-diff-heap, 1536 MiB) passes on 05b9d4e and on the prototype.

## K2 correctness: PASS, and no K2 miss can collapse keys
- yaml 2.9.1 `nodes/addPairToJSMap.js` (read): for a plain-object target the JS key is `toJS(key)`, which is `.value` for a primitive. `stringifyKey` gives `""` for null and `String(v)` for any non-object. `firstJsKeyClash` is exactly that.
- Every other key kind is refused before step 9:
  - collection keys by K1;
  - alias keys at step 7;
  - `<<` and every tag at step 5, so there is no `!!set`, `!!omap`, `!!binary` or timestamp;
  - bigint cannot occur, because `intAsBigInt` is unset.
- `__proto__` goes through `defineProperty`, so it cannot pollute the prototype, and its duplicate is caught at step 4.
- My differential: 30000 block and flow maps over a 70-key pool. The pool adds `__proto__`, `constructor`, `1e400`, 2^53+1, a 30-digit integer and its text, `1_000`, `00`/`007`, `+0`/`-1`, `1e21`/`"1e+21"` and the case variants of `.nan`/`.inf`/`null`/`true`. Results:
  - 28507 ok, each with JS keys equal to pairs and no toJS-key collision;
  - 615 K2 and 878 duplicate refusals;
  - 0 silent drops and 0 over-refusals.

## Leakage: PASS
- `refuseAt` returns only `{ok, reason, line}`, and both reasons are literals. Callers are unchanged.
- QE C10 and D1 to D5: ZZMARK is absent from results, stdout and stderr, and stderr is empty.

## NFRs reviewed
- **NFR-14: FAIL until F1 or owner acceptance.** Aliases, tags and K1 are unchanged; K2 refuses every silent drop. Fixed reasons carry 0 bytes of key text. The duplicate check is linear on every uncrafted shape. It is quadratic on crafted numeric keys (F1).
- **NFR-10: PASS.** Engineer B1, B2, V1 and V2 and QE D1 to D3: exactly 1 refusal with the caller's existing code (`CONFIG_INVALID` with line, `FILE_MODIFIED` with no line or field); book snapshot, ledger and HEAD unchanged.
- **NFR-15: PASS.** The positions-diff-heap child at 1536 MiB is green on 05b9d4e and on the F1 prototype. The passes hold one map's keys at a time.

## QE G1 (flow-map duplicate line earlier than yaml's): LOW, agree
Same reason, and the file is refused either way. The line is a number from the user's own file. It has no confidentiality, integrity or availability effect. This is ADR wording only (Architect gf-arch61; BA/PM rewords the ticket).

## Risks, each with a rating and an owner
- **R2b (F1), MEDIUM, open, required fix.** Owner: Software Engineer (fix), or the owner if option (b) is chosen. The R2 acceptance (owner) ends when CAP-093 merges.
- **G1, LOW.** Owner: Architect gf-arch61 (wording), then BA/PM.
- **Long-key trivial hash, INFO, accepted.** At most 0.8 s at 16 MiB. Owner: Tech Lead (no action).
- **16 MiB dense compose OOM, MEDIUM, pre-existing, owner-accepted (NFR-15 P3).** Owner: the owner; closed by CAP-094 (P4).
- **Carried LOW from CAP-075, unchanged:**
  - the guard catches only RangeError, a non-RangeError library throw reaches stderr, and the stack boundary is not deterministic. Both new passes sit inside the guard. Owner: Orchestrator / Tech Lead.
- **G4, INFO.** CAP-010, CAP-011 and CAP-020 each run one duplicate and one K2 pair through their readers. Owner: their QE.
- **UNKNOWN - verify:**
  - Node 24.11 and macOS (CI matrix);
  - V8's number hash on Node 24.11. F1's fix does not depend on it.

## Required fixes
F1 only: numeric ids as prefixed strings in `firstDuplicateKey`, plus the kill-timer collision test, red first. Callers, reasons, codes, docs and existing assertions stay unchanged. After F1 lands, this review becomes PASS_WITH_RISKS (G1 LOW, INFO items) and CAP-093 can go to Ready for UAT.
