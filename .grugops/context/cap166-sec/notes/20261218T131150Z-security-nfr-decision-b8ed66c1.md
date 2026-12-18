---
id: 20261218T131150Z-security-nfr-decision-b8ed66c1
kind: decision
by: security-nfr
at: 2026-12-18T13:11:50.697Z
verified_by: 
confidence: high
refs:
  - CAP-166
  - S26-1
  - ADR-0032
  - NFR-01
  - NFR-03
  - NFR-10
  - NFR-14
  - NFR-15
  - 20261218T130354Z-software-engineer-senior-observation-f0a89c0d
supersedes: 
seal: sha256:e6f4e168ab0eac58c7af5e1fc1cbdb5d6b729cdf8fba0fccb539b323ba888403
---

# CAP-166 Security/NFR review (cap166-sec): PASS_WITH_RISKS; S26-1 closed

I reviewed `git diff 0bf5db89 8adb701f` on `grugops/ticket-to-pr-CAP-166` read-only, against ADR-0032 decisions 6 and 7 and the CAP-026 review cd250c6c. There is no HIGH or MEDIUM finding, so nothing blocks at `security.block_on: high`. There are 3 LOW findings and 2 INFO items. All of them are latent: no builder is registered on `main`, so no shipped command reaches them. I scored them LOW for that reason, as cd250c6c scored S26-1.

Every probe used synthetic books and test builders on the head's `dist/` (built 13:06 after the commit, Node 26.14.0, `taskset -c 0`). The two new test files ran 63 of 63 on one core. E-166-2 is QE's item and not a finding here.

## S26-1: closed
- **Where the check runs.** It sits in `sectionText` (`src/core/context/pack.ts:172`), after the parts render. That function builds every section's bytes:
  - each required section in `buildPack`;
  - each non-required section, which is built and checked before the budget decides to place or omit it, so a faulty omitted section refuses the whole pack;
  - `show` (`src/core/packs/show.ts:64`).
  This covers `context` with and without `--run`, and `show`.
- **Probes.**
  - Fuzz: 6000 hostile strings × 9 builder shapes × required and omitted placement, 108000 builds. The shapes were label, list, table, `mdFence`, `mdInline` at a line start, and raw (unescaped) at a line start, after `- `, after a label and inside a hand-written fence.
  - 49444 builds were accepted. They held 0 raw escape-set members or C0 controls.
  - markdown-it-py 3.0.0 (CommonMark plus table) parsed every accepted pack. It found 0 forged headings, 0 extra html blocks or section markers, 0 fences opened or escaped, and 0 hr, blockquote, indented-code or ordered-list blocks.
  - The guard output, text and `--json`, with and without `--run`, is exactly 1 `INTERNAL_ERROR`, exit 1, with the fixed message. It has no field, hint or stack, `data` is `{}`, stdout is empty, the book root does not appear in the output, and no book file changes.
- **Related findings.** S26-2 (`- ` plus `mdInline("## Omitted")`) is closed too, because the line rule refuses it. S26-4 is closed by decision 7 (below).
- **Residuals.** The narrow residuals are S166-1 and S166-3.

## Findings
- **S166-1, LOW, latent (ASVS V5.3 output encoding; it would be scored L1/high if reachable).** Two engine-written fields are not part of the check.
  - `sectionText` checks the heading and the body but not `section.id` or `section.layer`, which it writes into the marker line.
  - `buildPack` checks the id (`SECTION_ID` in `sectionsFit`) but not the layer. `show` checks neither: a `RecordKind.section` that returns an id or layer holding LF, `## Omitted` and `<!--` is printed by `show`, exit 0, with a forged marker and `## Omitted` line (probe p2 C).
  - A layer like that is also accepted into a built pack (probe p2 B). The `layer` union is a compile-time type only.
  - **Fix (small).** Test `SECTION_ID` and the four layer names inside `sectionText`. This is a condition before the first builder with record kinds (CAP-027), unless it is done in CAP-166.
- **S166-2, LOW, latent (V7.4.1 generic error; NFR-01).** A fenced text that holds a run of about 5.59 million or more backticks makes the fence-close `RegExp` (`pack.ts:146`, built with a `{n,}` quantifier) throw `RangeError: Maximum call stack size exceeded`.
  - A builder that escapes correctly with `mdFence` produces this, because the fence is one longer than the run.
  - The pack is valid under decision 6, and the engine without the check accepted it. Now it gives `INTERNAL_ERROR` with `stack:` lines and the absolute install path, not the guard.
  - It fails closed: nothing is printed or stored, the book files are unchanged, and the lock is released. A later `context --run` exits 0 (probe p5).
  - **Fix.** Replace the per-fence RegExp with a plain scan: at most 3 leading spaces, a backtick run of at least n, then only spaces or tabs.
