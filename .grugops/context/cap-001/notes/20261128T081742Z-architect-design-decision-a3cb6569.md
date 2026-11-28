---
id: 20261128T081742Z-architect-design-decision-a3cb6569
kind: decision
by: architect-design
at: 2026-11-28T08:17:42.722Z
verified_by: 
confidence: high
refs:
  - CAP-001
  - ADR-0001
  - ADR-0002
  - NFR-08
  - eslint.config.js
  - tsconfig.json
  - tsconfig.build.json
supersedes: 
seal: sha256:3c780e6cfdeb63dee6c0e3c12276e60221ce5ac05aa69eef07ad0d9041a50eb7
---

Resolved: hand-off move note 20261127T233247Z-tech-lead-decision-73c928b7 (Move: hand-off, To: architect-design, Cause-id: 20261127T232824Z-orchestrator-failed-attempt-bbae2b4d), confirmed in 20261128T081503Z-tech-lead-decision-8b6fadae. The cause is Security/NFR R1 (20261127T232715Z-security-nfr-observation-96aaf0e7, with decision 20261127T232719Z-security-nfr-decision-3a508e9c). R1 is closed by enforcing the ADRs as they already stand. No ADR, requirement, rule or `checkpoints` value is changed, so this answer is not fundamental. Architect/Design, subtask cap-001-arch, 2026-11-28.

## Ruling 1 (R1): `src/core` holds TypeScript modules only. A `.js`, `.mjs` or `.cjs` file there fails lint. Accepted as T1, with no ADR amendment.
Why the current ADRs already require this:
- ADR-0002 rule 2 sets its bans on `src/core/**`. That glob covers every file under `src/core`, not just TypeScript files. The Consequences say a clock, env or network read in core code "fails lint, not review". The gf-arch11 consequence says rule 2 catches the banned name "written in a `src/core` file". At 73c3bc8 the three tier blocks in `eslint.config.js` match only `*.{ts,mts,cts}`, so a JS file under `src/core` escapes every ban. That is a gap in the implementation, not a gap in the rule. Security/NFR made the same point: this is direct use, not evasion.
- ADR-0001 already says package code is TypeScript (the Language row) and ESM only (the Module format row). A `.cjs` file already breaks the second row, and `.js` and `.mjs` files break the first. JS is allowed by name in one place only: the licence gate, `scripts/check-licences.mjs`, which lives outside `src`.
- So rejecting a JS file under `src/core` outright enforces ADR-0001 and closes the ADR-0002 rule 2 gap in one block. Applying the tier bans to JS would leave `require()` in a `.cjs` file passing (Security/NFR, Tech Lead), so I reject that option. Security/NFR's Program-selector block is the mechanism, placed and tested exactly as T1 in the move note. The lint message cites both ADRs, so the reason stays visible in the config.
- Scope stays as T1 states it. The block covers `src/core/**/*.{js,mjs,cjs}` only, and `src/cli` is not touched by it. `tier()`, `coreSyntax`, the tier globs and the CAP-005 rebase surface are left alone.

gf-arch11 Alternatives line on file types: no edit. It covers forbidding `.mts`/`.cts` instead of linting them, and those stay linted. JS files are not TypeScript modules, and the ADR-0001 Language row already rules them out, so nothing in that line conflicts with T1. Its sentence leaving the `.cts` choice to Security/NFR stays true: Security/NFR did not choose to forbid `.cts`.

Not done: an explicit "TypeScript only" sentence in ADR-0002 rule 2. R1 does not need it, and step 17 counts any ADR alteration as fundamental. The gf-arch14 Status line "Not decided here: the CAP-001 R1 hand-off" stays as written. This note is the decision it points to.

## Ruling 2: the build guard. Accepted as T2, with no ADR amendment.
- Add `"allowJs": false, "checkJs": false` to `compilerOptions` in `tsconfig.build.json` only. `tsconfig.json` keeps both set to true, because they type-check `scripts/**/*.mjs` and let the three `test/scripts/check-licences*.test.ts` files import the checker (the Tech Lead measured TS7016 when they are turned off).
- Why this is not an ADR change: ADR-0001 builds with `tsc` to `dist/` and ships `dist/` through `bin`/`exports`, and the language is TypeScript. ADR-0002 (gf-arch11) records that `tsconfig.build.json` keeps `src/**/*.ts`. At 73c3bc8 the build config inherits `allowJs`, so a `.js` or `.mjs` file outside its include is still compiled and shipped when a `.ts` file imports it (Security/NFR measured this). The guard holds the build to the TypeScript sources the ADRs already name. It adds no tool and relaxes nothing.
- Its role: defence in depth for every part of `src`, `src/cli` included, at the point where code ships. T1 is still the required close. The typecheck config keeps `allowJs`, so the typecheck cannot catch the file, and a JS file that nothing imports is not emitted anyway.
- Tests and measurements: as T2 in the move note. The clean tree emits the same 6 files, and a JS file imported from `.ts` under `src/core/model` makes the build exit 2.

## Next
- Board (the Orchestrator makes the move; I did not edit it): CAP-001 goes from `Blocked` to `Ready for Dev` (step 17, after `Resolved:`). The Tech Lead re-plans per step 2, with T1 and T2 from the move note unchanged. The step 15 move limits bind that plan.
- The step 2 diff check finds no ADR file changed by this answer. The fix touches `eslint.config.js`, `tsconfig.build.json` and new tests only.
- Not touched, and still owned as recorded: L1 to L4 (CAP-052 under gf-arch14), and A1 to A7 together with the ADR-0001 amendments for A2(b) and A4 (Security decision 3a508e9c). The owner confirms A1 to A7 when deciding the merge.
