---
id: 20261129T211055Z-architect-design-decision-5f49d01c
kind: decision
by: architect-design
at: 2026-11-29T21:10:55.338Z
verified_by: 
confidence: high
refs:
  - ADR-0001
  - CAP-075
supersedes: 
seal: sha256:77807c338c15424c2c9ecd5873e7b9cda038fa56427549f1363e9d71f1ed8e04
---

# gf-arch47: ADR-0001 aliases row, two correction lines for CAP-075 (key-anchor pass, whole-parse RangeError guard)

Answers §3 of the CAP-075 Tech Lead amendment (context `cap-075`, note 20261129T210829Z-tech-lead-decision-ee180d2d) on QE gaps 5 and 6 (note 20261129T202127Z-qe-e2e-observation-fbd8d28a). Only `memory-bank/50-decisions/ADR-0001-toolchain.md` was edited: one Status paragraph "Amended 2026-11-29 (Architect/Design, subtask gf-arch47)" and two lines in the "YAML aliases (gf-arch42)" row, each marked "(gf-arch47, correction)".

## Decision
1. **Key-anchor exception** (right after "An anchor with no alias is accepted: it expands nothing, and `stringifyBook` writes none."). An anchor is refused when it sits on a node strictly inside a map key that is a list or map, and yaml's writer rejects its name (`anchorIsValid`, `doc/anchors.js`, `/[\x00-\x19\s,[\]{}]/`; in practice whitespace or a control character, because `,[]{}` already stop the lexer).
   - Reason: **unchanged** from the Tech Lead's text. It is exactly `an anchor name in a map key holds whitespace or a control character`. The tests' `REASON` constant stays as prototyped.
   - Line: the anchored node's line. No anchor text in any message.
   - Order: a fourth pass, after the alias pass and before any value is built. A tag or merge key comes first, then a surrogate, then an alias.
   - Stays accepted: an anchor on the key node itself, and an anchor anywhere outside a collection key. yaml never checks those.
   - Callers map it as they map an alias refusal (the codes already in the row).
2. **Whole-parse guard.** The gf-arch42 sentence "Whether the value-building step keeps a guard is the Tech Lead's call" is struck. It is marked gf-arch42 in the row, but the task called it the gf-arch43 wording; it is the same sentence. In its place: `parseBook` catches only a `RangeError`, from anywhere in the parse (yaml's parser, compose, the visit passes and `toJS`), and refuses it with `the file is not valid YAML` and no line. Any other error propagates.

## Within the rules, not an owner rule change
- Line 1: main a5ee32c refused every such file under its old catch-all (QE fbd8d28a §2). The Tech Lead's fuzz found 3,352 of 3,352 key-anchor refusals also refused at a5ee32c, with 0 over-refusals against raw yaml `toJS`. So no file main accepts is refused, and the accepted set returns to main's. The aliases row lists the fixed reasons, so placing a new one is the Architect's call.
- Line 2: criterion 7 and NFR-10 already require a refusal, not an exception, for a file nested too deep. The reason is `parseBook`'s existing generic text. No caller code, message or result variant changes.

## Not decided here: K1/K2
- The owner's open question K1/K2 would supersede the key-anchor pass. K1 refuses a map key that is a list or map. K2 is K1 plus refusing two keys equal once turned into text. If either is approved, the K1 pass runs first, the anchor pass becomes unreachable, and the ticket that builds K1 removes it. The row says this.
- Context for K1, recorded in the row (Tech Lead note ee180d2d, gap 7): keys nested inside keys make yaml's `toJS` far worse than linear. `"? ".repeat(800) + "x\n: 1\n"` is about 1.6 KB, takes 86 s, and is accepted. The same holds at a5ee32c. No NFR sets a CPU-time bound. Only K1 would close it.

## Rejected
- Refusing a rejected anchor name everywhere. It is simpler to state, but it refuses `a: &a<NBSP>b x`, which parses on main. That would be an owner rule change.
- Treating any error from `toJS` as a refusal: that is the catch-all that note 38d5c3a4 rejected.

## Impact
- No new NFR. NFR-10 and NFR-14 are served by the lines above.
- Tests: the Tech Lead's E1 to E6 and F1 to F4 check against these lines as written.
- No commit made. Tickets, board, queue and code untouched.
