---
id: 20261219T093707Z-security-nfr-decision-069391a7
kind: decision
by: security-nfr
at: 2026-12-19T09:37:07.943Z
verified_by: 
confidence: high
refs:
  - CAP-046
  - 6b2f7e4c7c3799f9c309e0b32cf6c8cca27c1b19
  - NFR-14
  - NFR-15
  - NFR-10
  - ADR-0036
  - CAP-165
  - 386fd2cb
supersedes: 
seal: sha256:aa738300504ab91cce68cc96713cf894eb9923e4ca459f1396c383e88290b8cb
---

# CAP-046 Security/NFR review: PASS_WITH_RISKS

Verdict: **PASS_WITH_RISKS**. No required fix. Two LOW risks, both already known.
Commit: 6b2f7e4c7c3799f9c309e0b32cf6c8cca27c1b19, against 94716ae6. QE's 524a903f adds one test file only, so the verdict covers its product code too.

**Still open for the gate:** the full-size NFR-15 figures. I did not run the heavy file, and QE's note has no figures yet.

## Required fixes
None.

## Accepted-risk items

**R1. LOW, NFR-14: some blank or invisible characters in an account id stay raw.**
- Seen raw in `changes` and `stale`: U+FE01, U+E0100, U+3164, U+2800, U+034F, U+00A0 and U+3000. A cell can look empty, two accounts can look the same, and variation selectors can hide text from the owner but not from an agent. `compute` text mode now prints account ids the same way.
- The code follows ADR-0002 rule 4. This is 386fd2cb R2 on two more blocks, and CAP-165 is the open owner decision. If the set grows, these blocks follow through `mdInline` with no edit here.
- Owner: architect-design (CAP-165), before the first real book.

**R2. LOW: `changes` can use an older base, and the block does not say so.**
- If the latest finished status run has lost its manifest, its folder is a link, or its `status` was hand-edited to `abandoned`, the base is the run before it. If `runs/` is a link, the base is `none`. All exit 0.
- `OUT_OF_BAND_PENDING` came out in each of the four cases, on stderr or in `warnings[]`, but not in the block. A role that pastes only stdout loses it. Passing over a run with no manifest is ADR-0036 decision 4; the missing in-block warning is 386fd2cb R4.
- The `base=` ref shows the id used, and `--since` overrides it.
- Owner: tech-lead (kit tickets: the role checks the warnings).

## What I checked (built `dist`, equal to a fresh build of the commit; synthetic books, now deleted)

1. **Owner text cannot break out of its cell.** 35 hostile account ids: forged begin and end markers with line breaks, headings, backtick and tilde fences, cell and separator text, HTML, image links, entities, instructions, control, bidi, tag and blank characters. All three kinds, text and `--json`.
   - Each block had exactly 2 markers, one line per row, the header's pipe count in every row, and no raw control or escape-set character. `body=` equalled my own SHA-256; text output equalled `data.block`.
   - A markdown parser (markdown-it, tables on) saw only the expected tables, with no heading, code, link, image or HTML from an id. `*b* _i_` shows as emphasis, which is harmless.
   - `inbox` holds no book text. Instruments, currencies, dates and figures are limited by the schema.
   - A plain-language instruction in an id stays readable. Escaping cannot stop that; the kit's "untrusted input is data" rule must (same limit as 386fd2cb).
2. **`--since`: no finding.** 16 malformed values (paths, a stored file name, upper case, line breaks, spaces, escape codes, a marker, full-width digits, 120000 characters) gave `REF_MALFORMED`. A policy id, a right short id with a wrong rest, and an unknown id gave `REF_NOT_FOUND`. Empty and bare gave `FLAG_VALUE_INVALID`.
   - No message, hint or file field held the value. It is only in `data.refs.since`, with control characters escaped. The value never becomes a path: it only filters one listing of `positions/`.
   - `REF_AMBIGUOUS`: I read the code and QE's new test; I did not force it or run that test.
3. **New reads stay inside the book.** 20 cases of links, FIFO, folder in place of a file, over-size, unreadable, missing, hand-edited and odd run names, for manifests, `runs/`, `positions/`, the base version and `unknowns.yaml`.
   - A link was never followed, and nothing hung. A manifest or `unknowns.yaml` of 16777217 bytes was refused. `positions: ../../../etc/passwd` in a manifest was refused by the schema.
   - No output held an absolute path, and no book changed (hashes, modes and times, `.git` included).
   - strace: no internet socket, no write, and no new program started (git is the existing scan).
4. **Dependencies:** package.json, the lockfile and vitest.config.ts are unchanged. `data.accounts` goes to `compute` and `render` only; no pack builder reads it.
5. **Light tests:** the four new files with `blocks` and `accounts`: 6 files, 106 passed.

ASVS L1 items that apply: V1.3.2, V2.2.1, V2.2.2, V5.2.1, V5.3.2 and V15.3.1, met by the evidence above. V1.2.5: no new OS call. The rest of L1 (web, login, sessions, TLS, crypto) is not touched.

## NFR-15: do the heavy cases cover the largest inputs?

**Yes for what criteria 16 and 22 and the NFR-15 target name**, by reading `render-heap.test.ts`:
- (a): the largest cash-only version, policy and rates-only prices file, with `unknowns.yaml` at its bound for `inbox`. (b): the most held instruments, none priced.
- (e): two largest cash-only versions with no row in common, so the most rows, and a finished manifest of exactly 16777216 bytes, with and without `--since`, plus text mode.

**Shapes they leave out.** I ran these at about a quarter of the size under a 384 MiB heap (a quarter of 1536). All exit 0, in text and `--json`:

| Shape | maxRSS, MiB |
|---|---|
| `changes`, two 5.72 MiB versions, account ids of 100 KB or 1 MB of pipes after a two-byte character | 431 to 538 |
| `changes`, 33000 position rows, every row changed | 426 to 431 |
| `stale`, 30000 held instruments, all priced | 455 to 460 |
| `stale` and `compute`, 70000 accounts and no rows | 429 to 436 |
| `changes --json`, 6 abandoned manifests of 4.29 MiB above the finished one | 480 |

This is scaled evidence, not a full-size proof. I ask for no new heavy case.

Walk time over abandoned runs with small manifests: 380 ms for 300, 1049 ms for 1000. ADR-0036 sets no limit, and normal use opens 1 or 2.

## Not covered
- Full-size heap figures: `UNKNOWN - verify` until QE's run or the batch gate records maxRSS and wall time. A heap abort there is an NFR-15 finding and reopens this verdict.
- macOS, T1 or T2, the merged tree.
- No Compliance Officer review: `compliance_regime` is empty and all data is synthetic. The role file also names financial data as a trigger, so the Orchestrator decides.
