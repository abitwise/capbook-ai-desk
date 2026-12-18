---
id: 20261218T214829Z-orchestrator-decision-ffad3581
kind: decision
by: orchestrator
at: 2026-12-18T21:48:29.051Z
verified_by: 
confidence: high
refs:
  - CAP-160
  - 6d2ffaf8
  - 7f2b606b
supersedes: 
seal: sha256:1b2a41b415ed92e3d591cc789f828fb6ba00b7c27e3f4c9fade7ea6727957c95
---

Routing: CAP-160, close the misread-slash class in `scripts/gate-tier.mjs` with one general rule.

**Defect.** Architect note 6d2ffaf8 (context `cap160-arch3`) lists nine valid TypeScript forms where the second read misreads a `/` and hides an import on later lines, with no fail-closed reason. The Orchestrator reproduced four at 7f2b606b (`let x` then a regex line, `1. / 2`, `x as Foo<number> / 2`, `this.#in / 2`): the closure is `["src/e.ts"]` without `src/m.ts`; TypeScript parses the first three with 0 errors and sees the import. Trigger: the form, then the criterion 12 import, then a later line with one backtick, for example in a comment. QE's bar (0536a9c1, context `cap160-qe`) counts a hide across lines as a defect.

**Why a general rule.** 06315ca2, 9a885ffa and 391061a7 each closed the forms known at the time, and the next reader found more. Do not add nine special cases. Turn the default round: treat a `/` as understood only in positions the reader can prove, and fail closed on any other `/` that could change how later text is read. The Architect measured that all 37 regex literals in today's closures follow `(`, `&`, `=`, `[`, `,` or `:`. How you build it is your call. "Plain Node with no dependencies" (ADR-0035 §2.4) stays.

**Acceptance.**
- All nine forms either join `m.ts` or fail closed. Each has a test that is red at 7f2b606b.
- Criterion 4 holds byte for byte on today's tree.
- All existing CAP-160 and CAP-154 selector tests pass with no existing line edited.
- Check the reader against TypeScript as an oracle, in scratch only: generate sources that mix slash positions, quotes, backticks and comments, and report how many valid ones hide an import. Aim for 0, and state the number tried. Bound it per AGENTS.md "Safety rules".
- Criterion 7 counts, lint, typecheck and build.

**Stop line.** If no general rule keeps criterion 4, stop and report what it would cost. Do not fall back to a longer list of forms.

**Place.** Worktree /tmp/capdesk-cap160, branch `grugops/ticket-to-pr-CAP-160`, on 7f2b606b. Touch only `scripts/gate-tier.mjs` and `test/build/gate-tier-160.test.ts`. QE is working in /tmp/capdesk-cap160-qe; leave it alone. ADR-0035 and AGENTS.md hold uncommitted Architect text in the main checkout; leave it. No full suite, no heavy file.

**Hand-back.** One note in this context (`cap160-fix4`), written from the main checkout, with the head commit, the rule in plain words so the Architect can match §2.4 to it, and the evidence. Then run `claim.js done cap160-fix4` there. Do not push or merge.
