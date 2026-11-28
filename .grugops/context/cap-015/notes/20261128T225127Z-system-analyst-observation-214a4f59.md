---
id: 20261128T225127Z-system-analyst-observation-214a4f59
kind: observation
by: system-analyst
at: 2026-11-28T22:51:27.791Z
verified_by: 
confidence: medium
refs:
  - CAP-015
  - FEAT-003
  - memory-bank/plans/features/FEAT-003.md
  - memory-bank/plans/tickets/CAP-015.md
  - ADR-0002
  - ADR-0006
  - ADR-0007
  - ADR-0010
  - ADR-0011
  - ADR-0014
  - ADR-0022
  - ADR-0026
  - 20261128T224318Z-ba-pm-decision-61307837
supersedes: 
seal: sha256:d50f8cd0d168645421da79625f22521c5aea2d39ab0b223712df3f1ebd8ae2ae
---

System Analyst, subtask cap-015-sa, 2026-11-28. CAP-015 (position versions, heads, `positions diff`), In Analysis. Input: BA/PM gf-plan14 note 20261128T224318Z-ba-pm-decision-61307837, section CAP-015. The context folder cap-015 was empty before this note.

## What was recorded
memory-bank/plans/features/FEAT-003.md `## Behavior`:
- a dated header line (context cap-015);
- a new "`positions diff`" flow block (forms, refusal order, resolution, result, escaping) and a "Reading a stored version" rule, placed before the Rules line;
- 23 new case-table rows, appended after the JSON import row.

The ticket, the board and the ADRs were not touched.

