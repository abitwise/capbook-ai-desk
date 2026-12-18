---
id: 20261218T130351Z-software-engineer-senior-failed-attempt-cd5bc2a9
kind: failed-attempt
by: software-engineer-senior
at: 2026-12-18T13:03:51.755Z
verified_by: 
confidence: high
refs:
  - CAP-166
  - ADR-0032
  - E-166-1
  - E-166-2
  - NFR-15
  - 20261218T125137Z-tech-lead-decision-9360847d
supersedes: 
seal: sha256:32737501ae8ee39add941a1fe79a1fb4680fd5b26393424b14f3ea326cf1f02a
---

# CAP-166 engineer stop: BLOCKED on a new existing-test E-line (E-166-2)

Head 8adb701f70f4ba23ea5fb6c3e9d180f914a80293 on `grugops/ticket-to-pr-CAP-166` (base 0bf5db89). Worktree clean. Not pushed, not merged.

## Blocker: an existing CAP-026 test fails with the check
`test/core/context/cap026-engine-qe.test.ts`, it "read back exactly, in code-unit order, and break neither the front matter nor the pack's shape" (describe at line 225, the build at line 246: `packOf(subjectBuilder, [...subject, ...subject])`) now gets the guard error and throws at line 48.

Cause, probed on the built check: `test/helpers/context-builders.ts` `subjectBuilder` writes each subject as an unlabelled list value, `- ${mdInline(s)}`. This test feeds it 16 hostile subjects; 9 of them now start their list value with punctuation or a space after `- ` and are refused, exactly as ADR-0032 decision 6 requires ("a value after a list marker needs a label"): `---`, the LF/`## Omitted` string, the section marker, `&a *a !!str`, the C0 string, the U+202E/FEFF/2028 string, ` lead and trail `, the quote/backslash string, `__proto__`. The ticket's own Test notes foresaw this helper ("nobody should copy it") and the Tech Lead plan says a failing CAP-026 test is a new E-line for the owner. I did not edit it.

Every other CAP-026 pack test passes unedited (below).

Proposed E-166-2 for the owner / QE (my recommendation, not applied): in that one test only, replace `subjectBuilder` at line 246 with a local builder that writes the same subjects with a label, `- Subject: ${mdInline(s)}`. Every assertion stays as it is (YAML read-back in code-unit order, one `## Omitted`, two `---`, one marker line, no raw 202E/FEFF/2028/1B/CR/NUL). It loosens nothing: the guarded meaning is the front matter's read-back, which the builder's body does not touch. The alternative, labelling `subjectBuilder` itself, changes pack bytes for about 25 other CAP-026 tests (ids, sizes, budgets), so it is not recommended.

## Criteria (all but 9 are engineer criteria)
- 1 Met: 15 faults, engine level (required and omitted non-required) and CLI with and without `--run 0001-status`: exit 1, exactly the guard, `data` {}, empty stdout, no `stack:`, no packs dir, snapshot (files, HEAD, commit count) identical.
- 2 Met: `show` on a faulty non-required section with the record of its would-be bytes: guard error, nothing printed.
- 3 Met: table, `- Subject: <mdInline>`, `- Change: -5.00`, mdFence around `## Omitted` + marker + four backticks: pack text from the marker on equals the hand-built bytes, id = sha256(text); 7 golden bodies accepted; a whole block refused.
- 4 Met: one FLAG_VALUE_INVALID field workflow, also in a folder with no book; `--run nope` and `../x` give RUN_NOT_FOUND alone.
- 5 Met: `--as-of 2026-11-26` and no `--as-of` (clock 2026-11-28): one AS_OF_MISMATCH, field, data, message, hint; no packs dir; manifest and ledger bytes and snapshot unchanged; `--as-of 2026-11-27` stores.
- 6 Met: finished run + other as-of gives RUN_NOT_OPEN alone; without `--run` and `show` at 2026-11-26 exit 0.
- 7 Met: registry, docs row exit 2, pin 83 (E-166-1); codes.test.ts and contract-qe.test.ts pass.
- 8 Met: both texts; new test; privacy.test.ts and cap026-privacy-packs.test.ts pass unedited.
- 9 Not mine (Architect, cap166-arch).
- 10 NOT met: E-166-1 is not the only existing-test edit needed (E-166-2 above). Lint (`eslint . --ignore-pattern .claude/`) exit 0, typecheck exit 0, build exit 0. T1 gate not run (Orchestrator's).

## E-lines
- E-166-1 (applied): `test/core/codes.test.ts`. Line 187 `expect(keys).toHaveLength(82);` -> line 190 `expect(keys).toHaveLength(83);`; new `const CAP166 = ["AS_OF_MISMATCH"];` with its comment after `CAP025`; `...CAP166,` in the expected list; the title "..., the PACK_REQUIRED_OVER_BUDGET code and the RUN_OPEN code" -> "..., the PACK_REQUIRED_OVER_BUDGET code, the RUN_OPEN code and the AS_OF_MISMATCH code". Loosens nothing: the registry still must hold exactly the listed codes, one more listed and one more counted.
- E-166-2 (proposed, NOT applied): above.

## Runs (one core, `taskset -c 0`, `--maxWorkers=1`)
- `test/core/context` (4 files) + `test/cli/cap026-context-run`, `cap026-context`, `cap026-qe`, `cap026-show`, `cap166-pack-guards` + `test/core/book/cap026-immutable-packs` + `test/cli/render-golden`, `run`, `main`: 13 files, 365 tests, 364 passed, 1 failed (the E-166-2 test). 0 skipped.
- `test/docs/cap166-privacy`, `privacy`, `cap026-privacy-packs`, `test/core/codes`, `test/core/model/escape-source`, `test/cli/contract-qe`: 6 files, 46 passed.
- Mutation: the section check disabled fails 46 of the 63 new engine and CLI tests; the as-of and workflow checks disabled fail their 4 tests. Restored from HEAD.
- NFR-15 probe (built check, `timeout 300`, `node --max-old-space-size=4096 --expose-gc`, whole `sectionText`, so an upper bound on the check): 16 MiB mdFence body 66 to 73 ms, RSS delta under 1 MiB; 258835 table rows (4.9 MB) 50 to 63 ms, RSS delta 8.8 MiB. Under the Architect draft's 0.65 s and about 16 MiB.

## Open items
1. E-166-2: owner or QE approval, then the one-line edit (or another fix chosen by the Tech Lead). The ticket is not ready for review until then.
2. Criterion 9 pointers (Architect).
3. T1 gate (Orchestrator, suite lock).

Not checked: the full suite and heavy files (not run, by instruction); `test:changed` was not used. Whether a real builder (CAP-027 to CAP-029) needs a sub-heading or a punctuation-led line is unknown; both are refused by design.
