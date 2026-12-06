---
id: 20261129T224009Z-security-nfr-decision-43a36607
kind: decision
by: security-nfr
at: 2026-11-29T22:40:09.027Z
verified_by: 
confidence: high
refs:
  - CAP-075
  - NFR-14
  - NFR-10
  - NFR-15
  - ADR-0001
supersedes: 
seal: sha256:3f4096cfe214e23ba0b43b671ce9dece3b6055b7a0e23dba9edaeba1fbdb70d4
---

# CAP-075 Security/NFR review (cap-075-sec): BLOCKED on one owner decision (R1, HIGH)

Reviewed `grugops/ticket-to-pr-CAP-075` at 8bf6b59 on a5ee32c. The code change is `src/core/model/yaml.ts` only. yaml 2.9.1, Node 26.12.1, Linux. Rules: ADR-0001 aliases row (gf-arch42, gf-arch43, gf-arch47); NFR-10, NFR-14, NFR-15; factory config `security.asvs_level: L1`, `block_on: high`. Inputs: the TL notes 38d5c3a4, 8fa18a1b and ee180d2d, the QE notes cba2f3dd, fbd8d28a and df94841e, the engineer notes, and the Orchestrator decisions c8063e19, 6aaf2c9a and 3306dc66. Probes ran on a `git archive` copy built with esbuild, each under `timeout`, with `--max-old-space-size=4096` and stepped sweeps. The scratch copy is deleted. Nothing is committed and nothing is pushed.

**Result.** The CAP-075 change itself has no defect: criteria 1 to 8 hold, it adds no leak, and alias expansion is closed. The ticket is still BLOCKED because R1 is a HIGH that block_on stops on. R1 was already in a5ee32c and CAP-075 did not cause or worsen it. Only the owner can clear it. The engineer has nothing to do until the owner rules. If the owner accepts R1 as a time-boxed risk (option B), the result becomes PASS_WITH_RISKS and CAP-075 moves to Ready for UAT with no code change. If the owner approves K1 into CAP-075 (option A), the ticket goes back to the Tech Lead.

## R1 (HIGH): collection map keys cause a parse-time denial of service in toJS
- **Rating.** This is a denial of service, not a slow parse. A file of at most 4 KB can hang, or exhaust the memory of, any command that reads it. The default map gives HIGH: ASVS V5.2.1 (L1) fails, because a file far inside the read bound cannot be processed without a DoS. It touches NFR-14 (untrusted input) and NFR-15 (1536 MiB). It is a new class for NFR-15: the file is far below the ~3 MiB floor of the gf-arch44 known gap. It breaks no confidentiality and no integrity, and the book is unchanged because nothing is written.
- **Where the time goes.** Stage timings, one cold process per depth. Every second of the time is in `doc.toJS()`: compose takes at most about 20 ms, and the 4 visit passes take at most about 5 ms.
  - The cause is yaml `nodes/addPairToJSMap.js` `stringifyKey`. Every map key that is a list or a map is converted with `toJS` and then turned into text. A key nested inside a key repeats that work at every level.
  - Owner's flow form `{? {? … z : 1} : 1}`: d=200 takes 0.18 s, d=300 1.2 s and d=400 4.8 s (3.2 KB, RSS 318 MB). It grows by about d^4.7. The owner measured 515 at 15 s, and past 515 a reported 24 GB that I did not reproduce.
  - Block form `"? ".repeat(n)`: n=400 takes 2.4 s.
  - Implicit `{{{z: 1}: 1}: 1}`: d=400 takes 4.9 s and d=600 takes **29.6 s at 3 KB**.
  - Control, nested values with no collection key: d=600 takes 1 ms in toJS. It is linear.
  - Memory hint, not reproduced on the parseBook path: yaml's own `Node.toString()` of the nested-key shape died at d=50 in under 1 s with `FATAL ERROR: Zone Allocation failed`. Zone memory is native and outside `--max-old-space-size`. That fits a heap limit failing to bound the owner's 24 GB. The core never stringifies parsed nodes: `stringifyBook` takes JS values.
- **A depth limit does not fix it, measured.** Many keys, each a single-level collection key (key-nesting 1):
  - list or map keys nested 400 deep: 64 KB (the config bound) takes **3.9 to 5.2 s**, and 1 MiB (the input-file bound) takes **48 to 53 s at 2.1 to 2.5 GB RSS**;
  - key nesting 64: 1 MiB takes 12 s;
  - collection depth 32 with key nesting 1: 1 MiB takes 3.4 s and 790 MB;
  - baseline with no collection keys: 1 MiB takes 2 to 3 s and 440 to 450 MB.
  The cost is the collection key itself, not the depth.
