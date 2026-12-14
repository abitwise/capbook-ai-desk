# ADR-0034: Exposure shares in the `instruments=` ref, and how `render <block>` registers (CAP-030 D-030-1, D-030-2)

## Status

Written 2026-12-14 by Architect/Design (subtask cap030-arch, context `cap-030`). It answers the two design items in the CAP-030 Tech Lead plan (note 20261214T091654Z-tech-lead-decision-effb19b4), routed by the Orchestrator (note 20261214T091736Z-orchestrator-decision-483f7879).

- **Decision 1a is accepted.** It fixes the structure of the shares in the ref: each share is a JSON string, made by one function, and `canonicalJson` is unchanged.
- **Decision 1b is proposed, not accepted. It is owner item D-030-1.** It fixes the text of each share. Every option that is lossless and safe under NFR-15 needs text that ADR-0002 rule 4 does not allow today. Under the owner's delegation (note 20261213T223130Z-orchestrator-decision-4e367a7d, with 28e33095), accepted decision text is not changed without the owner. So 1b is drafted here for the owner, with a recommendation (option A).
  - **Decision 1b is accepted: option A** (Architect/Design, subtask cap030-arch2, 2026-12-14). Owner choice in chat on 2026-12-14, "D-030-1 for CAP-030 option A", recorded in context `gf-orch`, note 20261214T093730Z-orchestrator-decision-36483c63 (commit 639e97e5). The draft paragraph below is now in ADR-0002 rule 4, word for word, dated 2026-12-14.
- **Decision 2 is accepted.** It confirms the Tech Lead's plan choice: one command per kind.

Amends by pointer, with no accepted text edited: ADR-0002 (rule 4; the exception paragraph was written 2026-12-14 on D-030-1 option A), ADR-0007 (`render <block>`), ADR-0010 (`instruments=`) and ADR-0033 (`render`). Each gains one pointer line in its Status. Owner: decision 1b only. `render` is not on main (f77493e4), and no hashed form holds a share yet, so nothing here changes a stored byte or narrows what a shipped command accepts.

## Context

- ADR-0010 makes `instruments=` a derived ref: the SHA-256 of the canonical JSON of "exactly the data the renderer read", which is the master entries for the held instruments plus the policy's vehicles, sorted by `id`. CAP-030 criterion 14 pins it, and CAP-031's `verify` rebuilds it with CAP-030's builder (ADR-0017 decision 13; CAP-031 scope).
- A master entry's exposure maps hold plain YAML numbers. ADR-0002 rule 5 allows them in owner-authored configuration. `instrumentEntry` (`src/core/instruments/master.ts`) parses each share with `z.number().min(0).max(1)`, so the renderer reads a binary64 in [0, 1]. The example book holds fractions, for example `government: 0.9, financials: 0.1`.
- ADR-0002 rule 4: hashed JSON holds "only strings, integers, booleans, null, arrays and objects. Non-integer numbers are serialised as decimal strings (rule 5), so hashed JSON never depends on float printing." `canonicalJson` (`src/core/model/canonical.ts`) refuses every number that is not a safe integer. So, with no ruling, every valuation block on a book with an exposure map ends in `INTERNAL_ERROR`.
- Rule 5's practice already allows printing that ECMA-262 fixes exactly: `num.ts` makes the decimal strings of `compute`'s JSON with `toFixed`. Rule 5's decimal-string pattern is `^-?(0|[1-9][0-9]*)(\.[0-9]+)?$`.
- **ECMA-262 `Number::toString` (6.1.6.1.20, read at tc39.es on 2026-12-14).** Step 5 normatively requires the fewest digits `k` such that `𝔽(s × 10^(n−k))` is `x`. It then says "the least significant digit of s is not necessarily uniquely determined by these criteria", and Note 1 repeats this. Note 2 recommends, but does not require, the closest `s`, with ties going to the even one. Exponent form is used when `n` is outside −5 to 21, which for a share means below 1e-6. So the digits identify `x` exactly, but which digits are printed is left to the engine.
- **Measured** on Node v26.14.0 (Linux), 2026-12-14, with scratch scripts outside the repository:
  - The sample was 301,074 doubles in (0, 1): a fixed-seed sample over 2^-1 to 2^-64, plus every power of two down to 2^-1074. In 136,252 of them, another `k`-digit `s` also round-trips. V8 printed the closest one in every case (Note 2). No exact tie occurred, so the tie-to-even rule was not exercised.
  - `String(x)`: `0.9` → `0.9`, `0.27` → `0.27`, `1` → `1`, `-0` → `0`, `1e-7` → `1e-7`, `5e-324` → `5e-324`, `0.1 + 0.2` → `0.30000000000000004`. The longest string seen was 23 characters. The longest possible for a share is 24, for example `0.0000012345678901234567` (17 digits in plain form just above 1e-6).
  - yaml 2.9.1 (the lockfile version) writes the same text for each of these numbers. So the master that `instruments set` writes holds `String(x)` for every share. The YAML tokens `0.50`, `.5` and `5e-1` all parse to the double `0.5`.
  - Length per share of the lossless forms that are exactly specified (all three are compared in decision 1b):

    | YAML token | `String(x)` | `toPrecision(17)`, zeros stripped, exponent expanded | exact binary expansion |
    |---|---|---|---|
    | `0.1` | 3 | 19 | 57 |
    | `0.27` | 4 | 19 | 53 |
    | `1e-7` | 4 | 26 | 75 |
    | `5e-324` | 6 | 342 | 1076 |

  - V8's maximum string length on this Node is 536870888 code units (`buffer.constants.MAX_STRING_LENGTH`).

