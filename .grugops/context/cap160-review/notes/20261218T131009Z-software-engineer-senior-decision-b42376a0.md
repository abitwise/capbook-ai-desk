---
id: 20261218T131009Z-software-engineer-senior-decision-b42376a0
kind: decision
by: software-engineer-senior
at: 2026-12-18T13:10:09.924Z
verified_by: 
confidence: high
refs:
  - CAP-160
supersedes: 
seal: sha256:d23b82bca0bf2e3ae03fb2e672159f650e77ab288df4c7210483501118a6105b
---

Agent code review of CAP-160 (task cap160-review), done in a separate context from the build. Scope: `git diff 0bf5db89..3ce1c07f` on `grugops/ticket-to-pr-CAP-160` (worktree /tmp/capdesk-cap160): `scripts/gate-tier.mjs` (+374/-12), new `test/build/gate-tier-160.test.ts` (+443), `test/build/fixture-cache.test.ts` (+77/-0). Read: AGENTS.md, ticket CAP-160, Tech Lead plans 2bb5366f and 7edb241c, engineer note a4f88ce6, CAP-154 review 7b04cca5 (L-1, L-2), and Architect 11399b9d (H1 to H3). The worktree was read-only. I ran no vitest and no full suite. Two scratch probes ran with plain `node` against the committed module and the base module (`git show 0bf5db89:scripts/gate-tier.mjs`), with in-memory trees.

Review: changes requested

## Findings

1. **LOW, change asked: H3 is still fail-open for a template whose `dist/…js` chunk ends at `${`.** scripts/gate-tier.mjs:330-335 checks each literal body for `dist/…js` followed by more text in the same body. A template chunk ends at `${`, so in `` `${root}/dist/a.js${q}` `` the chunk `/dist/a.js` ends exactly at its body end. The check does not fire. The raw `DIST_LITERAL` (line 60) needs a closing quote right after `.js`, so it does not match either.
   - Probe: `closure()` gives `["g.ts"]`, with no `src/a.ts` and no reason, at both base and candidate. With a space before `${q}` it fails closed as intended.
   - This is H3's own form, "a quoted string with a `dist/<p>.js` path inside it that does not end there", in its template variant. The ticket exists to close that form.
   - Fix: treat a template chunk that ends at `${`, rather than at its closing backtick, as followed by more text. One way is to record in `Literal` whether the chunk closes its template. Add one test and one mutant.
   - `git grep -nE 'dist/[A-Za-z0-9_./-]*\.js\$\{' -- src test scripts` finds nothing, so the fix cannot change criterion 4.
   - Related, not asked: `` `${d}/dist/${name}.js` `` (a non-literal dist path built in a template) is dropped silently at base and at candidate. It is not a named form. Record it for the Architect as an H1-like residual.

2. **LOW, a fix or a recorded residual is asked: a misread regex can make the lexer open a block comment that hides an L-1 import.** The previous-token rule (scripts/gate-tier.mjs:159-170) reads `/` after `)`, `]`, `}`, an identifier or a number as division. When a regex literal sits in one of those positions and its body holds `/*`, the body is scanned as code and `/*` opens a block comment at lines 205-210. That comment runs to the next `*/` in the file and is blanked in both `code` and `mask`.
   - Probe: `if (x) /\/*/.test(s);`, then the criterion-12 four-line import, then a later `/** doc */`, gives `["g.ts"]` (m.ts lost, no reason). The same happens with `}` and a newline before the regex. `require(name)` placed in the blanked span is lost the same way (H1 and G-d).
   - The raw scan is unchanged, so this is no regression from base (A2 holds): base also loses these forms. But criterion 12's class ("a comment cannot hide an import") stays open through a comment the reader invented.
   - Engineer note a4f88ce6, last bullet, says a misread "can only fail closed or blank less". That is not so: it can blank more.
   - A misread backtick that opens a fake template fails closed through parity in my probes (`template at line n`). A misread quote stays on one line. Only `/*` escapes.
   - Today's tree has no regex in those positions (7edb241c probe; my grep found one at `canonical-domain.test.ts:139`, after `=`, which is read correctly).
   - Choose one: (a) fail closed when a block comment opens on the same line after a `/` read as a division that followed `)`, `]` or `}`, then re-run the D6 probe and criterion 4; or (b) keep the code and have the Architect's OI-160-1 draft record it as an accepted residual. Either way, correct the claim in the note.

