---
id: 20261218T131633Z-architect-design-decision-d03710cb
kind: decision
by: architect-design
at: 2026-12-18T13:16:33.555Z
verified_by: 
confidence: high
refs:
  - CAP-166
  - S166-1
  - S166-2
  - S166-3
  - S166-4
  - ADR-0032
  - b8ed66c1
supersedes: 
seal: sha256:9381885efd69c767842f0f6da732a049d4a969a57c92c28ac4bc7c8efe0b062a
---

# CAP-166 Security residuals S166-1 to S166-4: rulings (cap166-arch2)

I read Security note b8ed66c1, `src/core/context/pack.ts` and `src/core/packs/show.ts` at 8adb701f (worktree /tmp/capdesk-cap166, read-only), ADR-0032 decisions 1, 3, 6 and 7, ADR-0008 "Pack shape" and ADR-0002 rule 4. Probe: /tmp/claude-1000/s/504679386370/scratchpad/cap166-arch2/eq.mjs (temporary folder).

## Summary
| Item | Ruling | Changes accepted ADR text? | Before CAP-166 merges? |
|---|---|---|---|
| S166-1 | Fix in CAP-166 | No. An added bullet to decision 6 only. | Yes |
| S166-2 | Fix in CAP-166, as Security proposes | No. Code only. | Yes |
| S166-4 | Fix in CAP-166 | No. An added sentence to decision 6 only. | Recommended. Otherwise accepted as residual until CAP-027. |
| S166-3 | I agree it stays a residual for this merge. It is not part of CAP-165. A narrower line rule is drafted below for the owner. | Yes. It narrows the decision 6 "Lines" sentence, so the owner must sign. | No. The trigger is before CAP-027 merges. |

## S166-1: check the marker's id and layer inside `sectionText`
- **This is covered by the accepted text.**
  - The id: decision 3's guard already refuses "a section id ... outside its form", and decision 2 fixes that form as `[a-z][a-z0-9-]{0,47}`.
  - The layer: ADR-0008 "Pack shape" fixes the marker as `layer=<standing|situation|memory|task>`. A layer outside those four names gives a pack outside an accepted shape.
  - Decision 6 says the engine checks each section "before it is placed or shown", and `show` shows a section.
  - So no accepted sentence changes, and no owner is needed. I added one bullet to decision 6 for traceability (draft below).
- **The rule.** `sectionText` refuses the section when `section.id` does not match `^[a-z][a-z0-9-]{0,47}$` (`SECTION_ID`), or when `section.layer` is not exactly one of `standing`, `situation`, `memory` or `task`.
- **The error.** It is the same guard error, `brokenRules()`: one `INTERNAL_ERROR`, exit 1, with the fixed message and nothing printed or written.
- **The order.** This check is the first thing `sectionText` does, before any part renders.
  - So a faulty id or layer gives the guard whether or not a part would have failed to read. This matches `buildPack`, where `sectionsFit` checks the id before any render.
  - The heading and body checks stay where they are, after the parts render.
  - `sectionsFit` keeps its own id check (uniqueness, kind and `<arg>`).
  - In `show`, the guard still comes before the hash compare, so before `REF_NOT_FOUND`.
- **Tests.**
  - `context`, with and without `--run`: one case for an id holding LF, `## Omitted` and `<!--`, and one for an id of 49 characters. One case for a layer holding LF and `## Omitted`, and one for the layer `standingx`. Each case uses a required section and an omitted one.
  - `show` for a record whose resolved section has a bad id, and one with a bad layer: the guard error, no section printed. This is probe p2 C.
  - A bad layer together with a part whose render fails: the guard error, not the read fault.
- **ADR-0032 decision 6, added bullet (draft).** "(cap166-arch2) **Marker.** The section's id matches `[a-z][a-z0-9-]{0,47}` (decision 2) and its layer is one of `standing`, `situation`, `memory`, `task` (ADR-0008 "Pack shape"). They are checked first, before any part renders."

## S166-2: a plain line scan instead of the per-fence RegExp
- **Confirmed.** Decision 6 "Fences" already states the close rule. This is an implementation fix with no ADR text change.
- **The scan.** A line closes an open fence of n backticks exactly when:
  - it starts with 0 to 3 U+0020 characters;
  - then a run of at least n U+0060 characters;
  - then only U+0020 or U+0009 characters to the end of the line.

  The scan uses no RegExp built from n. `FENCE_OPEN` stays as it is: it is a literal with `{3,}`, and Security measured a 4M-backtick opener at 0.26 s.
- **Equivalence check.** My reference scan (eq.mjs) matched the 8adb701f RegExp on all 8,062,156 lines of length 0 to 8. The lines used the characters space, backtick, tab, `a`, U+00A0 and `~`, for n = 3 to 6, with 0 differences. It accepts a 6,000,000-backtick close for n = 6,000,000 and refuses it for n = 6,000,001.
- **What must be tested.**
  1. **Same accepted set.** A table test of the close predicate, each case against the expected value:
     - 0, 3 and 4 leading spaces;
     - a tab before the backticks (refused);
     - n-1, n and n+1 backticks;
     - trailing spaces and tabs (accepted);
     - a trailing letter, a trailing U+00A0, and a backtick, space, backtick line (all refused);
     - the empty line.

     Add a seeded property test that compares the scan with the old RegExp for n from 3 to 8 on random short lines over that alphabet.
  2. **No throw on a valid pack.** `mdFence` around text that holds a run of 6,000,000 backticks (above the measured 5.59 M threshold), as a required section:
     - `context` exits 0;
     - its bytes and id equal those of the engine without the check (an extension of criterion 3);
     - stderr has no `stack:` line.

     The same run with `show` for that section as a non-required one.
  3. **An unclosed fence still fails.** The same 6 M opener with no close gives the guard error, not a throw.
  4. **NFR-15.** The 16 MiB worst shapes from Security's p3 stay within Security's measured band. This is a check, not a pinned timing.

