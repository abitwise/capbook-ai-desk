---
id: 20261214T225300Z-architect-design-decision-833b21f7
kind: decision
by: architect-design
at: 2026-12-14T22:53:00.002Z
verified_by: 
confidence: high
refs:
  - CAP-025
  - D-25-7
  - D-25-4
  - ADR-0030
  - ADR-0007
  - ADR-0013
  - ADR-0032
  - CAP-026
  - CAP-045
  - NFR-14
  - NFR-10
  - fa2b8330
  - 5ef965b9
  - memory-bank/plans/tickets/CAP-025.md
supersedes: 
seal: sha256:ef1c61903a45f0bf25734e4592d84614addf9c2beceff00bc6e3a07e2dcfd692
---

# Architect: D-25-7 ruled as option A (the stage 2 empty-value error alone). Amendment drafted for owner signature; nothing applied.

Task cap025-arch (routing note 5ef965b9; question from Tech Lead plan fa2b8330). Read at local HEAD 46bd3e87 (main 3fcb2aba). No test was run. Decision 14 was written without checking the shared stage 2 rule: that was an Architect error in cap025-026-arch, and this note corrects it.

## Facts verified
- src/cli/main.ts:299-311 (strict-parse stage, "Stage 3" in code comments, which docs/commands.md Usage checks calls step 2): every option token with `value === ""` gives one `FLAG_VALUE_INVALID`, `message: "${rawName} needs a non-empty value"`, `field: <name>`, no hint, once per flag name. `checkFlags` runs at :358 in the same stage, and every usage error is returned together (:359-360).
- node 26.14.0 `parseArgs` (strict): `--reason ""` and `--reason=` both give a token with `rawName: "--reason"`, `value: ""`. So the message is fixed text (rawName is always the defined option name under strict parse; NFR-14 holds).
- `--reason "" --reason x` gives `values.reason === "x"`: `checkFlags` sees only the last value. Today stage 2 still refuses it from the tokens.
- src/cli/commands.ts:505 `given(v)` is `typeof v === "string" && v !== ""`. Every existing `checkFlags` (`prices set` :521, `positions import` :617, `run start` :882) guards with it, so an empty value is never reported twice. This is the established pattern.
- docs/commands.md:58 (step 2: "an empty value for any string flag (`FLAG_VALUE_INVALID`)"), :62 (`--approval ""` stays `FLAG_VALUE_INVALID` in stage 2), :67 (`--date ""`, `--date=`). ADR-0007 gf-arch10 boundary bullet (:314): an empty value "stays `FLAG_VALUE_INVALID`". test/cli/approval.test.ts:453 pins `--approval ""` as that one error.
- No test pins the text `needs a non-empty value` (grep of test/ and src/).
- Other free-text flags take the same stage 2 rule with no exemption: CAP-026 `--subject` (ADR-0032 decision 5: step 1 well-formedness check only) and CAP-045 `prices set --correct --reason` (ADR-0015: "required and must be non-empty", met by stage 2 as written).

So criterion 18's empty case (one error, `the reason is empty`, with the hint) cannot happen without changing the shared stage. The Tech Lead's reading is right.

## Recommendation: option A
`--reason ""` and `--reason=` give the stage 2 error alone: exit 2, exactly 1 `FLAG_VALUE_INVALID`, `field: reason`, message `--reason needs a non-empty value`, no hint, book untouched (it is argv-only and comes before `NOT_A_BOOK`). Decision 14 drops its condition 2. `run abandon`'s `checkFlags` guards with `given()`, as every other one does. No change to src/cli/main.ts, `CommandSpec`, docs Usage checks or ADR-0007.

