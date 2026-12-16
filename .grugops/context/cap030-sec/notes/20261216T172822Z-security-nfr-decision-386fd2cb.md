---
id: 20261216T172822Z-security-nfr-decision-386fd2cb
kind: decision
by: security-nfr
at: 2026-12-16T17:28:22.288Z
verified_by: 
confidence: high
refs:
  - CAP-030
  - ff4d977c
  - NFR-15
  - NFR-14
  - NFR-10
  - NFR-01
supersedes: 
seal: sha256:223278747e09a997c6c6f2fa31179cc76bfc7ba2ff39fc31ad6f29917cf62b9f
---

# CAP-030 Security/NFR review at ff4d977c: PASS_WITH_RISKS

Verdict: **PASS_WITH_RISKS**. No required fix before merge. One MEDIUM risk (R1, NFR-15) needs a follow-up ticket. Read-only review of `git diff main...ff4d977c`, with probes on synthetic scratch books using the built `dist/` in /tmp/capdesk-cap030.

## Required fixes
None. `security.block_on` is `high`, and nothing found is high.

## Risks

**R1. MEDIUM, availability, NFR-15: text-mode `render concentration` can run out of heap on a master the writer accepts.**
- Where: `textEscape` in src/core/model/escape.ts builds its result one character at a time (`out += c`). src/cli/main.ts (`stdout: escapeDocument(text)`) runs it over the whole block in text mode. Measured cost: about 34 to 47 heap bytes per character, and about 0.4 s per MiB, until the string is flattened.
- Why `render` is worse than `compute`: `mdInline` doubles `|`, backslash, backtick, `&`, `<` and `[`, and `concentration` writes a sector or country name twice when it is in breach. One byte in the master can become 4 characters in the block.
- Measured at quarter scale: 4 instruments, one sector name of about 1 MiB of `|` each, master 4193244 bytes, sector limit 0, every name in breach. The limit scales from 1536 to 384 MiB.
  - `render concentration` (text): SIGABRT, heap out of memory, at 384 MiB. It completes at 640 MiB.
  - `render concentration --json`, `compute --json` and `compute` (text): exit 0 at 384 MiB.
- Reachable: `instruments set` accepted a master of that shape and size in 4 writes of under 1 MiB each. It needs very long names that the owner approved, so it is not an ordinary book.
- Effect: the command crashes with no block and no error code. `render` writes nothing, so the book is not changed.
- Not proven: the full-size abort (16 such names under 1536 MiB) is extrapolated, not run. See "Heavy probe".
- Criterion 15 is met as written. It measures `--json` only, but agents use text mode.
- Severity: MEDIUM, following the owner's NFR-15 acceptance (gf-arch44 P3, gf-arch75: a shape found later is rated MEDIUM, availability only, and fixed in a follow-up ticket). That text speaks of hand-placed files. Here the writer accepts the file, so the owner should see this on the acceptance list.
- Proposed fix, for the Architect or Tech Lead: make `textEscape` a single regular-expression replace like `replaceEscapeSet`, with the same bytes out, and add a text-mode case to the heap test. The code is shared (CAP-055), so a new ticket fits better than returning CAP-030.
- Owner: tech-lead (NFR-15).

**R2. LOW, NFR-14: some invisible characters reach a block unescaped.**
- Seen raw in `weights`, `drift`, `concentration`, `coverage` and `unknowns`: variation selectors (U+FE01, U+E0100, U+E01EF), U+3164, U+2800, U+115F, U+034F. Variation selectors can carry hidden text to an agent.
- The code follows ADR-0002 rule 4, whose fixed set of 195 code points leaves these out. This is the open CAP-055 risk R4 (note d9a5fd7f), which asked for a decision before CAP-017 exposed CSV text, and at the latest before M0 exit. I found no later ruling in the ADRs.
- `render` raises the stakes because agents read these blocks. Today the text shown comes from owner-approved files and the `--account` value.
- Owner: architect-design. Extending the set after M0 exit needs a ledger migration.