Sources: design 9.2; ADR-0002 rules 3, 4 and 5; ADR-0006 "Identity" and gf-arch21; ADR-0007 (Output gf-arch15, gf-arch18, gf-arch21; usage codes gf-arch8); ADR-0010 `changes` (the precedent for a version diff); ADR-0011 (reads, NOT_ADOPTABLE for positions/*); ADR-0014; ADR-0026 through gf-arch21 (read order, gf-arch13 one-check rule, gf-arch20 APPROVAL_NOT_APPLICABLE); docs/commands.md (`--as-of` on commands that take none); src/cli/commands.ts (positionals are `{min, max}`).

## Actors and flow
- Actors: the owner (terminal), and the Bookkeeper, Compliance Checker and Portfolio Analyst (quoting a diff).
- Flow: a pure read with no lock and no state change.
  - No-argument form: state.yaml head, then the head's `parent`, then a diff from the parent to the head.
  - Two-argument form: resolve `<a>` and `<b>` in `positions/`, check each full hash, then diff from `<a>` to `<b>`.
- States: none change. The inputs are argv, `.capdesk/state.yaml` (`positions`: a full id or null) and `positions/<NNNN>-<id16>.yaml`. The output is the ADR-0007 envelope.

## Rows derived from existing rules (no question)
- Three or more arguments: `ARGUMENT_UNEXPECTED`.
- `--approval`: `APPROVAL_NOT_APPLICABLE`, before `NOT_A_BOOK`.
- `--as-of`: `FLAG_NOT_APPLICABLE` (derived: the diff is not time-dependent; the command spec must declare it).
- Not a book: `NOT_A_BOOK`.
- A pending edit: the read answers with `OUT_OF_BAND_PENDING` warnings. An invalid config: `CONFIG_INVALID`, keeping the warnings.
- `--profile readonly` is allowed.
- Any two versions can be compared: no ancestry or order check. Swapping `<a>` and `<b>` swaps added with removed.
- Equal references, decided on the resolved full id: exit 0, empty diff.
- The two-argument form on a headless book gives the unknown-reference refusal, never `POSITIONS_HEAD_NONE`.
- Only `positions/` names of the form `<NNNN>-<id16>.yaml` resolve. A policy, `imports/` or proposal id is unknown.
- A state.yaml hand edit to another stored id: the read answers from it, with a `FILE_MODIFIED` warning.
- Book text (account ids and the like) goes only in `data`. JSON escaping follows ADR-0002 rule 4, text mode follows the ADR-0007 value escape, and the renderer owns the line breaks.

## Open questions (none is ruled; each FEAT-003 row that needs one says "not ruled" or "code not named")
Numbering starts at SA-Q61, so labels do not collide with the concurrent cap-010-sa pass (SA-Q51 to SA-Q60 left free).

SA-Q61 (Architect): the code for a reference that names no stored position version. This covers a well-formed but absent reference, and one in no accepted form.
- Recommended: reuse `REF_NOT_FOUND` (ADR-0022, already in src/core/codes.ts on main), exit 2.
- Shape: `field` `a` or `b`, no `line`, the argument in `data` (gf-arch15: not in `message`), one error per failing reference, `<a>` first.
- A malformed argument takes the same code. The remedy is the same: pass an id the book printed.
- If the Architect splits malformed from absent, reuse `REF_MALFORMED`. Note that ADR-0022 defines it narrowly (an empty id).
- The same ruling should serve `render changes --since <id>` (ADR-0010, CAP-046), which has the same gap.

SA-Q62 (Architect): the code for an `<id16>` that matches stored files of two different full ids.
- In practice this needs a 64-bit prefix collision or a hand-placed stray file.
- Recommended: refuse with the candidates' full ids in `data` and the hint "give the full id". Judge ambiguity on distinct full ids, not on file count: identical bytes under two names are one version.
- No existing code fits, because the record is found, not missing. ADR-0026 splits codes where the hint differs, so the recommendation is a new code (for example `REF_AMBIGUOUS`), to be named by the Architect.
- If SA-Q63 accepts only full ids, this case cannot occur and needs no code.

SA-Q63 (Architect, then BA/PM for the criterion): which reference forms are accepted.
- ADR-0006 says only that "readers resolve a full id by prefix and then check the full hash".
- Recommended:
  - accept `sha256:<64 lower-case hex>`, exactly as `data.head` prints it;
  - accept `<16 lower-case hex>`, as in filenames, `proposal:<id16>` (ADR-0025) and "No change since <id16>" (ADR-0010);
  - do not accept `<NNNN>`: it is an order number, not an identity, it widens past 9999, and no other command takes it;
  - do not accept a bare 64-hex string, upper case or `HEAD`;
  - do not accept `none`: there is no M0 need; `--since` and `--expect-head` take it for their own reasons.

SA-Q64 (Architect): the no-argument form with no head.
- Recommended: `POSITIONS_HEAD_NONE`, exit 2, hint `positions import`. Add "`positions diff` (no-argument form)" to the ADR-0026 row's command list.
- The two-argument form never gives this code.

SA-Q65 (BA/PM, with the Architect for the shape): the no-argument form when the head has `parent: null` (the first version). Options:
- (a) exit 0, a diff from an empty snapshot, every head row added, base id `null`;
- (b) exit 0, an empty diff plus one fixed line, in the style of ADR-0010's "nothing to compare";
- (c) refuse.

Recommended: (a). It shows the owner what the first import stored, and it is the same diff the first import's dry run shows against "no head". ADR-0010's fixed line answers a different question (since the last status pack).

SA-Q66 (Architect): one argument.
- ADR-0007's `[<a> <b>]` reads as both or neither, but the CAP-006 positional spec is `{min, max}` and cannot express "0 or 2". With `{0, 2}`, one argument would reach the handler, after `NOT_A_BOOK`.
- Recommended: `ARGUMENT_MISSING` (existing), in step 1, decided from argv like gf-arch20. This needs the spec to allow a set of counts (or a per-command argv check) and a statement of which step-1 stage holds it.
- Alternative, for BA/PM: one argument means `<a>` against the head. It is not in the design or in ADR-0007, so it is not recommended for M0.

SA-Q67 (Architect): reading a stored version whose bytes no longer match its id (CAP-015 criterion 3), and related read faults. ADR-0006 "Identity" names no code.
- Recommended: reuse `FILE_MODIFIED` (ADR-0004), as an error with `file`, exit 2, no figures used.
  - A version file is ledgered, and the ledger hash equals its id, so the scan already reports the same file as `FILE_MODIFIED`.
  - The remedy is the same (restore from git; positions/* are NOT_ADOPTABLE, ADR-0011).
  - The code is not yet in src/core/codes.ts on main; it arrives with CAP-008. A new code (for example `VERSION_HASH_MISMATCH`) is the alternative.
- Related, recommended in the same ruling:
  - a head or parent id whose file is missing: reuse `FILE_MISSING`;
  - a state.yaml `positions` value that is neither null nor a full id: reuse `FILE_MODIFIED` on `.capdesk/state.yaml`, because in M0 it can only come from an unadopted hand edit.
- Exit 2, not 1: like doctor findings and `verify` failures, it is a fault the owner fixes. Exit 1 is for I/O and internal faults.
- The rule must cover every reader of a stored version through one function: compute, render, context, and the parent read of import and batch (CAP-017, CAP-020).
- Order inside the read: resolution first (every failing reference), then the hash check (every failing file, base first). A failing resolution stops before any hash check (gf-arch13).

SA-Q68 (Architect; or the Tech Lead plan if the Architect leaves it there): the `data` shape, equality and the text form.
- Recommended `data`:
  - `from: {id, parent, as_of} | null` and `to: {id, parent, as_of}`;
  - `positions: {added[], removed[], changed[]}`, keyed by (account, instrument);
  - `cash: {added[], removed[], changed[]}`, keyed by (account, currency);
  - `accounts: {added[], removed[], changed[]}` for `accounts[].as_of`;
  - each `changed` entry is `{key fields, from: {row}, to: {row}}`, holding the stored strings, with no computed deltas (no arithmetic, ADR-0002 rule 5);
  - every list sorted by account, then instrument or currency, with byCodeUnit.
- Equality: the stored strings, field by field, the same equality as `NO_CHANGE` (ADR-0014). So `"12.5"` and `"12.50"` count as a change. No rule normalises stored decimals, so this needs a ruling, together with what `NO_CHANGE` compares.
- Include the `accounts[].as_of` changes. Otherwise a "same rows, later as-of" version (ADR-0014) diffs as empty against its parent.
- Text form:
  - one line per change, in `data` order;
  - each book value through the ADR-0007 value escape;
  - one fixed line for an empty diff;
  - no value starts a line.
- Integration: one diff function in src/core/positions should serve this command, CAP-017's dry-run "diff against the head", the ADR-0021 rule 3 Compliance pack diff and CAP-046's `changes` block (ADR-0010: added, removed, quantity, cost-basis and cash changes). Then the owner sees one diff everywhere.

## Notes for QE and BA/PM
- CAP-015 criterion 4 ("both outputs byte-identical"): the envelope `as_of` is today's date on a command that takes no `--as-of` (docs/commands.md). A golden test injects the date, or runs twice within one day.
- CAP-015 criterion 3 names no code until SA-Q67 is ruled.
- CAP-015 criterion 7 and the account-id format stay `UNKNOWN - verify`, as BA/PM recorded. The diff rows for U+0085, U+200B and U+202E depend on it.
- After the Architect rules SA-Q61 to SA-Q68, BA/PM can add criteria for the forms, the reference refusals, the no-head and parent-null cases, and the data shape.

## Board
The ticket stays In Analysis. The behaviour is mapped, but rows that need Architect rulings remain. The board and the ticket are not edited, per the brief. The Orchestrator routes In Analysis to In Design, with SA-Q61 to SA-Q68 to the Architect and SA-Q65 to BA/PM.