## Decision

**1a. (D-030-1, accepted) Each share in the `instruments=` canonical JSON is a JSON string. One function makes it, and `canonicalJson` does not change.**
- **The value hashed.** The array of the master entries whose `id` is held in the position version or is a `policy.sleeves[].vehicles[].instrument`, sorted by `id` with `byCodeUnit`. Each entry is the schema-checked entry as `readMaster` returns it. Every number in it is replaced by its share text (decision 1b), and nothing else changes. Today the only numbers in an entry are its exposure shares. A share that is an integer (`0` or `1`) is a string too, so a share's JSON type never depends on its value. Key order is `canonicalJson`'s, as for every hashed object (ADR-0002 rule 3).
- **One function.** The share text comes from one exported pure function in `src/core/model/canonical.ts`, called `numberText(x)` under option A. It throws a `RangeError` on a value that is not finite. The ref builder (`readHeldInstruments` with `refIds`, CAP-030 T2) is its only M0 caller. `verify` (CAP-031) reaches it only through that builder, so it is never built twice (ADR-0017 decision 13).
- **`canonicalJson` is unchanged.** It still refuses every number that is not a safe integer. So a binary64 never enters hashed JSON implicitly, in this ref or in any other. A numeric master field added later fails the ref's tests loudly until it is ruled here.
- **A pinned vector table.** A table-driven test pins the share text. Under option A, it holds at least: `0` → `"0"`, `-0` → `"0"`, `1` → `"1"`, `0.9` → `"0.9"`, `0.1 + 0.2` → `"0.30000000000000004"`, `1e-7` → `"1e-7"` and `5e-324` → `"5e-324"`. The last two rows are where the engine's choice of digits shows. Then a change of V8's printing fails CI. It never silently moves the refs of a stored artifact.
- Why this part needs no owner: it decides the shape of the ref, not the text of the share. The shape is the same under either owner option, and it changes no accepted sentence.

**1b. (D-030-1, accepted 2026-12-14: option A, owner choice) The text of a share. It was proposed as owner item D-030-1, with option A recommended.**
- **Option A (recommended).** The share text is ECMAScript `Number::toString(x)` in radix 10 (`String(x)`), unchanged. Exponent form is kept, and it occurs only for a share below 1e-6. `-0` gives `"0"`.
  - **Exact data.** The text names the binary64 the renderer computes with, and no other value: `𝔽(s × 10^(n−k))` is `x` is normative. So any change of a parsed share moves the ref (criterion 14), and two different shares never hash alike. `-0` and `0` hash alike, and they are equal values. Their figures differ at most in the sign of a zero, which `num.ts` drops (gf-arch7).
  - **The same size as the file.** The text has the fewest digits that round-trip. So it never has more significant digits than the YAML token, and it is at most 24 characters for a share (a token such as `1e-6` gains leading zeros: `0.000001`). The ref adds nothing to the NFR-15 peak beyond the entries the plan already holds.
  - **Readable vectors.** For a master that `instruments set` wrote, each share text equals its token in the file (measured above). So the criterion 14 hand-written JSON copies the example's numbers as written.
  - **The residual.** The last digit is V8's choice, not a value the spec fixes. On the sample above, V8 follows ECMA-262 Note 2. A change of V8's printing would fail the decision 1a vector test. At worst, a stored artifact's `instruments=` would move, which gives the later-verify stale warning (ADR-0010, ADR-0033 decision 3). This is the fail-safe direction: no change is hidden, and no two shares collide. ADR-0001 makes capdesk Node-only, so no second engine renders or verifies.
