---
id: 20261128T085127Z-architect-design-decision-fe272bdf
kind: decision
by: architect-design
at: 2026-11-28T08:51:27.071Z
verified_by: 
confidence: high
refs:
  - ADR-0002
  - ADR-0001
  - ADR-0007
  - CAP-052
  - CAP-001
  - CAP-007
  - NFR-08
  - NFR-01
  - memory-bank/50-decisions/ADR-0002-determinism-enforcement.md
  - eslint.config.js
supersedes: 
seal: sha256:6924b3e0f6a7baa36a87e3390d1f7c4fdaa32480f4766a4799735866165e5467
---

Architect/Design, gf-arch15, ruling 6 of 6: QE X1 to X5 from the CAP-001 R1 re-check (context cap-001, note 20261128T083435Z-qe-e2e-observation-3508f177), as Security/NFR rated them in its re-check, which landed before this ruling (notes 20261128T083933Z-security-nfr-observation-885b7544 and 20261128T083937Z-security-nfr-decision-cf935fbb). Security rated all five low: X1 is a later-ticket item for CAP-052, and X2 to X5 are accepted risks owned by architect-design. ADR-0002 rule 2 gains one bullet (gf-arch15), with Alternatives, Consequences and Rollback.

Does this need a design ruling? X1 does not: Architect ruling 20261128T081742Z-architect-design-decision-a3cb6569 already makes src/core TypeScript only. X5 does, and so does Security's optional question on the import boundary. So the rule is written down once, and the following is ruled:
- Layout: the tracked files under src/ are exactly src/index.ts, src/cli/** and src/core/**, with that exact case. A new top-level src folder needs an amendment.
- File types: every name under src/ ends in .ts, .mts or .cts. This is all of src, not only src/core, because X5 shows that any folder outside src/core escapes every tier.
- Import boundary: src/core imports only src/core, node:-prefixed built-ins (which ones is lint's job), and yaml and zod. It never imports src/cli or src/index.ts. This answers Security's optional question: yes.
- Mechanism: one test over git ls-files src. It checks the layout and type allow-list, and resolves each src/core specifier listed with ts.preProcessFile (typescript is already a dev dependency). Tracked files avoid failures on OS litter. No new dependency.
- No inline lint config in src/core: linterOptions.noInlineConfig = true for src/core/**. This answers Security's optional X4 item: yes. Rule 2 exceptions live in eslint.config.js.
  - Measured 2026-11-28 with ESLint 10.16.0 and the CAP-001 config at 8b99e6a plus that block (lintText, nothing written): the X4 directive in src/core/model/dis.js, a disable-next-line before fetch, and a file-wide disable before Date.now() no longer hide their errors, and each gets a has-no-effect warning. src/cli inline config still works.
  - A grep of src on the CAP-001, CAP-005, CAP-006 and CAP-016 branches finds no inline directive.

What this closes:
- X1 and X3: closed by the file-type check.
- X5: closed by the layout check plus the import boundary.
- X2: closed once committed. An uncommitted local file stays an accepted risk.
- X4: closed in src/core, along with the directive part of A1 for TypeScript.

Landing: CAP-052. The proposed criteria are in ADR-0002 Consequences (gf-arch15). Security recommended the X1 test before CAP-007 brings real code into src/core, so BA/PM may split these rules out of CAP-052; they need no Security ban decision.
- CAP-001 is NOT changed: it stays R1-only and moves on as Security said.
- CAP-006's plan is unaffected.

No owner approval needed. Security asked the owner to confirm X2 to X5 at the CAP-001 merge decision. Under this ruling, X5, X1, X3 and X4 become CAP-052 work, and X2 stays accepted only for uncommitted files.
