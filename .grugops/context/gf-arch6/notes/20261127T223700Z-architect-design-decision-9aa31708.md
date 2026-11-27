---
id: 20261127T223700Z-architect-design-decision-9aa31708
kind: decision
by: architect-design
at: 2026-11-27T22:37:00.124Z
verified_by: 
confidence: high
refs:
  - ADR-0002
  - memory-bank/50-decisions/ADR-0002-determinism-enforcement.md
  - ADR-0001
  - ADR-0018
  - CAP-001
  - CAP-005
  - NFR-01
  - eslint.config.js
supersedes: 
seal: sha256:6cd85183ca2b37f5d788c508a76df481a5ab7ffa2bdbb4583643b20db5ba5aa4
---

ADR-0002 amended (gf-arch6), on the CAP-001 engineer's extras (cap-001 note 20261127T222626Z-software-engineer-decision-0e453cbe).

1. RATIFIED: the src/core/model Math ban is a class, every Math function ECMA-262 calls "implementation-approximated".
   - The CAP-001 additions expm1, log1p, cbrt and hypot stay. Verified against the ECMA-262 draft at tc39.es (read 2026-11-27): each one's final step is "Return an implementation-approximated Number value".
   - Trimming them would leave an accidental hole.
2. CORRECTED RECORD: the same draft specifies Math.sqrt exactly ("Return 𝔽(the square root of ℝ(n))"), so ADR-0002's stated reason for that ban was wrong.
   - The ban is kept as a conservative M0 choice, because no M0 computation needs it.
   - Which edition the Node 24.11 floor implements was not checked (UNKNOWN - verify).
   - Lifting the ban needs an amendment and a green determinism test.
3. NOT BANNED, because they are exactly specified: fround, f16round, imul, clz32 and sumPrecise. Their availability on Node 24.11 was not checked (UNKNOWN - verify), and no M0 code needs them.
4. NEW RULE, a hole in the original. `**` and `**=` on numbers are Number::exponentiate, which is implementation-approximated, the same as Math.pow. They are now banned in src/core/model with no-restricted-syntax.
   - The exception is src/core/model/decimal.ts, which needs exact BigInt `**` for scaling. The built-in rule cannot see types. Review and the ADR-0018 property test cover that one file.
   - The model tier's no-restricted-syntax must re-include the src/core selectors, because flat config replaces options.
   - Lands with CAP-005 (it creates decimal.ts), or earlier as a CAP-001 review fix.
5. RATIFIED: the CAP-001 floor additions are within rule 1. They are the bare-name module twins, the randomUUID/randomBytes/randomInt named imports and the crypto.randomInt property, and the env/argv/cwd named imports from node:process.
6. CORRECTED: the lint ignore of all of `tools/` is narrowed to `tools/grugops/`. That is the grugops kit tooling, installer-copied, with its own LICENSE; it is not capdesk code and fails @eslint/js recommended. Any future capdesk script under tools/ is still linted. The one-line eslint.config.js change belongs to the CAP-001 review. The CAP-001 ticket is not edited here.

Tickets: CAP-001 (review fix: ignore path, optionally the `**` rule), CAP-005 (`**` rule with the decimal.ts exception).

NFR-01: strengthened, no target change. No new NFR.