- **Option B.** The share text is its YAML source token, kept from a second parse of `instruments.yaml` that keeps the source.
  - It involves no float printing. But tokens such as `.5`, `5e-1` and `+0.5` fit the YAML 1.2 core float form and not rule 5's pattern, so it needs a rule 4 change too, unless the tokens are normalised.
  - It hashes text the renderer never reads: the renderer reads the double. `0.5` and `0.50` hash differently, so a reformat moves the ref. The ref then goes stale, which fails safe.
  - It adds a second, source-keeping parse of a file of up to 16777216 bytes (NFR-15), and a second read path next to `readMaster`.
- **Why the owner must answer: every lossless form that is safe under NFR-15 changes rule 4's text.**
  - Rule 4 asks for a decimal string in rule 5's pattern that "never depends on float printing". Two lossless forms meet that text: the exact decimal expansion of the binary64, and `toPrecision(17)` (which ECMA-262 fixes exactly, as it fixes `toFixed`) with its exponent written out. Both grow without a useful bound (table above): `5e-324` becomes 342 or 1076 characters.
  - Shares in [0, 1] that are tiny are writer-acceptable. A master at its 16777216-byte bound, holding about 1.4 million such shares with every instrument held (the CAP-030 criterion 15 shape), would give a canonical JSON string of about 480 million or 1.5 billion code units. That is near or past V8's 536870888-unit maximum string length, and past the NFR-15 heap. This is computed from the measured lengths and has not been run.
  - A fixed precision (option C in the Tech Lead plan) is lossy, against ADR-0010's "exactly the data the renderer read". It is not offered.
  - So A and B each change accepted text. A changes the least, and it is the one that hashes the data actually read.
- **Draft text for the owner (option A).** On yes, the Architect adds this paragraph to ADR-0002 rule 4, right after the sentence that ends "so hashed JSON never depends on float printing.", marked with the owner's date. The sentence itself is not struck.
  > (ADR-0034, owner-approved <date>) **One exception: a number that owner-authored configuration holds (rule 5) and that a derived ref hashes.** It is written as a JSON string, the ECMAScript `Number::toString(x)` of the parsed value, through `numberText` in `src/core/model/canonical.ts`. Today this is only the exposure shares in `instruments=` (ADR-0010). The digits are the shortest that round-trip, so the text names exactly the value the core computes with. Which digits are printed when more than one shortest choice exists is the engine's choice (ECMA-262 6.1.6.1.20, Note 1). V8 follows Note 2, and a vector test pins it. A share below 1e-6 is in exponent form, which is outside the decimal-string pattern. The text is hashed and never parsed or shown. `canonicalJson` still refuses every number that is not a safe integer.
- **On yes (A).**
  - The Architect writes that paragraph into ADR-0002 and marks this decision accepted.
  - CAP-030 T2 writes each share with `numberText`, and criterion 14's hand-written JSON holds the shares as strings.
  - Tech Lead F2 goes from 2 to 1.
- **On B.**
  - The Architect writes rule 4's exception for source tokens instead.
  - The Tech Lead revises T2 to a source-keeping read, and re-scores F5 and the NFR-15 measurement.
- **Impact either way.**
  - No shipped output changes.
  - CAP-030 cannot pin T2's share text or criterion 14's vector until the owner answers. Every other part of its plan stands (Tech Lead note effb19b4: "Nothing else in this plan changes with the option chosen").

