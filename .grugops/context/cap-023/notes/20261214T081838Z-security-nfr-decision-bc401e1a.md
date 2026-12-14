---
id: 20261214T081838Z-security-nfr-decision-bc401e1a
kind: decision
by: security-nfr
at: 2026-12-14T08:18:38.471Z
verified_by: 
confidence: high
refs:
  - CAP-023
  - cap023-sec
  - NFR-01
  - NFR-14
  - NFR-15
  - ADR-0017
  - ADR-0002
  - commit:baa7e488
  - commit:27fc430f
  - 20261214T081159Z-orchestrator-decision-f97247b6
  - 20261214T012443Z-software-engineer-observation-f48355af
  - 20261214T081040Z-qe-e2e-decision-3c3dac0b
  - CAP-128
supersedes: 
seal: sha256:3e0b4a3d7501d3edee542bed039797d6feb6fbea740bc338cf72c299d48fc46f
---

# Security/NFR: CAP-023 evidence and rulings at baa7e488 (+ QE 27fc430f)

Subtask cap023-sec, routing f97247b6, 2026-12-14 (UTC). Candidate baa7e488 (`grugops/ticket-to-pr-CAP-023`) and QE branch 27fc430f (two test files only). Inputs: ticket CAP-023; Tech Lead 75c472fb; engineer f48355af; QE 3c3dac0b, 3de00c24, 489ff15b; ADR-0017 (decisions 9, 10, 15; line 247); CAP-128 ticket scope; NFR-01, NFR-14, NFR-15; my CAP-022 notes be801775, 696dd516, 5e606e80, 00327148. Config: lean, ASVS L1, block_on high, compliance_regime [].
Probes ran in my own detached worktree /tmp/capdesk-cap023-sec at baa7e488 (node_modules symlinked, build exit 0, Node v26.14.0), now removed. Scripts were in the scratchpad, with synthetic data. Every run used `taskset -c 0`. I made no heavy or full run and did not take the suite lock. Nothing was pushed, and main was not touched. main has no src change after merge base e906931a (`git diff e906931a main -- src` is empty). package.json and package-lock.json are unchanged.

## Result: PASS_WITH_RISKS. No required fix and no finding. Nothing is high.

## 1. Names from data (ADR-0002 gf-arch16): PASS
- `readHeldInstruments` turns each map into `[name, share][]` sorted with byCodeUnit. `concentration.ts` keeps totals in a `Map`, and every output is a list of `{name, ...}`, never an object keyed by data.
- Probes on readHeldInstruments with hand-written masters:
  - `{__proto__: 0, tech: 1}` reads as `[["tech",1]]`;
  - `{__proto__: 1}` and `{"__proto__": 0.5, tech: 0.5}` each give one FILE_MODIFIED (schema);
  - Object.prototype is not polluted in any case;
  - integer-like `10`/`2` read as `[["10",0.5],["2",0.5]]`.
- QE checked `constructor`, `toString`, `__defineGetter__`, `hasOwnProperty`, `isPrototypeOf`, `valueOf` and `10` before `2` through the CLI. I re-ran cap023-qe.test.ts (23/23) and concentration-cap023-qe.test.ts (4/4) single-file in my worktree.
- INFO-1 (hand edits only, pre-existing reader behaviour):
  - zod's record drops a hand-written `__proto__` key at share 0, so that name is not listed, while criterion 19 says a 0-share name is listed. The figures are unchanged. The writer refuses `__proto__` (set.ts:367).
  - A hand-written unquoted `1.0` key reads as YAML number 1, so the name becomes "1". The writer quotes number-like keys, and `1`, `1.0`, `0x10`, `true`, `null` and `~` round-trip exactly through stringifyBook and parseBook.
  - Hand edits already raise OUT_OF_BAND_PENDING (R-022-1).