Rationale:
- Consistency: one answer for an empty value of every string flag. `--reason` would otherwise answer `""` two ways across commands (CAP-045's `prices set --reason` vs `run abandon --reason`), and `--approval ""` already set the precedent.
- Error contract: code and field are the same under A and B (`FLAG_VALUE_INVALID`, `reason`); an agent branching on them sees no difference. Only the message and the hint differ.
- Agent ergonomics: the A message names the flag and the fault. The only loss is the hint naming the 1-4096 bound on the empty case; the empty case needs no bound to fix it.
- Decision 14's purpose survives: `""` and `null` never both mean "no reason", because `""` is refused.
- Test churn: criterion 18's empty clause changes its expected message and drops the hint; nothing else. No E-line.
- Future commands: CAP-026 `--subject` and CAP-045 `--reason` need no ruling.

## Option risks
- A: LOW. (1) The empty case gets no bound hint: cosmetic. (2) A `checkFlags` that forgets `given()` would add a second error: criterion 18's "exactly 1 error" catches it. (3) Process: accepted text changes, so the owner signs (below).
- B: MEDIUM. (1) It changes the shared stage 2 contract (`CommandSpec` field, src/cli/main.ts, docs Usage checks step 2, and the "every string flag" wording), with new tests that other commands are unaffected. (2) Correctness hole: with `reason` exempt, `--reason "" --reason x` passes (checkFlags sees only `"x"`), and `--reason x --reason ""` is refused, so the answer depends on order. Closing that gives `checkFlags` the tokens, which is a second contract change. (3) It sets a precedent that every free-text flag (CAP-026 `--subject`, CAP-045 `--reason`) can ask for. (4) It raises the plan's F2/F6 for one message.

## Verbatim amendment text (for the owner to sign; the Architect applies it only after signature)

### ADR-0030, Status: append this paragraph
OLD: (none)
NEW:
> Amended 2026-12-14 (Architect/Design, subtask cap025-arch, context `cap025-arch`; signed by the owner <date>, note <id>). Answers CAP-025 Tech Lead question D-25-7 (note 20261214T224930Z-tech-lead-decision-fa2b8330). Decision 14 drops its empty-reason condition: an empty `--reason` gets the stage 2 empty-value error that every string flag gets (ADR-0007 gf-arch10). Edits are marked "(cap025-arch)".

### ADR-0030 decision 14, the paragraph and list (lines 198-201)
OLD:
> `--reason` is optional. When it is given, a step 1 usage check reads only argv, before the book is opened, as decision 5's `--workflow` check does. It refuses with exit 2 and exactly one error, `FLAG_VALUE_INVALID`, `field: reason`, a fixed message with no argv text, and the hint `give a reason of 1 to 4096 bytes of text, or leave out --reason`. The first condition that holds gives the message:
>   1. not well-formed (`isWellFormed` is false): `the reason holds an unpaired surrogate` (as `--approval`, `src/core/book/approval.ts`);
>   2. empty: `the reason is empty`;
>   3. more than 4096 bytes as UTF-8: `the reason is longer than 4096 bytes`.

NEW:
> `--reason` is optional. (cap025-arch) An empty value (`--reason ""`, `--reason=`) is refused by the step 1 rule that refuses an empty value of every string flag (ADR-0007 gf-arch10; `docs/commands.md` Usage checks step 2): exit 2, exactly one error, `FLAG_VALUE_INVALID`, `field: reason`, message `--reason needs a non-empty value`, no hint. When a non-empty value is given, `run abandon`'s own step 1 check of the given flag values reads only argv, before the book is opened, as decision 5's `--workflow` check does. It refuses with exit 2 and exactly one error, `FLAG_VALUE_INVALID`, `field: reason`, a fixed message with no argv text, and the hint `give a reason of 1 to 4096 bytes of text, or leave out --reason`. The first condition that holds gives the message:
>   1. not well-formed (`isWellFormed` is false): `the reason holds an unpaired surrogate` (as `--approval`, `src/core/book/approval.ts`);
>   2. more than 4096 bytes as UTF-8: `the reason is longer than 4096 bytes`.
>
>   The command's check skips an empty value, as every command's check does, so an empty value gives the shared error only.

### ADR-0030 decision 14, "Why a usage check" (line 203), last sentence
OLD:
> An empty reason is refused so that `""` and `null` never both mean "no reason".

NEW:
> An empty reason is refused so that `""` and `null` never both mean "no reason". (cap025-arch) The shared empty-value rule refuses it. A second, command-specific answer would need a per-command exemption from that rule, and `--reason` would then answer `""` two ways across commands (CAP-045's `prices set --correct --reason`).

### ADR-0030 Alternatives: append
NEW:
> - (cap025-arch, D-25-7) **A per-command exemption from the stage 2 empty-value rule, so that `run abandon` answers `the reason is empty` with the reason hint.** Rejected. It changes the shared usage-check contract (a `CommandSpec` field, `src/cli/main.ts`, `docs/commands.md` step 2) for one message. Because a command's check sees only the last value of a repeated flag, an exempt `--reason "" --reason x` would pass and `--reason x --reason ""` would not. Code and field are the same either way.

### CAP-025 criterion 18 (BA/PM): replace the whole criterion
OLD: (line 63, as is)
NEW:
> 18. (cap025-026-arch, ADR-0030 decision 14; NFR-10, NFR-14) **Given** a configured book with an open run, **when** `run()` runs `capdesk run abandon <id> --reason <r> --json` with `<r>` holding a lone surrogate (U+D800), **then** it exits 2 with exactly 1 error, `FLAG_VALUE_INVALID`, `field: reason`, message `the reason holds an unpaired surrogate`. **Given** a reason of 4097 UTF-8 bytes, **then** the message is `the reason is longer than 4096 bytes`. Each of these two has the hint `give a reason of 1 to 4096 bytes of text, or leave out --reason` and no argv text, and the book is byte-identical. (cap025-arch, D-25-7) **Given** `--reason ""`, and again `--reason=`, **then** it exits 2 with exactly 1 error, `FLAG_VALUE_INVALID`, `field: reason`, message `--reason needs a non-empty value`, and no hint (the empty-value error every string flag gets, ADR-0007 gf-arch10), and the book is byte-identical. **And given** the lone-surrogate case in a directory that is not a book, **then** the same single `FLAG_VALUE_INVALID` and no `NOT_A_BOOK`.

### CAP-025 scope, Architect answers, D-25-4 bullet (line 40)
OLD:
> - D-25-4 (decision 14): `--reason` has a step 1 check, `FLAG_VALUE_INVALID`, `field: reason`, for an unpaired surrogate, an empty value, or more than 4096 UTF-8 bytes.

NEW:
> - D-25-4 (decision 14, amended by D-25-7): `--reason` has a step 1 check, `FLAG_VALUE_INVALID`, `field: reason`, for an unpaired surrogate or more than 4096 UTF-8 bytes. An empty value gets the empty-value error every string flag gets (`--reason needs a non-empty value`, no hint).

## Other accepted text checked; no change needed
- ADR-0013 pointer (line 24): "`--reason` is 1 to 4096 bytes of well-formed text, else `FLAG_VALUE_INVALID`": still true.
- ADR-0030 decision 10 `reason` (line 167), decision 13 order (line 196), decision 15 (line 209), Consequences (decision 14 criteria line): still true.
- ADR-0007 gf-arch10 and docs/commands.md Usage checks: unchanged. They are what A relies on.
- docs/commands.md has no `run abandon` section yet. T6 writes it to the amended decision 14 (it may add a one-line note under that command that `--reason ""` is the stage 2 error, as line 62 does for `--approval`).
- The ticket's Tech Lead D-25-7 bullet (line 166) is planning text. The Orchestrator records the ruling there.

## Effect on the plan
The plan's T4 already checks "the given value only"; under A it adds no empty-case branch. F2 goes to 0 once the owner signs: sum 9, senior, as fa2b8330 says. No E-line. No owner item beyond signing the accepted-text change (`run abandon` is not shipped).
