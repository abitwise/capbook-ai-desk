---
id: 20261130T103017Z-security-nfr-decision-137adb6e
kind: decision
by: security-nfr
at: 2026-11-30T10:30:17.204Z
verified_by: 
confidence: high
refs:
  - CAP-093
  - R2
  - NFR-14
supersedes: 
seal: sha256:f76c5b5dea49a28894c0949ccd0bef5cfe0324e92611127da1d093fd7576f02b
---

Security/NFR re-check for CAP-093 (subtask cap-093-sec2), following the BLOCKED result on F1 (note bf2ee06f) and the engineer's fix (note fca2ad2e). I reviewed `git diff 05b9d4e..702e4d8` read-only. It changes `src/core/model/yaml.ts` `firstDuplicateKey` (+11/-4) and adds `test/core/model/yaml-duplicate-keys-hash-flood.test.ts`.

The probes ran in a detached scratch worktree (sec93b) holding two tsc builds, 05b9d4e and 702e4d8, on Node 26.12.1 and yaml 2.9.1, at load 3 to 8. Every case ran under `timeout 60` inside `timeout 300`, with `--max-old-space-size=4096`. Colliding inputs ran against the old build only in those capped children. `toString` was never called. The worktree is removed, and none of my processes are still running. Probe copies are in the scratchpad at sec93b-probes-kept/. Config: ASVS L1, `block_on: high`.

## Result: PASS_WITH_RISKS. No required fixes. F1 (R2b) is closed.
CAP-093 can move to Ready for UAT. R2 is now closed for crafted inputs as well as ordinary ones, so no residual needs the owner's R2 acceptance after the merge.

## F1 closed: colliding keys are bounded and linear
Times are for the duplicate pass after compose, unless marked parseBook (the whole parse). Old means 05b9d4e, new means 702e4d8.

| shape (V8 hash collisions) | size | old | new |
|---|---|---|---|
| doubles, low 20 bits of ComputeLongHash | 1 MiB | 2651 ms | 95 ms |
| doubles | 4 MiB | (41 s in bf2ee06f) | 338 ms |
| doubles, duplicate last | 4 MiB | | 455 ms, duplicate found |
| doubles, flow map | 1 / 4 MiB | | 109 / 308 ms |
| doubles | 16 MiB | (killed at 75 s in bf2ee06f) | 412 ms; parseBook ok in 4.7 s, 1.1 GB RSS |
| int32, low 15 bits of ComputeUnseededHash | 0.86 MiB | 6442 ms; parseBook 7.2 s | 62 ms; parseBook 454 ms |
| int32, low 12 bits | 1 / 4 MiB | 2388 ms; parseBook at 4 MiB 24.0 s | 283 ms at 4 MiB; parseBook 2.3 s |
| int32, low 12 bits, flow map | 4 MiB | | 230 ms |
| int32, low 10 bits | 16 MiB | | 1103 ms (K2 1015 ms), 1.8 GB RSS |
| int32, low 12 bits | 7 MiB | | parseBook ok in 3.6 s |

- The control rows (random doubles at 1 MiB) cost the same on both builds: 23 ms.
- Ordinary shapes at 4 MiB, old against new:
  - flat: 169 against 244 ms;
  - `{[],…}`: 397 against 361 ms;
  - `- {a,b}`: 289 against 324 ms.
  The `"s"` concatenation adds a linear cost within noise.
- toJS on colliding integer keys (plain-object elements) is not quadratic: the parseBook rows above include it.

## `===` semantics kept exactly: 0 differences against 05b9d4e
- **Argument.** The id map is injective up to `===` on the value kinds a core-schema scalar can have:
  - number: `String(v)` round-trips. I checked `Number(String(x))` against x on 2,000,000 random bit patterns with 0 misses. The only shared text is -0 and 0 (`"0"`), and `-0 === 0`. NaN still equals nothing.
  - string: `"s" + v`.
  - boolean and null: passed through unchanged, so they never equal a string id.
  - every other kind is passed through unchanged, as before.
  - The `n` and `s` prefixes keep numbers and strings apart.
- **Differential** (p6-diff, 96,307 inputs):
  - every ordered pair from a 170-key pool, in a block map, a flow map and a nested map;
  - plus 40,000 random maps of 3 to 7 keys.
  - The pool covers: 0, -0, +0, 0.0, 0e0, 1e-400; .nan in each case form and the plain string NaN; .inf/-.inf, 1e400, Infinity and `"Infinity"`; 1e21, 1e+21, 1.0e21, 21-digit integers and `"1e+21"`; 2^53 - 1 through 2^53 + 3; 5e-324, 4.9e-324, 2.5e-324 and 2.4e-324; the min-normal and max-subnormal boundary; the max double and its overflow; true, True, TRUE, `"true"`, false, null, Null, ~ and `"null"`; `""`; hex, octal, 1_000; strings that look like the ids (`n0`, `"s1"`, `sn1`, `"n1e+21"`, `ntrue`, `snull`); `!!int`, `!!float`, `!!str`, `!!bool` and `!!null` (step 4 runs before the tag pass); `__proto__`.