- **Exposure.** Every book-opening non-mutating command runs `loadConfig` in `cli/main.ts` bookGate. The writer runs it at step 1, under the lock. `readHeads` and `parseVersion` run on the store path. Input files up to 1 MiB reach `parseBook` with CAP-010, CAP-011 and CAP-020. At 8bf6b59 the CLI has only `init`, `version` and `help`, and none of them opens a book. So no shipped command reaches R1 today. It becomes reachable with the first book-opening command or the first input-file reader.
- **Proposal (owner's K1, sharpened).** Add one pass in `parseBookPasses`, after the alias pass and before `toJS`, with this visitor: `Pair(_, pair) { if (isCollection(pair.key)) … BREAK }`. It returns `{ok: false, reason: "a map key is a list or map", line}`, with the line of the key node's `range[0]`. The reason is fixed text with no key text. Callers keep their codes: `CONFIG_INVALID` with the line, and `FILE_MODIFIED` with no line for state and versions. It replaces the criterion 8 key-anchor pass and `ANCHOR_NAME_REJECTED`, which become unreachable, as ADR-0001 gf-arch47 already foresees.
  - **The prototype.** I tested it on a scratch copy of 8bf6b59. Owner flow d=515: refused in 27 ms (15 s before). Block n=800: 25 ms (86 s, TL). Implicit d=600: 12 ms (29.6 s). 1 MiB of 1293 deep list keys: 2.3 s, which is compose cost (48 s before). An alias still wins first.
  - **No core-written file is refused.** `stringifyBook` writes only string keys, double-quoted. Measured: a policy-shaped value 5 deep and a positions-shaped value round-trip ok, and so do keys whose text is `"[a]"`, `"{b: 1}"` and `"? x"`. The deepest core nesting is 5, in the policy version (root, sleeves, sleeve, vehicles, vehicle). Positions is 3, config 2 and state 1. The core never writes a collection key.
  - **No file any reader accepts is refused.** config and positions are `z.strictObject` with fixed names. `readHeads` refuses any key other than policy and positions. CAP-010's policy walk refuses unknown keys, and its instruments master is a list. There is no `z.record`, catchall or passthrough in src at 8bf6b59 or on the CAP-010 branch. Today such a file is refused by the schema after toJS (which is where it hangs), with the key text in `field` for state and policy.
  - **It also closes:** QE gap 1's root (a deep map key overflowing toJS), gap 2 (the stderr warning), the collection part of gap 3, the tab-in-anchor key text, and gap 5's root.
- **Within the rules?** No, not by itself. `parseBook` accepts these files at a5ee32c, so this is an ADR-0001 change: an Architect line, and the owner rules (K1 is already in the owner queue). Security's view: at the book level it refuses nothing any reader accepts and nothing the core writes, so it could also be framed as a correction like gf-arch47. Either way, the owner decides.
- **Rejected alternative.** A maximum nesting depth (32) plus a maximum key nesting (1), counted in a visit pass. It keeps collection keys, but it is more code, still runs stringifyKey (3.4 s and 790 MB at 1 MiB), and leaves gaps 2, 3 and 5 and the key-anchor pass. Not recommended.
- **Options for the owner:**
  - **(A) Recommended if K1 is approved:** fold K1 into CAP-075 now, which removes the criterion 8 pass instead of merging it and deleting it later. The unmerged E3 cases on the branch flip from ok to refused, and that is CAP-075's own work. The ticket goes back to the TL to re-plan.
  - **(B)** Accept R1 as a time-boxed risk. CAP-075 goes to Ready for UAT as is, and K1 becomes a hardening ticket. Hard deadline: merged before the first of CAP-010, CAP-011, CAP-017, CAP-020, or any book-opening command.

## R2 (default HIGH, MEDIUM proposed; new, pre-existing, not CAP-075): the duplicate-key check is quadratic
- **Cause.** yaml `compose/util-map-includes.js` runs `items.some(...)` for every key (`uniqueKeys: true`).
- **Measured, flat map, block or flow:** 8k keys (70 KB) take 0.3 s, 32k keys (310 KB) 3.8 s, and 64k keys (630 KB) 23 s. Memory stays about 200 MB, so the cost is CPU only. Extrapolated with n²: a 1 MiB input takes about 1 min and a 16 MiB hand-placed version takes hours. K1 does not close it.
- **MEDIUM proposed.** The cost is CPU only and the process can be interrupted. The files every command reads (config and state, 64 KB) stay under 0.3 s. No shipped command reads the larger files, and 16 MiB hand-placed versions already sit in NFR-15's known gap (P3). Named risk owner: the owner, since the downgrade needs one.
- **Fix outline,** for a hardening ticket next to K1: `uniqueKeys: false`, plus an O(n) duplicate pass that copies yaml's equality exactly (scalar `.value` under `===`, NaN never equal) and keeps the reason and line. Or a per-map key cap. The TL and the Architect design it.

## Other rulings
- **Alias expansion: impossible through parseBook. PASS.**
  - Only `src/core/model/yaml.ts` imports `yaml`, and `parseDocument` has one call site.
  - Compose builds Alias nodes and never resolves them. Resolution happens only in toJS.
  - `MULTIPLE_DOCS` stops at the first document.
  - The alias pass visits every node, keys included, before toJS. There is no seam, option or export.
  - Caller paths: `loadConfig` (config.ts:218, reached from the cli bookGate and from writer.ts:300); `readHeads` (versions.ts:120, reached from store.ts:53); `parseVersion` (version.ts:189, reached from store.ts:62 and from the store.ts:74 self-parse).
  - Condition carried to CAP-010's review: its branch still exports `parseBookNoAliases`, and its `master.ts` uses a `parseBook` that resolves aliases. The rebase must drop both (Orchestrator c8063e19).
- **RangeError-only guard: LOW, recommend accept (Orchestrator delegation).**
  - Only a stack overflow realistically arrives as a RangeError.
  - yaml catches `String.fromCodePoint` itself and turns it into `BAD_DQ_ESCAPE`. The `.repeat` counts in `prettifyError` cannot go negative.
  - "Invalid string length" and "Invalid array length" cannot be reached within the read bounds.
  - QE's differential fuzz of 1M texts found no RangeError at a5ee32c, which had no guard around `parseDocument`.
  - A future library-bug RangeError would be refused as "not valid YAML" with no line. That fails closed, with the book unchanged and no leak. Acceptable.
  - Heap OOM and Zone OOM are fatal aborts, not RangeErrors, and no guard can catch them. That is R1.
- **Key-anchor pass: PASS, no risk.**
  - The reason is fixed text plus the line.
  - The mirror is exact. Neither regex has the `u` flag, so `\s` behaves the same. `[...name].some(c => c < "\u001a")` equals `[\x00-\x19]` on code units, because the leading unit of an astral or lone surrogate is at least U+D800.
  - It covers only strict descendants of a key. That is where `stringifyProps` is reached: the key root goes through `toString` and prints no props.
  - E5 pins it against a yaml upgrade.
- **Gap 2, the stderr warning: LOW, fixable without K1.**
  - `process.emitWarning` prints about 36 characters of key text.
  - Fix: add `logLevel: "error"` to `BOOK_PARSE_OPTIONS`. In yaml 2.9.1, `parseDocument` reads `logLevel` in only 2 places: the warning, which prints only for `warn` or `debug`, and the `MULTIPLE_DOCS` refusal, which is skipped only for `silent`.
  - **Never `"silent"`:** it drops the multiple-document refusal.
  - It changes no accepted file and no value. It is a TL call (ADR-0002 rule 4, options in one place), and moot under K1. It is not required for CAP-075.
- **Gap 3, valid anchor names in accepted collection-key text, and the tab-in-anchor case: LOW or INFO.**
  - The text is the key's own file text.
  - Every reader refuses such a key. state and policy echo at most 64 code points of a key in `field`, under the existing ADR-0007 gf-arch15 rule. There is no new exposure.
  - K1 closes it.
- **Gap 3, keys equal only after toJS: LOW.** No current reader has a map with free keys. K2 covers it.
- **Leakage across every refusal: PASS.**
  - Every `parseBook` reason is fixed text, and only the line number varies.
  - The yaml `prettifyError` messages (which carry file text) are never surfaced.
  - The callers' messages are fixed. `ZZMARK` is absent in C6, E2, E6 and 8bf6b59.
  - **Residual (LOW, accepted by design):** a non-RangeError throw propagates. The CLI puts its message in an `INTERNAL_ERROR` result on stdout (cli/main.ts `internal`) and its stack on stderr. A library message could hold file text. After criterion 8, none is known (QE fuzzed 1.5M texts and the TL 1.06M).

## NFRs reviewed
- NFR-10: PASS. Each fault gives 1 refusal with the caller's code, and the book is unchanged (criteria 2 to 4, 7 and 8).
- NFR-14: PASS for aliases, tags and leakage. R1 and R2 stay open as untrusted-input resource exhaustion.
- NFR-15: PASS for alias expansion. R1 breaks it with a file of at most 4 KB.

## Required fixes
- None in the CAP-075 diff.
- What gates Ready for UAT is the owner's ruling on R1: option A (K1 into CAP-075) or option B (time-boxed acceptance with the hard deadline above). R2 travels in the same owner question.
- LOW items, for the Orchestrator's delegation: the RangeError guard, the residual non-RangeError stderr, gap 2 (with the optional `logLevel: "error"`), gap 3 and the tab-in-anchor case.