## 2. Text and JSON output: PASS
- Text: each sector, country and currency name goes through quoteValue on the name lines and the breach lines. quoteValue escapes `\` and `"`, then applies the value escape: C0 and C1 as `\xNN` (ESC included), and the ADR-0002 set (bidi overrides and isolates, U+2028/9, zero-width characters, tag characters) as `\u{...}`. Gap ids go through the value escape and are regex-bound.
- JSON goes through canonicalJson.
- QE pinned `"`, `\`, LF and tab on the sector, country and breach lines.

## 3. Share domain and decision 15 behaviour change: PASS, INFO-2
- Every concentration share, each dimension's coverage, the non-base sum and cashW join `sides` before any toBasisPoints or formatWeight call.
- Name values are below 1e19 (ADR-0017 line 247), under formatAmount's 1e21. No throw is reachable.
- cashW is now in the domain for a cash-sleeve book too. ADR-0017 line 247 rules this ("Every share, cash line, coverage share and the non-base share is in the decision 9 domain check"), and ticket Scope line 28 says the same.
- Effect: in an extreme overdraft book where C/V alone is 1e9 or more, all weight-based figures give way to the fixed SHARE_OUT_OF_RANGE warning, while the gap lists stay. This fails safe, because less is shown and nothing shown is wrong. A QE case pins it. UAT should know about it; no action.

## 4. NFR-01: PASS on Linux and Node 26.14.0
- figures.ts sorts positions, cash and instruments itself (lines 185, 190, 250). Map pairs are sorted at read, names are sorted before output, and the non-base sum runs in name order.
- The diff adds no Intl, locale, Date, random or env use.
- QE varied master entry order, map key order, row order, io.now and io.env, and got byte-equal JSON and text.
- macOS and the CI matrix: UNKNOWN - verify on CI (QE G-3). This is a merge-time check, not a finding.

## 5. NFR-15
- **Criterion 7 is met on the engineer's evidence (f48355af):** exit 0 at 1536 MiB (maxRSS 1562), and the 1280 MiB headroom copy exits 0 (maxRSS 1392).
  - The heavy file is in the `heavy` vitest project (vitest.config.ts:8, :94), so both of the engineer's full runs at baa7e488 (9124/9124) ran it too. The integration batch gate re-runs it independently.
  - RSS above 1536 is outside the target (gf-arch44 P3, owner-approved). I did not re-run it.
- **Not covered: R-023-1.** The criterion 7 book's positions are cash rows only, so `held` is empty, readHeldInstruments keeps no map, and concentration runs over 0 instrument names. The test measures only the parse peak of a map-dense master; ticket criterion 7 asks only for that. The test does not exercise:
  - (a) held maps kept through the prices parse. `master` and `exposuresOf` live across readPriceInputs in command.ts.
  - (b) output fan-out from a writer-accepted map with very many names. `instruments set` has no name-count cap; only the 16 MiB and P4 bounds apply.
- Scaled probes (light, not at the bound):
  - Parse work is about 159 per name in a one-entry, one-map master, so about 906k names fit within PARSE_WORK_MAX (about 13.2 MB).
  - Heap kept after readHeldInstruments: 102 to 107 B per name, so about 88 MiB at the bound.
  - computeFigures plus canonicalJson at 100k names: the smallest passing heap is 32 to 48 MiB with one breach, and 64 to 96 MiB when every name breaches (overdraft book, sector_max 0, spread shares). Wall time 0.4 s plus 1.7 s.
- Extrapolated:
  - output phase about 0.3 to 0.45 GiB (one-hot map, about 906k names) and about 0.35 to 0.55 GiB (spread shares; longer share text fits about 560k names);
  - during the prices parse, about 88 MiB on top of CAP-022's binding peak of 1152 to 1280 MiB, so about 1240 to 1368 MiB, under 1536.
- Estimated to pass, but headroom may shrink below the owner-approved band of 256 to 384 MiB. UNKNOWN - verify. Run named in the observation note.

## 6. Repeated master id (QE G-4, CAP-128): INFO-3
- At baa7e488, readHeldInstruments returns both entries of a repeated id (probe). command.ts then merges them per dimension: sector from one entry, country from the other, and the last entry wins per dimension and for the sleeve.
- Only a hand-edited master can hold a repeat (the writer refuses one), and that edit raises OUT_OF_BAND_PENDING.
- CAP-128 R1 makes readMaster refuse a repeated id, and readHeldInstruments inherits it. Once both land, the merge is unreachable. (CAP-128's Out-of-scope calls it "CAP-023's last-entry rule"; the code actually merges per dimension. That is moot under R1.)
- Condition: run the CAP-023 compute cases on the tree that carries both (QE G-4).

## 7. NFR-14, NFR-04, NFR-10, observability: PASS
- No name or file content becomes a path. The read primitive, bound, P4 and strict schema are unchanged (readMaster).
- compute still writes nothing and takes no lock.
- readHeldInstruments returns readMaster's single FILE_* problem unchanged, so the fail-closed order is the same.
- The new paths have no failure mode beyond the existing WEIGHTS_UNAVAILABLE warning, which is reported in both modes.

## 8. ASVS L1 delta: PASS
- V1.2.3 and V1.2.5: no spawn added. V1.3.2: no eval. V2.1.1, V2.2.1 and V2.2.2: schema-checked shares from 0 to 1 that sum to 1.
- V5.2.1 and V5.2.2: bound and P4 before the schema, unchanged. V5.3.2: no path from data.
- V15.1.1 and V15.2.1: no dependency change. V15.3.1: the output carries only names, values and ids.
- Every other L1 item stands as in be801775. No L1 failure.