## S166-3: non-ASCII blank at a line start
- **I agree it is a residual for this merge.**
  - The line rule as accepted ("not ASCII white space or punctuation") is what CAP-166 must build, and it builds it.
  - CommonMark reads none of these lines as structure (0 in the fuzz).
  - The control is unchanged: the builder hostile-value tests (decision 6, last bullet).
  - Add these to the CAP-027, CAP-028 and CAP-029 hostile sets:
    - a value starting with U+00A0, then `## Omitted`;
    - a value starting with U+3000, then a section marker;
    - a value starting with U+034F, then `## Omitted`.
- **It does not belong in CAP-165.**
  - CAP-165 decides which characters the output escape set holds (ADR-0002 rule 4). That changes stored bytes everywhere and has a cost after the first real book.
  - S166-3 is about where a line may start in a pack (ADR-0032 decision 6). Escaping U+00A0 or U+3000 everywhere would change ordinary text.
  - CAP-165's Security comment 29656753 already keeps ordinary and non-breaking spaces outside every option.
  - The fix belongs in the line rule, which would also close CAP-165's still-unescaped blanks (U+034F, U+3164, U+2800, the variation selectors) at a line start, whatever the owner answers there.
- **The narrower rule (draft, owner item).** The reader of a pack is a model reading the raw file, not a CommonMark renderer, so a blank-prefixed `## Omitted` may well read as a heading. A positive first character closes the whole class with a fixed set (NFR-01) and no Unicode property class. In decision 6 "Lines", the text "starts, after at most one `- `, with a character that is not ASCII white space or punctuation and does not begin an ordered-list marker" would become "starts, after at most one `- `, with an ASCII letter or digit that does not begin an ordered-list marker".
  - This would change the accepted decision 6 sentence. Under the owner's delegation (ADR-0032 Status: accepted decision text is not changed without the owner), it needs the owner's signature, even though nothing on `main` would be narrowed.
  - **Checked against the current text:**
    - every non-empty body line of CAP-030's 7 golden files (not `| `) starts, after an optional `- `, with an ASCII letter or digit, so all 7 stay accepted;
    - so do the engine's "Not available: ..." lines and criterion 3's cases (`- Drift: -3.46`, labels and tables);
    - it refuses lines starting with U+00A0, U+3000, U+034F, `É`, `#` or a space.
  - **Cost.** A book value at a line start must be labelled or fenced. Decision 6 already requires that in practice, because `mdInline` output that starts with `\` is refused.
  - **Code.** The last class of `LINE` becomes `[A-Za-z0-9]`.
  - **Tests.** Add those 3 starts to criterion 1, and the 7 golden bodies stay accepted.
- **The trigger.** The owner answers before CAP-027 merges, because after the first builder lands the narrowing would also change shipped behaviour.
  - **If the owner signs before CAP-166 is reworked**, it goes into CAP-166 with an ADR amendment marked "(cap166-arch2, owner-signed <date>)".
  - **If the owner signs later**, BA/PM cuts a size-XS ticket that merges before CAP-027.
  - **If the owner declines**, the residual is accepted by name, with the builder hostile tests as the control.

## S166-4: a lone surrogate
- **In CAP-166.** `sectionText` is being reopened anyway. Decision 6 already says it "enforces ADR-0002 rule 4 for packs", and rule 4 says "Output is UTF-8". A lone surrogate has no UTF-8 form, which is why `sha256` throws. No accepted sentence changes.
- **The rule.** After the parts render, `sectionText` refuses with the guard error when `!body.isWellFormed()`. It is checked together with `RAW`, before the line scan. The heading, id and layer are ASCII by their forms.
- **Tests.**
  - A body holding a lone U+D800, for `context` with and without `--run`: one guard error with no `stack:` line, the book unchanged.
  - The same for `show`.
- **Out of scope.** A builder that throws still gives a stack trace. That half of S26-7 stays INFO, as cd250c6c scored it.
- If the Orchestrator keeps CAP-166 to S166-1 and S166-2 only, S166-4 can be accepted as residual, with the trigger "before CAP-027 merges".
- **ADR-0032 decision 6, added sentence in "Characters" (draft).** "(cap166-arch2) The body is well-formed Unicode text, with no lone surrogate, so it has the UTF-8 form ADR-0002 rule 4 requires."

## Routing
1. The Architect applies the two additive decision 6 drafts (Marker; the Characters sentence). They are not owner items: they change no accepted sentence.
2. The senior engineer fixes S166-1, S166-2 and S166-4 on `grugops/ticket-to-pr-CAP-166` with the tests above. Then the branch goes back to QE, review and a Security re-check of p2, p4 and p5.
3. The owner is asked about the S166-3 line rule. The CAP-027, CAP-028 and CAP-029 hostile sets gain the 3 values whatever the answer. BA/PM adds them to those tickets' test notes.
4. CAP-165 is unchanged.