- **Results:**
  - parseBook results (ok, reason, line) differ on 0 inputs;
  - the `firstDuplicateKey` node offset differs on 0;
  - against yaml's own `uniqueKeys: true` `===` oracle, the duplicate decision differs on 0;
  - no file moved between accepted and refused.
- **Named cases, the same on both builds:**
  - refused as duplicates: 0/-0, 0/1e-400, 2^53/2^53+1, 5e-324/4.9e-324, 1e400/.inf, ~/null, `!!str 1`/`"1"`;
  - not duplicates: NaN/NaN, 1e21/`"1e+21"`, .inf/`"Infinity"`, true/`"true"`, null/`""` (all refused by K2 instead), null/`"null"`, 0/`"n0"`, 1/`n1`, 2^53+1/2^53+2, 5e-324/2.4e-324.

## Other unseeded-hash routes
- **No raw number reaches a Set any more.** yaml.ts has one `new Set`, in `firstClash`. The duplicate ids are prefixed strings, and the K2 ids are strings.
- **Integer-index strings** (K2's `String(v)`, and plain numeric-looking string keys): no value-structured collision. 65,536 sequential keys take 10 ms. 40,000 multiples of 2^k take 11 to 23 ms for k from 4 to 33.
- **`"n"` ids** are never array-index strings, so they take the seeded string hash.
- **Long keys and V8's trivial hash** (length over 16383 chars): INFO, unchanged in size, but there is one new edge. The `"s"` prefix moves 16383-char keys over the threshold.
  - At 16 MiB with `? key` explicit keys, the duplicate pass for 16383-char keys goes from 10 ms to 563 ms, and parseBook from 76 to 519 ms.
  - The 16400-char case costs 427 ms old and 411 ms new.
  - The cost is bounded: there are at most 1024 such keys under VERSION_FILE_MAX_BYTES (16 MiB). K2 on 16400-char keys measures 3 to 403 ms (raw strings, K2 code unchanged).
- **Cost of the `"s"` concatenation.** Each key is copied once, so the cost is linear in input bytes.

## The test is a real red guard and cannot fail falsely
- **Red.** In the scratch tree, with `yaml.ts` from 05b9d4e, both cases FAIL: `child.signal` is `SIGTERM` at 30,060 and 30,048 ms. Note: vitest's globalSetup (test/helpers/build-dist.ts) rebuilds dist from src, so swapping dist alone does not make the test red. The source has to change.
- **Green** at 702e4d8: 2/2 pass in 3.4 s in total. Each child takes about 1 s against its 30 s kill timer, about 27 times headroom.
- **Why it cannot fail falsely:**
  - the keys are deterministic, from a fixed LCG seed, and are inverted with pure 64-bit math;
  - the texts are distinct, and so are their doubles, because `String` is a function of the double;
  - the duplicate line is computed from the text;
  - wall time is never asserted;
  - on a V8 with a different number hash the keys simply do not collide, and the test stays green.
- It uses the same child shape as the existing L7/Q3 kill-timer tests.

## NFRs reviewed
- **NFR-14: PASS.** The duplicate check is linear on crafted numeric keys and on every shape that is not crafted. Aliases, tags, K1 and K2 are unchanged. Reasons are fixed text and carry no key text.
- **NFR-10: PASS**, unchanged. Callers, reasons and codes are untouched.
- **NFR-15: PASS.** The Set is still local to one map visit. RSS stays linear (4 MiB colliding doubles: 345 MB; 16 MiB: 1.1 GB). positions-diff-heap is green in the Orchestrator's clean-room run, 4265/4265.

## Risks, each with a rating and an owner
- **R2b (F1): CLOSED** by 702e4d8 and covered by the red-first guard 4793a10. The owner's R2 acceptance can lapse at the merge, because nothing depends on it.
- **G1, LOW** (flow-map duplicate line earlier than yaml's; ADR wording only). Owner: Architect gf-arch61, then BA/PM.
- **Long-key trivial hash, INFO, accepted.** It now also covers 16383-char keys, because of the prefix. At most about 0.6 s per pass at the 16 MiB cap. Owner: Tech Lead (no action).
- **Hash-flood guard depends on V8, INFO.** On a V8 whose number hash changes, the test passes without exercising collisions. It cannot fail falsely, and the fix does not depend on the V8 hash. Owner: QE (no action).
- **16 MiB dense compose OOM, MEDIUM, pre-existing, owner-accepted** (NFR-15 P3). Owner: the owner; closed by CAP-094 (P4).
- **Carried from CAP-075, LOW.** The guard catches only RangeError, so any other library throw reaches stderr, and the stack boundary is not deterministic. Owner: Orchestrator / Tech Lead.
- **G4, INFO.** CAP-010, CAP-011 and CAP-020 each run one duplicate and one K2 pair through their readers. Owner: their QE.
- **UNKNOWN - verify:**
  - Node 24.11 and macOS (the CI matrix);
  - V8's number hash on Node 24.11. Neither the fix nor the guard's correctness depends on it.

## Required fixes
None.
