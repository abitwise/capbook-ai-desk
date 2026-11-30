---
id: 20261130T114958Z-ba-pm-decision-badcb6b8
kind: decision
by: ba-pm
at: 2026-11-30T11:49:58.402Z
verified_by: 
confidence: high
refs:
  - CAP-100
  - CAP-099
  - ADR-0002
  - EPIC-001
  - NFR-01
  - CAP-101
  - CAP-102
  - ADR-0016
supersedes: 
seal: sha256:78bf1b342a7a02387bc09baeec9ddd5c2bdcd85eedd2f141274718b725977023
---

BA/PM, subtask gf-plan68, 2026-11-30. Two follow-up tickets were cut, both in Ready (DoR PASS). Ready is now 6/8.

Files changed:
- memory-bank/plans/tickets/CAP-101.md (new);
- memory-bank/plans/tickets/CAP-102.md (new);
- memory-bank/plans/board.md (two Ready rows, and Ready WIP 4/8 -> 6/8).

Nothing was committed. No ADR, CAP-094, CAP-099 or CAP-100 file was edited.

## CAP-101: src/core lint, type-wrapped keys and toLocaleTimeString (ADR-0002 gf-arch66). P2, S, EPIC-001, NFR-01
- **Value.** It closes CAP-100 QE G1 and G2 and Security/NFR G2b (note 70b4d4ed, on QE note f5945d77). It also adds `toLocaleTimeString` to the locale ban (Architect note 0a4fb45b). G3 stays A1.
- **Scope.** eslint.config.js only:
  - one coreSyntax entry, with the selector and message verbatim from ADR-0002 gf-arch66, after gf-arch63 entry 2 (last entry), with an optional comment line;
  - `"toLocaleTimeString"` after `"toLocaleDateString"` in the coreProperties locale array, with the message unchanged;
  - one new test/lint file on the CAP-100 harness.

  No src change and no existing-test change.
- **Acceptance.** The seven core places are book, positions, the src/core root, context .mts, artifacts .cts, codes.ts and model.
  - C1: 43 refused texts by the seven core places. That is the Architect's 37 (G1 12, G2 10, G2b 11, the 4 intended refusals) plus the 6 extra forms, 301 cases. Each gives exactly 1 gf-arch66 message, asserted in full text.
  - C2: 3 plain `toLocaleTimeString` texts by 7 places, 21 cases. Each gives exactly 1 `no-restricted-properties` message. The full text is `'toLocaleTimeString' is restricted from being used. Locale-dependent; use byCodeUnit or explicit formatting (ADR-0002).`
  - C3: the 46 texts at src/cli give 0.
  - C4: the intended refusals stay pinned in the C1 table.
  - C5: 26 controls by 8 places, 208 cases, give 0. The 26 are the Architect's 20 controls plus the six G3 forms. The brief said 21; the Architect note lists 20 plus 6, and all 26 were measured clean.
  - C6: red first.
  - C7: the config diff (below).
  - C8: empty src diff, no existing test change, gates, 0 skipped.
- **Measured (one bounded lint probe).**
  - Setup: a scratch worktree of local main 3b1fe93, with this checkout's node_modules, under `timeout 300` and `--max-old-space-size=4096`. The probe used lintText with disableTypeChecked, on ESLint 10.16.0, typescript-eslint 8.74.0 and Node v26.12.1. There were 0 fatal messages. The worktree is removed.
  - Unchanged config: C1 gives 0 policy messages in 301 of 301 cases, C2 0 in 21 of 21, C3 46 of 46 clean and C5 208 of 208 clean. So the red run is 322 failing and 254 passing, of 576.
  - Candidate config: 576 of 576.
- **The config diff is not additions only.** The brief asked for additions only, but that is not possible as worded. Adding a fourth name edits the one-line locale array, and Prettier reflows it (measured: 7 lines removed and 10 added). The entry itself is pure additions (7 lines, comment included). C7 therefore allows exactly one removing hunk, the locale array, and checks it with a normalized comparison. Strip all whitespace and drop every comma before `]`, `)` or `}`. The new text must then equal the old text plus exactly `,"toLocaleTimeString"` and the entry.
- **Deadline.** Before EPIC-001 closes, or before the first type-wrapped computed key or `toLocaleTimeString` in src/core. The interim review grep from the Architect note is in the ticket.
- **Dependencies.** CAP-096, CAP-098 and CAP-100 are on local main 3b1fe93. There is no merge-order constraint: the Architect's type-aware `eslint src` gives 0 on the src of 3b1fe93 and of CAP-094, CAP-097, CAP-099 and CAP-010.

## CAP-102: skip guard name-pattern rule and cross-leg test total (CAP-099 R-2, R-3). P2, M, EPIC-001
- **Value.** It closes Security/NFR G6 and QE G6 (`-t .` hides a run-time computed skip; Security probe R2) and QE G2 (tests that never register). Both are LOW and accepted with this follow-up (Security note fe3a2acf, QE note 38a854e3).
- **Scope.**
  - R-2: when the only filter is `-t`, the reporter also counts skipped or todo tests whose name the pattern matches, in any mode.
  - R-3a: mechanism A is a CI check that all 5 legs report the same registered-test total. The static fallback 8B is allowed only with a recorded reason.
  - R-3b: a static refusal of a literal empty `.each([])` and of a `describe` with no function.
- **Why R-3b.** A uniformly empty registration is the same on every leg, so the cross-leg total cannot see it. QE G2 names `it.each([])` explicitly.
- **Residual.** A non-literal list that is empty on every leg is not caught. Security/NFR rates it.
- **Acceptance.** There are 12 criteria plus 8B. Each fixes an outcome and leaves the mechanism to the Tech Lead:
  - `-t .` with a computed skip exits non-zero and lists the test;
  - name-matched static skips, todos and nested tests count;
  - a left-out `beta` under `-t alpha` does not count;
  - the existing CAP-099 tests pass unedited;
  - each leg records its total with the guard still on (`CI=true` child run);
  - the comparison fails closed on a differing, missing or unparseable record, or the wrong leg count;
  - a local end-to-end case: an env-conditioned registration gives differing totals, and the comparison goes red;
  - a ci.yml pin test: the comparison job depends on the matrix, 5 legs, steps unchanged, new actions SHA-pinned, `contents: read`, `timeout-minutes` 5 or less;
  - the first CI run gives equal totals on all 5 legs (`UNKNOWN - verify`);
  - R-3b planted cases and negatives, with 0 hits at head;
  - additions only to existing tests. No existing `expect` line changes; any such change needs the owner's sign-off by name;
  - gates with 0 skipped, and red first.
- **Dependencies.** CAP-099 (Ready for UAT, head 171d76b). The ticket is in Ready but is not pulled until CAP-099 is on local main. ADR-0016 is unchanged in its matrix. If the added job needs an ADR amendment, the Tech Lead routes it to the Architect.
- **Open, not blocking (`UNKNOWN - verify`).**
  - which name string vitest 5.1.2 matches `-t` against;
  - equal totals on all 5 legs, until the first CI run;
  - whether the artifact actions need a permission beyond `contents: read`.
- No probe was run for CAP-102. Its facts come from the Security/NFR and QE probes.

## Board
- Both rows are under Ready, owner BA/PM, since 2026-11-30.
- Row lengths are 145 and 142 characters (budget 160).
- Ready WIP 6/8 (limit 8).