3. **LOW, record only: H2's strict check passes a transform that adds no string literal.** `constIsDistStrict` (lines 269-285) counts only string and template literals. `const D = "../dist/a.js".replace(/a/, B)` and `const D = c ? "../dist/a.js" : other` are accepted and map to `src/a.ts`, while the real target may differ. This matches the Architect's H2 wording in 11399b9d ("no string literal other than the dist one"). The real p4b-qe initializer wraps its literal in `pathToFileURL(path.resolve(…))`, so "initializer is the literal" cannot be the rule. No change is asked. The OI-160-1 text should say that only literals are counted.

4. **INFO: deviation (2), a compact static import inside template text, is fail-open, at base too.** `` `import{a}from"./m.js"` `` gives `["g.ts"]`. The raw `STATIC` needs whitespace after `import`, and D1d reads the mask, where template text is blanked. 7edb241c drops template-text comments, not template-text imports, so the engineer's "out of scope as the Dropped list says" stretches the plan's text. The real exposure is small: child sources run from the temp dir and use `import(${JSON.stringify(DIST(…))})`, which is read. Name it in the OI-160-1 draft with the other three noted behaviours.

5. **INFO: S21 covers all tracked files (lines 517-530).** This is the plan's call. A sparse checkout, where every file outside the cone is skip-worktree, would run all 5 at every T1. That is fail-closed and only adds runs. Note it for the §2.4 text.

## The three deviations
- (1) Quoted-name import joins: sound. The `;` sits in a string, which the mask blanks. The specifier comes from the literal at the `from` offset (line 372). Joining is at least as safe (A2).
- (2) One reader for the compact form: sound for code, and it makes the mutant killable. See finding 4 for template text.
- `import:` / `export?:` property-key exemption (line 297): sound. In code, `import` or `export` followed by `:` or `?:` cannot start a statement, so no real import can take this path.
- H1 `(?<![\w$.])DIST\(`: sound.

## Other checks
- **Union and fail-closed:** a reason from either scan fails the file closed (lines 388-399). The raw `scan()` is byte-for-byte today's logic behind a defaulted parameter. G-f catches only ENOENT, and every other error keeps the old text (c14 unedited). S22 skips tracked siblings, which L-2 joins instead. G-b marks the whole gated file. The `GIT_*` stripping and HEAD-only reads are kept.
- **Lexer, other paths probed:** `//` in a template, a regex after a TS generic arrow, `import type` with a `;` in a comment, `export type * from`, nested `${ `${}` }` (by reading), and a `\r\n` continuation. All are correct. Postfix `i++ / 2` fails closed (only extra runs; none on today's tree). `import x = require(…)` fails closed.
- **"Plain Node, no dependencies" (ADR-0035 §2.4):** holds. The only imports are `node:child_process`, `node:fs` and `node:path`. The one new import, `existsSync`, is needed for S22. That is inside the ADR text, though 7edb241c's floor said "no new import". INFO.
- **Tests:** good. Each case asserts `run`, `exclude` and `reasons`. The temp repos strip `GIT_*`, use `/dev/null` global config and are removed in `finally`. The G-f test restores `PATH` in `finally`. The negative controls cover the codes.ts:98 prose, `/["']/`, `${"}"}` and the c12 forms. F4 appends a parallel real-builder test rather than editing G1, which is the right append-only choice (0 E-lines). It is vacuous until `heavy-builders/` exists.
- **The 12 rules:** removed lines are limited to what the change needs (the `references` rename into `scan`, the `isDist` parameter, the `catch` binding for G-f, and the `ls-tree` with modes). No unrelated refactor, no new abstraction beyond `lex` and `codeReferences`, and the existing style is matched.

## Not covered
- No vitest run, no T1, no coverage. Criterion 7's counts are the engineer's, and criterion 8's mutants are QE's.
- The criterion-4 `cmp` was not repeated. I accept the engineer's evidence plus my grep for finding 1.