- **S166-3, LOW, residual by ADR design (decision 6 "Lines").** The line rule refuses only ASCII white space and ASCII punctuation at a line start.
  - A line that starts with a non-ASCII space (U+00A0, U+2003 or U+3000) is accepted:
    - `- ` plus `mdInline(" ## Omitted")`, which is an unlabelled value written with the escape;
    - with a missed escape, ` <!-- capdesk:section id=x layer=task -->x`.
  - CommonMark does not read either as a heading or marker (0 in the fuzz). A whitespace-trimming reader or a model reading the raw file may. In a rendered view the inline comment hides its text.
  - **Control.** The builder hostile-value tests are the control here, as decision 6 says. Add a value that starts with U+00A0 or U+3000 and then holds `## Omitted` and a section marker to the CAP-027, CAP-028 and CAP-029 hostile sets. Raise with CAP-165 whether these belong in the escape set or the line rule.
- **INFO S166-4.** A lone surrogate in a builder's text still gives a stack-trace `INTERNAL_ERROR` (S26-7, unchanged; `sha256`). `RAW` uses the `u` flag and does not match lone surrogates. The book's own files cannot produce one (fatal UTF-8 decoding and `parseBook`). A builder that truncates text inside a surrogate pair could. An `isWellFormed()` test in the check would turn it into the guard error.
- **INFO.**
  - An unknown role with a mismatched as-of gives `AS_OF_MISMATCH`, not `PACK_UNDEFINED`. This is the group order of decision 7.
  - `--workflow status --run 0001-setup` gives `FLAG_VALUE_INVALID` whether or not that run exists. It is argv-only, by the ADR, and says nothing about whether the run exists.

## Decision 7: fail-closed, before any write
- **`--workflow`.** It is checked in `checkFlags` from argv only, before the book is opened, comparing `RUN_ID`'s capture with `--workflow`.
  - `setup` and `STATUS` against `0001-status`: 1 `FLAG_VALUE_INVALID`, `field: workflow`, `data {}`, no packs folder, no change.
  - `--run "0001-status\n"` and `--run 0001-status/../0001-status`: `RUN_NOT_FOUND` alone, no path built.
- **`AS_OF_MISMATCH`.** It is in `storePack`, inside the writer callback, directly after `readOpenRun` and before `build()`. Any inequality refuses. The manifest's `as_of` has passed `isIsoDate` in the strict schema.
  - `--as-of 2026-11-26`, and no `--as-of` with the clock at 2026-11-28: exactly the decision 7 code, field, data `{run, as_of}`, message and hint. No packs folder, and no book file changed (only the lock folder's mtime under `.capdesk/`, which every writer has).
  - An invalid date gives `AS_OF_INVALID` first. `--profile readonly` gives `PROFILE_DENIED` first. The matching as-of stores the pack.

## Error output
- The guard, `FLAG_VALUE_INVALID` and `AS_OF_MISMATCH` carry no path and no stack. `data.run` echoes the argument JSON-escaped, as before.
- Stack lines with absolute paths remain only on the thrown paths, S166-2 and S166-4.

## NFRs
- **NFR-14.** 0 faulty sections were placed, shown or stored in the fuzz, apart from S166-1's id and layer.
- **NFR-10.** Every refusal changed 0 book files.
- **NFR-03.** The workflow and as-of checks hold.
- **NFR-01.** Accepted bytes and ids are unchanged per the engineer's criterion 3 tests. S166-2 is the one exception.
- **NFR-15 (1536 MiB).** I measured `sectionText` with the check on 16 MiB worst shapes, on a shared single core:
  - a 16 MiB `mdFence`: 15 to 56 ms;
  - 8M short lines: 0.2 to 1.0 s;
  - 1.68M table rows: 0.07 to 0.33 s;
  - a 4M-backtick fence opener over 2M lines: 0.26 s.
  The RSS delta was at most 57 MiB, and the process peaked at 215 MiB. That is consistent with f0a89c0d's upper bound, about 1 s slower in the worst line shape, and well under 1536 MiB on top of cd250c6c's 1299 MiB 16 MiB `context` figure. No NFR sets a time target.

## Accepted-risk candidates (an owner must be named)
- S166-1 and S166-2 until they are fixed. Trigger: the first builder with record kinds or embedded text (CAP-027).
- S166-3 as a design residual. Control: the builder hostile-value tests.

## Not checked
The full suite, the T1 gate, heavy files, macOS, a real builder, and the CAP-026 test of E-166-2.

Probes: /tmp/claude-1000/s/504679386370/scratchpad/cap166-sec/ (p1.mjs/p1.py fuzz, p2 show and CLI, p3 NFR-15, p4 and p5 backtick threshold). This is a temporary folder.