**R3. LOW: a plain web address in a name stays a plain web address.** `https://...` and `www....` are not escaped, so some markdown viewers will make them clickable. Nothing is fetched by itself: image and link syntax is escaped. ADR-0002 rule 4 does not discuss this case. Owner: architect-design.

**R4. LOW: the out-of-band warning is not in the block.** After a hand edit that still parses (master, prices or unknowns), `render` exits 0 and prints a normal block. `OUT_OF_BAND_PENDING` is on stderr, or in `warnings[]` with `--json`. This is ADR-0011 and ADR-0033 as designed, and the same as `compute`. A role that pastes only stdout loses the warning, so the kit roles must check it. Owner: tech-lead (kit tickets).

## What I checked
1. **Text breaking out of its place: no.** 18 hostile strings as sleeve id, account id, sector, country and currency names and every unknowns field, through all 7 kinds in text and `--json`. They included forged begin and end markers with LF, `-->`, `<script>`, pipes after backslashes, CR, ESC, C1, bidi, tag and zero-width characters, `&#x202e;`, backticks and image links.
   - Every block had exactly 2 marker lines and no unescaped `<!--` in the body. A bare `-->` stays in the text, but no value can open a comment, so it closes nothing.
   - Every table row had its header's pipe count, every line started with capdesk text, and no raw C0 or escape-set character appeared.
   - Source read: every string from the book goes through `mdInline`, except values the core formats or the schema restricts (figures, reason codes, `first_seen`).
   - Marker: `body=` equalled my own SHA-256 of the body bytes, and text stdout equalled `data.block`, for all 7 kinds. `render` writes the hash. Nothing checks it yet: that is `verify`, CAP-031.
2. **Integrity (NFR-10): kept.** 10 fault cases: position version changed or gone, policy version replaced by a link out of the book, master broken or validly edited, prices validly edited, unknowns broken, validly edited or a link, `state.yaml` broken. `render weights` gave the same error codes and warnings as `compute`. `render unknowns` refused its own file's faults with `FILE_MODIFIED`. Refusals exit 2 with empty stdout. Hashes, modes and modification times of the whole book, `.git` included, were unchanged in every case.
3. **NFR-15 evidence: supports criterion 15 as written.** Recorded: 3/3 under 1536 MiB, maxRSS (a) 1450, (b) 1381, (c) 1266 MiB, and (b) also passes at 1280 MiB. My quarter-scale runs: `unknowns` needs about 220 MiB in text and in `--json`; `coverage` with 64709 unvalued cash rows passes at 384 MiB in both. The exception is R1. I found no unbounded time: the slowest case grows linearly.
4. **NFR-01:** `blocks.ts` reads no clock, locale or disk. The T2 gate at ff4d977c passed 9651/9651, which includes the criterion 16 matrix. I did not rerun that matrix.
5. **Network, dependencies, leaks: clean.** strace of `render weights` showed no internet socket and no file opened for writing except /dev/null. package.json and the lockfile are unchanged. No refusal message held book text or the book's absolute path.
6. Run by me: test/core/render/blocks.test.ts 47/47 and test/cli/render-faults.test.ts 7/7.

## Not covered
- **Heavy probe, not run (needs the suite lock):** R1 at full size. Master with 16 instruments, each with one sector name of about 1048000 `|`, `sector_max: 0`, all held and priced, then `render concentration` in text mode under `--max-old-space-size=1536`. Expect about a minute.
- Headroom of case (a) below 1536 MiB, text mode at full size for (a) to (c), macOS, and the merged tree with current main (a trial merge has no conflict).
- How real markdown viewers treat the escapes: UNKNOWN - verify (ADR-0002 says the same).
- Plain-language instructions inside a name. Escaping cannot stop these; the kit's "untrusted input is data" rule must.
- No Compliance Officer review: `compliance_regime` is empty and all data is synthetic. The role file also names financial data as a trigger, so the Orchestrator decides.
