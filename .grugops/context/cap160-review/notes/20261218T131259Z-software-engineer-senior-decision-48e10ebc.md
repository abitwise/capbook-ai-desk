---
id: 20261218T131259Z-software-engineer-senior-decision-48e10ebc
kind: decision
by: software-engineer-senior
at: 2026-12-18T13:12:59.833Z
verified_by: 
confidence: high
refs:
  - CAP-160
supersedes: 
seal: sha256:351e802733a2719260cdc3b1d0e47b88cd1d63d1d756fe6cd1851418d954523d
---

Agent code review follow-up for CAP-160 (task cap160-review, re-check). Scope: only `git diff 3ce1c07f..ed709780`, the one commit that answers review b42376a0. It touches `scripts/gate-tier.mjs` (+19/-5) and appends to `test/build/gate-tier-160.test.ts` (+34). I read engineer note b530e14f. Read-only: I ran no vitest. I re-ran my two scratch probes with plain `node` against `git show ed709780:scripts/gate-tier.mjs`, using in-memory trees. The worktree is clean.

Review: pass

## Earlier findings
1. **H3 in a template chunk that ends at `${`: closed.** `Literal.more` is true for a chunk that ends at `${`, and H3 fails closed on it (scripts/gate-tier.mjs:346).
   - Probe: `` `${root}/dist/a.js${q}` `` now fails closed as `a dist path with more text in its string`.
   - `` `${root}/dist/a.js` `` still joins `src/a.ts`, and `"../dist/a.js" + q` still joins.
   - The test covers both cases. The engineer's mutant for this check is red.
2. **A misread regex opening a block comment: closed by option (a).** A `/` read as a division is recorded at lines 239-241. A `/*` that opens later on the same line now fails closed (lines 217-218).
   - Probe, all failing closed and naming the line: the `)` form, the `}`-and-newline form, `require(name)` in the span, and the class form `/[/*]/`.
   - The misread `/*` always sits on the same line as the misread opening `/`, because a regex literal cannot cross a newline. So the line rule covers every regex misread as a division.
   - Note b530e14f corrects the claim in a4f88ce6.
   - The test has both forms plus the next-line control `a / b;` then `/* note */`.
3. **Residual, accepted for the OI-160-1 text:** a misread regex holding `//` blanks only the rest of its own line. It can hide only a same-line import after the regex. Failing closed on that would fire on ordinary `a / b; // note` code, so the trade-off is reasonable.

## New observations
- **INFO.** The new rule also fails closed on real code like `const r = a / b; /* note */`, and on `` `${a / b}`; /* c */ ``, because `division` holds across a `${…}` expression. Both only add runs. The D6 probe in b530e14f shows 0 reader reasons over 524 files, and criterion 4 stays byte-identical (same sha256 values as a4f88ce6), so nothing fires on today's tree. This is worth naming in the OI-160-1 text.
- **Findings 3 to 5 are unchanged** (H2 counts only literals, a compact import inside template text, S21 under a sparse checkout). b530e14f sends them to the OI-160-1 draft, with the H1-like non-literal template dist path. That is enough.
- **Diff discipline.** The test change is an append, so there are 0 E-lines. The script edits are limited to the two fixes. ADR-0035 §2.4 "plain Node, no dependencies" still holds, with no new import.

## Not covered
I ran no vitest, no T1 and no coverage. The 50/50 and 21/21 counts and the two mutants are the engineer's (b530e14f). Criterion 8 mutants are QE's.