**2. (D-030-2, accepted) `render <block>` registers as one command per kind.**
- The registry gets seven `CommandSpec`s, `render weights`, `render drift`, `render caps`, `render cash-buckets`, `render concentration`, `render coverage` and `render unknowns`, in ADR-0003 order. Each takes no positional. This is the shape of `run start`, `run finish` and `run status`.
- ADR-0007's typed form `render <block>` is unchanged. It names the family. `docs/commands.md` has one row per kind, and `--help` lists seven rows.
- The envelope's `command` is the registry name, `render <kind>`. `data.kind` is the kind (ADR-0033 decision 1).
- A bare `render`, or an unknown or wrongly cased kind, gives the existing `COMMAND_UNKNOWN` from `resolve`, whose hint lists the commands. A positional after the kind is `ARGUMENT_UNEXPECTED`. No code is added.
- Later kinds register the same way (CAP-046: `changes`, `stale`, `inbox`). `render changes` alone takes `--since` (ADR-0010). So that flag is never valid on another kind, and no kind needs `FLAG_NOT_APPLICABLE` for it.
- Why: every usage fault maps onto a registered code, each kind's flags stay its own, and the existing `resolve` needs no change.

## Alternatives

- (D-030-1) **Number::toString with the exponent written out** (so the text always fits rule 5's pattern). Rejected. It still depends on V8's choice of digits, so it still needs the owner. It also grows without a useful bound (`5e-324` becomes 326 characters), the NFR-15 risk above.
- (D-030-1) **`toPrecision(17)` with the exponent kept.** Rejected. It is exactly specified, but its exponent form is outside rule 5's pattern, so it needs the owner as well. It is about five times longer per share, and its vectors (`0.9` → `0.90000000000000002`) cannot be copied from the file.
- (D-030-1) **Write the binary64 as a pair of integers `[m, e]`, with x = m × 2^e.** Rejected. It is exact and bounded, but it is not the decimal string that rule 4 names, so it needs the owner too. Its vectors cannot be read or written by hand.
- (D-030-1) **Let `canonicalJson` accept non-integer numbers.** Rejected. Every hashed form would then take floats implicitly, with JSON.stringify's printing, which is what rule 4 forbids. The exception belongs at one named call site.
- (D-030-1) **Hash only the fields the renderer uses** (id, sleeve and exposures). Rejected. ADR-0010 and criterion 14 hash the whole entry, and the shares stay in the ref anyway.
- (D-030-2) **One `render` spec with a positional kind.** Rejected. An unknown kind would need a new usage code (the `ARGUMENT_*` codes are about arity). `--since` would be accepted on every kind and refused case by case. `out-of-band-read.test.ts` would need an argv edit, because its READS loop passes no positional.

## Consequences

- CAP-030: decision 2 confirms the plan's T7, E-1 and E-2. Decision 1a gives T2 its shape: one call to `numberText` per share, one vector test file, and `canonical.ts` gains one export. That is one more source file than the plan lists, and F1 stays 2. T2's share text and criterion 14's vector wait on D-030-1. On A, the provisional senior level stands with a sum of 10.
- CAP-031: `verify` rebuilds `instruments=` through the same builder, so the share text is the same by construction.
- NFR-01: under A, the ref's bytes depend on V8's shortest-digit printing. The decision 1a vector test pins it on every CI run (Node 26.x on Linux and macOS, ADR-0016). It does not depend on TZ, locale or clock: `Number::toString` reads none of them.
- NFR-15: under A, the ref's share text is no longer than the master's own tokens. CAP-030 criterion 15 still measures the peak (`UNKNOWN - verify`).
- FEAT-006 (System Analyst), on its next refresh: the `render <kind>` command names, and, after D-030-1, the share text in `instruments=`.

## Rollback

`render` is not on main, and no stored artifact holds an `instruments=` ref.
- Before CAP-030 merges, supersede this ADR.
- After it merges, changing the share text changes every `instruments=` ref. A stored artifact then gets the later-verify stale warning once (ADR-0010), and it is never refused. So the change needs an amendment here, and the golden files are regenerated.
- Decision 2: replacing the seven specs with one spec changes `docs/commands.md` and `--help` only. No book byte holds a command name.
