---
id: 20261214T092629Z-architect-design-decision-c9ba8848
kind: decision
by: architect-design
at: 2026-12-14T09:26:29.601Z
verified_by: 
confidence: high
refs:
  - CAP-030
  - cap030-arch
  - ADR-0034
  - ADR-0002
  - ADR-0007
  - ADR-0010
  - ADR-0033
  - ADR-0017
  - D-030-1
  - D-030-2
  - NFR-01
  - NFR-15
  - CAP-031
  - FEAT-006
  - 483f7879
  - effb19b4
supersedes: 
seal: sha256:5c6389198dd9bd52a0d5db60d72933a5fed0e0b9606242abbe67768099140ba1
---

Architect/Design, task cap030-arch (routing 483f7879), 2026-12-14. CAP-030 D-030-1 and D-030-2 from the Tech Lead plan effb19b4. Read at local main f77493e4: src/core/model/{canonical,hash,yaml}.ts, src/core/instruments/master.ts, src/cli/main.ts (resolve); ADR-0002 rules 4-5, ADR-0007, ADR-0010, ADR-0017 d12-14, ADR-0033; CAP-030 and CAP-031 tickets; ECMA-262 6.1.6.1.20 at tc39.es. Written: memory-bank/50-decisions/ADR-0034-instruments-ref-shares-and-render-registration.md (new), with pointer lines in the Status of ADR-0002, ADR-0007, ADR-0010 and ADR-0033 (no accepted text edited), and a Board line and a Trace line on CAP-030.

D-030-2 ACCEPTED (ADR-0034 d2, no owner item): one CommandSpec per kind, `render weights` .. `render unknowns` in ADR-0003 order, no positional (the shape of `run start/finish/status`). The envelope command is `render <kind>`, and data.kind is the kind (ADR-0033 d1). A bare `render` or an unknown kind gives the existing COMMAND_UNKNOWN from resolve, whose hint lists the commands. An extra positional is ARGUMENT_UNEXPECTED. No new code. Later kinds register the same way, and `render changes` alone takes --since (ADR-0010). Rejected: one spec with a positional kind, which needs a new usage code, accepts --since on every kind, and needs an argv edit in out-of-band-read.test.ts. Effect: the TL plan's T7, E-1 and E-2 stand.

D-030-1 SPLIT: shape accepted, text owner-gated.
- d1a ACCEPTED: the instruments= value is the schema-checked master entries for held ids and policy vehicles, sorted by id with byCodeUnit. Every number in an entry (today only the exposure shares) is a JSON string, integers 0 and 1 included, and nothing else changes. One exported pure function in src/core/model/canonical.ts makes the text (`numberText(x)` under A; RangeError if not finite). The ref builder is its only M0 caller, and CAP-031's verify reaches it through that builder. canonicalJson is UNCHANGED and still refuses non-integers, so no float enters hashed JSON implicitly. A table-driven vector test pins the text (under A: 0 -> "0", -0 -> "0", 1 -> "1", 0.9 -> "0.9", 0.1+0.2 -> "0.30000000000000004", 1e-7 -> "1e-7", 5e-324 -> "5e-324").
- d1b PROPOSED, OWNER ITEM D-030-1 (recommended A): the share text is ECMAScript Number::toString(x), i.e. String(x), exponent form kept.
  Why A: (1) it names exactly the binary64 the renderer computes with; injectivity is normative (F(s*10^(n-k)) is x), so any change moves the ref and no two shares collide. (2) It is the same size as the file: never more significant digits than the YAML token, and at most 24 chars. (3) For writer-written masters it equals the file token (yaml 2.9.1 prints String(x)), so criterion 14's vector copies the example.
  Why the owner is needed: ECMA-262 step 5 and Note 1 leave the last digit to the engine (Note 2 only recommends closest, then even), and below 1e-6 the text is in exponent form, outside rule 5's pattern. So A breaks rule 4's "decimal strings (rule 5) ... never depends on float printing". The forms rule 4 allows as written (exact binary expansion; toPrecision(17) with the exponent written out) take 1076 / 342 chars for 5e-324, and 57 / 19 for 0.1. A writer-acceptable 16 MiB master of about 1.4M tiny shares, all held (the criterion 15 shape), would give about 1.5G / 480M code units, against V8's 536870888 maximum and the NFR-15 heap. That is computed, not run. B (the YAML source token) also leaves rule 5's pattern (.5, 5e-1), hashes text the renderer never reads, and adds a second source-keeping parse (NFR-15). C (fixed precision) is lossy, against ADR-0010, and not offered.
  Residual under A: on Node v26.14.0, 136,252 of 301,074 sampled doubles in (0,1) had another shortest digit string that round-trips. V8 chose the closest in all of them; no exact tie occurred, so tie-to-even was untested. A V8 change fails the d1a vector test. At worst it moves a stored artifact's instruments= ref, giving the later-verify stale warning, which is fail-safe.
  Draft for the owner: a paragraph appended to ADR-0002 rule 4, quoted verbatim in ADR-0034 d1b. "One exception: a number that owner-authored configuration holds and that a derived ref hashes" is written as the JSON string of Number::toString via numberText. The original sentence is not struck.
  On A: the Architect writes it into ADR-0002 and accepts d1b. On B: the TL revises T2 to a source-keeping read.

Effect on the TL plan effb19b4: F2 stays 2 until the owner answers D-030-1. On A: F2 1, sum 10, still senior. T2 writes each share via numberText, canonical.ts gains one export (+1 src file, F1 stays 2), and there is +1 vector test file. Criterion 14's hand-written JSON holds the shares as strings. Nothing else changes. Column unchanged (Ready). Ready for Dev needs the owner's D-030-1 answer and CAP-023 merged.

NFR owners: NFR-01, Tech Lead via the d1a vector test, which runs on Node 26.x Linux and macOS CI. NFR-15 is unchanged (criterion 15 measures; the peak is UNKNOWN - verify). Open: owner item D-030-1 only. Probe scripts are outside the repo (scratchpad cap030-arch/probe).
