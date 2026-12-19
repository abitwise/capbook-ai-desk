# ADR-0032: Pack section records, `show`, the `## Omitted` list, repeated packs and the pack subject (CAP-026 D-26-2 to D-26-5)

## Status

accepted (2026-12-13, Architect/Design, subtask cap026-arch2, context `cap-026`) for decisions 1, 2, 3, 4a and 5. They answer the design questions of the CAP-026 Tech Lead plan (note 20261213T234254Z-tech-lead-decision-54a834bc), routed by the Orchestrator (note 20261213T234430Z-orchestrator-decision-012d80eb).

~~**Decision 4b is proposed, not accepted. It is owner item D-26-4b.** It would change the pack path that ADR-0006 (layout) and ADR-0008 ("Storage") fix, and the `context` output line of ADR-0007. Under the owner's delegation (note 20261213T223130Z-orchestrator-decision-4e367a7d, with 28e33095), accepted decision text is not changed without the owner. So it is drafted here for the owner, with a recommendation.~~ (cap026-k, owner-signed 2026-12-15) Struck: decision 4b is accepted as option K. See the amendment below.

Amended 2026-12-15, owner-signed (Architect/Design; drafted 2026-12-13 in subtask cap026-arch2, context `cap-026`, note 20261213T235848Z-architect-design-decision-2165c257; applied in subtask cap026-k, context `cap026-k`; signed by the owner 2026-12-15, verbatim "CAP-026 - option K for D-26-4b - Olger", note 20261215T075200Z-orchestrator-decision-3d59074b). **Decision 4b is accepted as option K.** Every stored pack is kept at `runs/<id>/packs/<role>-<id16>.md`, `context --run` returns `data.path`, and a second, different pack for the same role in one run adds a second file and a second `roles[]` entry and leaves the first file unchanged. The same pack stored again stays the 4a no-op. The owner's signature covers the change to accepted path text in ADR-0006 (layout), ADR-0007 (`context` output line), ADR-0008 ("Storage") and decision 4b here. ADR-0024's Context line and FEAT-005 are brought in line too. Every edited line, here and in those files, is marked "(cap026-k, owner-signed 2026-12-15)". No new error code. The `roles[]` entry schema of ADR-0030 decision 6 is unchanged.

Amended 2026-12-17 (Architect/Design, subtask cap026-arch4; ruled in subtask cap026-arch3, note 20261217T015634Z-architect-design-decision-da1cf298). Adds decisions 6 and 7 and one line in Consequences, marked "(cap026-arch3)". They answer the CAP-026 review points S26-1, S26-4 (review L2) and C26-4. No text of decisions 1 to 5 is edited. **Decisions 6 and 7 are built by the follow-up ticket "Pack engine guards before the first builder" (CAP-166), not by CAP-026.** That ticket merges before CAP-027, CAP-028 and CAP-029. Owner: none needed. No builder is registered, so every `context` call on main gives `PACK_UNDEFINED`, and nothing here narrows what a shipped command accepts. Decision 7 uses `AS_OF_MISMATCH`, which ADR-0010 names and that ticket registers.

Amended 2026-12-18, owner-signed (Architect/Design; drafted in subtask cap166-arch2, note 20261218T131633Z-architect-design-decision-d03710cb, item S166-3; approved by the owner 2026-12-18, note 20261218T202603Z-orchestrator-decision-d264533f, item 6; applied in subtask packs-arch). **The "Lines" rule of decision 6 is narrower:** a line outside a fence now starts with an ASCII letter or digit. Before, any character that is not ASCII white space or punctuation could start it, so a line could start with a blank such as U+00A0, U+3000 or U+034F and then `## Omitted`. Empty lines, table rows (`| `), one leading `- `, the ordered-list marker rule and fences are unchanged. The edited words are marked "(s166-3, owner-signed 2026-12-18)". It is built by its own ticket, which merges before the first of CAP-027, CAP-028 and CAP-029.

Map from question to decision:
- D-26-2, `capdesk show <record>`: the record form, what `show` returns, its read class and its refusals: decision 1. The exact `## Omitted` line: decision 2.
- D-26-3, the `## Omitted` text against its fixed 1 KiB reserve and the budget: decision 3.
- D-26-4, a second `context --run` for the same role in one run: decision 4 (4a accepted; ~~4b owner item~~ 4b accepted as option K, cap026-k, owner-signed 2026-12-15).
- D-26-5, the front-matter `subject` shape when `--subject` repeats: decision 5.

Amends by pointer, with no accepted text edited: ADR-0007 (the `show <record>` contract), ADR-0008 (fill step 1 and step 6, the `subject` key, a repeated pack), ADR-0022 (`REF_*` codes reused for a record given in argv) and ADR-0026 (`show`'s place in the read order). Owner: none needed for decisions 1 to 3, 4a and 5. Neither `context` nor `show` is on main, so nothing here narrows what a shipped command accepts.

## Context

- ADR-0007 names `show <record>` "(fetches a section a pack omitted, ADR-0008)". ADR-0008 fill step 6 lists each skipped section under `## Omitted` "with its id, size, and the `capdesk show` call that fetches it". No ADR says what a record is. `kit/roles/portfolio-analyst.md:29` already tells the agent to run `capdesk show '<record>'` for a record listed there.
- An omitted section is not in the pack, stored or printed. So `show` must build it again or read it from somewhere.
- A pack cannot name its own id or a content-addressed path to itself. The id is `sha256:` of the pack's bytes, `## Omitted` included (ADR-0008).
- ADR-0008 fill step 1 reserves a fixed 1 KiB for `## Omitted`. The list grows by one line per skipped section. NFR-07 needs "no pack over budget" by construction.
- ADR-0021 rule 3: `--subject` is repeatable, and before each owner gate the Compliance Checker's pack is built for the run's proposals. In one setup run that is gate 1, each `FAIL` revision (up to three per scope, rule 7) and gate 2, so one role gets several packs in one run. ADR-0021 rule 2 calls proposals "run records, like packs (ADR-0008)", "immutable and content-addressed". ADR-0006 and ADR-0008 store "the pack" at `runs/<id>/packs/<role>.md`. (cap026-k, owner-signed 2026-12-15) That was their text when this ADR was drafted. Decision 4b (option K) changed both to `runs/<id>/packs/<role>-<id16>.md`.
- ADR-0026 gf-arch22 already gives `REF_MALFORMED` and `REF_NOT_FOUND` a shape for a reference given in argv: `field`, no `line`, fixed text, the argument in `data`.
- The core has no real pack builder yet (CAP-027 to CAP-029). CAP-026 builds the engine with test builders.

## Decision

**1. (D-26-2) `show <record>` builds one omitted section again and prints it only if its bytes are the ones the pack left out.**

- **A record is the address of one non-required section, given by its builder:** `<kind>:<arg>@<hash16>`.
  - `<kind>` is `[a-z][a-z0-9-]{0,31}`. The builder declares it for that section. Kinds are unique across all registered builders.
  - `<arg>` is `[A-Za-z0-9._/-]{1,96}`, and no `/`-separated segment of it is empty, `.` or `..`. It is the section's own parameter, chosen by the builder: for example a stored version's id16, a run id and a proposal id16, or a fixed word when the section takes none. Each kind also has its own `<arg>` form.
  - `<hash16>` is the first 16 lower-case hex digits of the SHA-256 of the section's bytes.
  - A section's bytes are exactly what it adds to the pack when it fits: its marker line through its end, with the separator the engine writes after it.
  - So a record is ASCII with no member of the output escape set (ADR-0002 rule 4), at most 146 bytes, and holds no argv text.
  - Every non-required section declares its kind and `<arg>`. A required section is never skipped and declares none.
- **The resolver.** Each kind's resolver is the builder's own render of that section, given `<arg>` and the `--as-of`. It reads the book as the pack build does.
- **What `show` returns.** It runs the resolver, then compares the hash16 of the bytes with the record's.
  - When they are equal, the bytes are exactly the ones the pack left out. Text mode prints them on stdout and nothing else. With `--json`, `data` is `{record, id, bytes, section}`: `id` is `sha256:<64 hex>` of the bytes, so the agent can cite the section as an extra input (charter: "say what you used"), `bytes` is their length and `section` is the text.
  - When they differ (the book changed after the pack was built, or another `--as-of` was given), it refuses with `REF_NOT_FOUND`. It never prints a near copy.
- **Read class.** `show` is a read: no lock, no ledger entry, nothing written. `--profile readonly` allows it. It takes one positional and the global flags (`--as-of`, `--json`, `--book`, `--profile`). It has no flags of its own and no `--run`: a section that needs a run carries the run id in its `<arg>`.
- **Order.** First the ADR-0026 read order: `NOT_A_BOOK`, the scan with its findings in `warnings[]` (ADR-0024), then the config check. Then `show`'s own checks. The first that fails is the only error.
  1. `REF_MALFORMED`: the argument is not in the record form. Message `the record is not in the form <kind>:<arg>@<16 hex digits>`.
  2. `REF_KIND_UNKNOWN`: no registered builder declares the kind. Message `no pack section has this record kind`.
  3. `REF_MALFORMED`: `<arg>` is not in the kind's own form. Message `the record's argument is not in the form its kind takes`.
  4. The resolver's own read faults, with the codes the pack build gives for the same file (for example `FILE_MODIFIED`, `FILE_MISSING`).
  5. `REF_NOT_FOUND`: the resolver finds nothing for `<arg>`, or the bytes it builds have another hash16. Message `the book gives no section for this record`.

  Each of the four `REF_*` errors has exit 2, `field: record`, no `file` and no `line`. The hint is `build the pack again with capdesk context and use a record from its Omitted list`, and `data.record` is the argument as given (ADR-0026 gf-arch22 shape). No path is built from an argument that has not passed checks 1 and 3 (the `RUN_ID` rule of ADR-0030 decision 5). A wrong positional count keeps the CLI's `ARGUMENT_MISSING` and `ARGUMENT_UNEXPECTED`.
- **In CAP-026** no kind is registered, because no real builder is. So on main every well-formed record gives `REF_KIND_UNKNOWN` until CAP-027 to CAP-029 register theirs. Tests inject test builders, as for `context` (`PACK_UNDEFINED`).
- **The builder tickets' contract.** For each non-required section, `show '<its record>' --as-of <the pack's as_of>` on the unchanged book gives the bytes the pack would hold. CAP-027, CAP-028 and CAP-029 each test this for every non-required section they declare.

**2. (D-26-2) The exact `## Omitted` text.** The engine alone writes it. It is the last part of the pack and has no section marker.

```
## Omitted

- <section-id> (<bytes> bytes): `capdesk show '<record>' --as-of <as_of>`
```

- One line per skipped section, in fill order. With nothing skipped, the list is the one line `Nothing was omitted.` Every line ends with LF, so the pack ends with LF.
- `<section-id>` is the section's id, as in its marker: `[a-z][a-z0-9-]{0,47}`, unique within the pack.
- `<bytes>` is the section's size in bytes (decision 1), in decimal with no separators.
- `<as_of>` is the pack's front-matter `as_of`.
- No value from argv is in a line, so `mdInline` changes nothing in it (NFR-14).
- The manifest's `roles[].omitted` holds the skipped section ids, in the same order.

**3. (D-26-3) The `## Omitted` text fits its fixed reserve by construction. The reserve does not grow.**

- The reserve stays a fixed 1024 bytes (ADR-0008 fill step 1).
- **The required check.** When the front matter, plus 1024, plus the required sections exceed the budget, the build refuses with `PACK_REQUIRED_OVER_BUDGET`, exit 2. `data` holds `budget_bytes` and `required_bytes`, which is that sum. The message is fixed text with no argv text.
- **The fill.** A non-required section is placed when the bytes placed so far plus its bytes are at most the budget minus 1024. Otherwise it is skipped and listed, and the fill goes on with the next section (ADR-0008 step 6).
- **The bound.** The `## Omitted` text, from the start of the `## Omitted` line to the end of the pack, is at most 1024 bytes. A line holds no argv text and only bounded parts, so the list length is a property of the builder: how many non-required sections it declares, and its ids and records. Each builder ticket tests that, with every non-required section skipped, its list fits in 1024 bytes.
- **The engine's guard.** The build refuses with exactly one error, `INTERNAL_ERROR` (exit 1, the existing registry entry), when:
  - the `## Omitted` text it built is over 1024 bytes;
  - a builder gives a section id, kind or `<arg>` outside its form;
  - a builder repeats a section id in one pack, or two builders declare one kind.

  The message is `the core built a context pack that breaks its own rules`. There is no `file`, `line`, `field`, `data` or hint. The error is returned, not thrown, so there are no stack lines. No pack is printed and nothing is written (NFR-10). No input reaches this guard, so exit 2 would be wrong (the ADR-0030 decision 15 reasoning).
- So a pack is never over budget, a required section is never dropped and every skipped section is listed (NFR-07, criterion 5).

**4. (D-26-4) A second `context --run` for the same role in one run.**

- **4a. Accepted: the same pack again is a no-op.** When the role's latest `roles[]` entry in the run already holds the built pack's id, the command exits 0 with the same `data` (`id`, `bytes`, `omitted`). It writes no file and makes no ledger entry, and the manifest stays byte-identical. Every check before the build still runs: profile, lock, step 2a, the open-run check, `PACK_UNDEFINED`, the heads and the budget. This is the proposal re-record rule of ADR-0021 rule 2.
- ~~**4b. Proposed, owner item D-26-4b: a different pack for the same role.**~~ **4b. Accepted, option K: every pack is kept.** (cap026-k, owner-signed 2026-12-15; note 3d59074b)
  - **The path.** (cap026-k, owner-signed 2026-12-15) Each stored pack is at `runs/<id>/packs/<role>-<id16>.md` and is never overwritten.
    - `<id>` is the run id, which has passed `RUN_ID` and the open-run check before any path is built (ADR-0030 decision 5).
    - `<role>` is the role name of a registered builder, exactly as the positional gives it after `PACK_UNDEFINED` has passed. So the segment is bounded by the builder registry, which is code.
    - `<id16>` is the id16 of the pack id, as ADR-0006 "Identity" defines it: the first 16 lower-case hex digits after `sha256:` (`id.slice(7, 23)`). The pack id is `sha256:` of the pack's bytes (ADR-0008). Those bytes are the UTF-8 text of the whole pack, front matter through the `## Omitted` list, with LF line ends, one trailing LF and no BOM (ADR-0002 rule 4). They are the bytes written to the file, and the UTF-8 encoding of `data.pack`.
    - The name is read from the right: the last 17 characters before `.md` are `-<id16>`. A role name with `-` in it, such as `compliance-checker`, stays unambiguous.
  - **Immutable.** (cap026-k, owner-signed 2026-12-15) The path is a content-addressed run record, like a proposal (ADR-0021 rule 2, ADR-0006 "Identity"). The guarded writer's immutable set gains `runs/<id>/packs/<file>` beside `runs/<id>/proposals/<file>`. A change set that would put other bytes at a stored pack's path is refused with the writer's existing `FILE_IMMUTABLE` (ADR-0004 step 3, exit 2, `file` the pack path), and nothing is written.
  - **The change set.** (cap026-k, owner-signed 2026-12-15) A stored pack adds one `roles[]` entry, appended at the end of `roles[]`. The pack file joins the change set unless a file with exactly the built bytes is already at its path.
    - A pack stored for the first time in the run: the change set is the pack file and `runs/<id>/manifest.yaml`. One ledger entry, `run: <id>`. Its `files` are sorted with `byCodeUnit` (ADR-0004), so `runs/<id>/manifest.yaml` comes before `runs/<id>/packs/<role>-<id16>.md`.
    - A second, different pack for the same role (pack B after pack A): a second file and a second `roles[]` entry. The first file is unchanged and its `roles[]` entry stays where it is.
    - A pack whose id an earlier `roles[]` entry of the role holds, but not the latest one (A, then B, then A again): the role was given A again, so a third `roles[]` entry is appended. The file is already stored with those bytes, so it is not in the change set. The change set and the ledger entry's `files` are `runs/<id>/manifest.yaml` only. This is the ADR-0006 gf-arch22 item 2 pattern: a stored file is named again, not rewritten.
    - The same pack as the role's latest `roles[]` entry is the 4a no-op, unchanged.
  - **The `roles[]` entry.** (cap026-k, owner-signed 2026-12-15) The entry keeps the ADR-0030 decision 6 schema on main: `{role, pack, pack_bytes, omitted}`, with `pack` the full `sha256:<64 hex>` id, `pack_bytes` the byte length and `omitted` the skipped section ids in fill order (decision 2). The manifest gains no key: a reader finds the file as `runs/<id>/packs/<role>-<pack.slice(7, 23)>.md`. `roles[]` is in write order, oldest first, with the roles mixed. It is never sorted. A role's latest entry is the last entry whose `role` is that role.
  - **The output.** (cap026-k, owner-signed 2026-12-15)
    - With `--json`, `data` is `{pack, id, bytes, omitted, path}`. `path` is the pack's book-relative POSIX path (ADR-0016 rule 1), `runs/<id>/packs/<role>-<id16>.md`, both when the pack is stored and on the 4a no-op, where it names the file already stored. Without `--run`, nothing is stored and `data.path` is `null`, as `data.proposal` is `null` when no proposal is recorded (ADR-0021 rule 2).
    - In text mode with `--run`, stdout is the stored path and one LF, and nothing else. The agent reads that file (ADR-0008 "Storage"). Without `--run`, stdout is the pack, unchanged.
  - **Why K.** ADR-0021 rule 2 treats packs as immutable, content-addressed run records. FR-05 and NFR-03 trace each artifact's `context_pack` to the bytes the agent read. A setup run builds several Compliance packs, and under O each gate-1 verdict's pack would be gone from the working tree once the next review was built.
  - ~~Until the owner answers, CAP-026's `--run` write path is not ready for dispatch.~~ (cap026-k, owner-signed 2026-12-15) Option O (overwrite `runs/<id>/packs/<role>.md`) is not taken. It is listed under Alternatives.

**5. (D-26-5) The front-matter `subject` is always a sorted list.**

- `--subject` is repeatable (ADR-0021 rule 3).
- The front matter's `subject` is always present and is a YAML sequence of strings. It is `[]` with no `--subject`. Otherwise it holds the given values sorted with `byCodeUnit` (ADR-0002 rule 3), with exact repeats removed. The builder gets the same list. So the order of the flags in argv does not change the pack (NFR-01).
- **Step 1**, from argv only and before the book is opened, as for `run start --harness`: a `--subject` value that is not well-formed Unicode gives exactly one `FLAG_VALUE_INVALID`, exit 2, `field: subject`, message `--subject must be well-formed Unicode text`. The value goes into a stored file through `stringifyBook`, and the core never writes a file its own reader would refuse (ADR-0030 decision 15).
- The engine reads no subject value. The value forms and their resolution are the builder's (CAP-027): `proposal:<id16>` (ADR-0021, ADR-0025) and the stored artifact path.
- The stored-artifact-path form (CAP-034 QE G10) is not ruled here. It is open for CAP-027's design pass. A same-run rule like ADR-0025 would conflict with CAP-027 criterion 12, which builds a path subject without `--run`.

**6. (cap026-arch3, S26-1) The engine checks each section before it is placed or shown.** Built by the follow-up ticket "Pack engine guards before the first builder" (CAP-166), not by CAP-026. This enforces ADR-0002 rule 4 for packs. A section that fails is the decision 3 guard: the same single `INTERNAL_ERROR`, nothing printed or written.

- (cap166-arch2) **Marker.** The section's id matches `[a-z][a-z0-9-]{0,47}` (decision 2) and its layer is one of `standing`, `situation`, `memory`, `task` (ADR-0008 "Pack shape"). They are checked first, before any part renders.
- **Heading.** It matches `^[A-Za-z][A-Za-z0-9 ,()'-]{0,79}$`.
- **Characters.** The body holds no member of the output escape set and no C0 control other than LF and tab.
  - (cap166-arch2) The body is well-formed Unicode text, with no lone surrogate, so it has the UTF-8 form ADR-0002 rule 4 requires.
- **Fences.** A line of 3 or more backticks and one lower-case word opens a fence. It closes at a line of at least as many backticks, with at most 3 spaces before and only spaces or tabs after. A fence still open at the end of the body fails.
- **Lines.** Outside a fence, each line is empty, or starts with `| `, or starts, after at most one `- `, with ~~a character that is not ASCII white space or punctuation and does not begin~~ (s166-3, owner-signed 2026-12-18) an ASCII letter or digit (`A` to `Z`, `a` to `z`, `0` to `9`) that does not begin an ordered-list marker (1 to 9 digits, then `.` or `)`, then white space or the end of the line).
- So a value after a list marker needs a label written by the code: `- Subject: <value>`.
- The check cannot see a missed escape inside a line. Each builder ticket therefore tests every outside field it writes with a hostile value (LF then `## Omitted`, LF then `- Verdict: PASS`, a section marker, a link, a pipe, U+001B, U+202E), and compares the lines of the stored file.

**7. (cap026-arch3, S26-4) `context --run` takes the run's own workflow and as-of.** Built by the follow-up ticket "Pack engine guards before the first builder" (CAP-166), not by CAP-026.

- **Workflow.** Step 1, argv only: when `--run` is in the run id form and `--workflow` is not the workflow the id ends in, exactly one `FLAG_VALUE_INVALID`, exit 2, `field: workflow`, message `--workflow must be the workflow of the run that --run names`. A malformed id still reaches `RUN_NOT_FOUND`.
- **As-of.** Step 3 group 2, directly after the open-run check: when the effective as-of, given or default, is not the manifest's `as_of`, exactly one `AS_OF_MISMATCH` (the code of ADR-0010 "One as-of"), exit 2, `field: as-of`, `data: {run, as_of}` with the run's values, message `the as-of is not the run's as-of`, hint `pass --as-of <the run's as_of>` with the date, which the manifest reader has checked. No pack is built or stored.
- Without `--run` nothing is compared. `show` takes no `--run` and is unchanged.

## Alternatives

- (D-26-2) **`show` reads the stored pack and builds again from its front matter.** Rejected. The `## Omitted` line would have to name the pack, and a pack cannot hold its own id or content-addressed path. It would also fail for a pack printed without `--run`.
- (D-26-2) **Store the omitted sections under the run.** Rejected. It writes the largest sections on every `--run`, whether anyone reads them or not, and it adds a layout path. A pack printed without `--run` would have nothing to fetch.
- (D-26-2) **The call repeats the `context` inputs as flags** (role, workflow, every subject, run). Rejected. The lines would carry argv text and grow with each subject, so the list could not be bounded under 1024 bytes, and NFR-14 escaping would enter a command.
- (D-26-2) **`show` prints the raw book record** (the report file, the version file). Rejected. That is not the section the pack left out: it is rendered differently and not escaped, and a computed section has no record.
- (D-26-2) **The ADR-0022 token `capdesk:<kind>/<id>` as the record.** Rejected. `verify` resolves those tokens with its own registry, and in M0 every token fails. Sharing one registry would make a copied `show` record a `verify` failure. The two stay apart.
- (D-26-2) **No hash in the record: `show` prints the section as it is now.** Rejected. An agent could read bytes its pack never held and cite the pack for them (FR-05).
- (D-26-3) **Count the real `## Omitted` size while filling.** Rejected. A list that outgrows the reserve takes room from sections already placed, so the fill needs a second pass or a back-off. The reserve would also stop being the fixed one ADR-0008 step 1 names.
- (D-26-3) **Cut the list, or write "and N more".** Rejected. NFR-07 lists every skipped section.
- (D-26-4) **Refuse a second pack for a role in one run.** Rejected. ADR-0021 needs several Compliance packs in one setup run.
- (D-26-4) **First pack at `<role>.md`, later packs at `<role>-<id16>.md`.** Rejected. That is two path forms for one kind of record, chosen only to avoid the owner item.
- (D-26-4, cap026-k, owner-signed 2026-12-15) **Option O: overwrite.** The pack stays at `runs/<id>/packs/<role>.md`, a new `roles[]` entry is appended, and the earlier bytes remain only in git history, at the commit of their ledger entry. Not taken by the owner (note 3d59074b). A gate-1 verdict's pack would leave the working tree once the next Compliance pack was built.
- (D-26-4, cap026-k, owner-signed 2026-12-15) **A `path` key in the `roles[]` entry.** Rejected. The path follows from `role` and `pack`, so the key would repeat them, and it would change the strict schema that CAP-145's writer self-check enforces.
- (D-26-4, cap026-k, owner-signed 2026-12-15) **Write the pack file again on A, B, A.** Rejected. The ledger entry would list a file whose bytes did not change.
- (D-26-5) **A scalar for one subject and `null` for none.** Rejected. That gives one key three shapes and its reader three cases.
- (D-26-5) **Keep the argv order.** Rejected. The same inputs would give different packs.

## Consequences

- **CAP-026.** Criterion 2 is pinned to the decision 2 line, and criterion 3 gains the `data` keys. New criteria cover `show` (decision 1), the guard (decision 3), the no-op (4a) and the subject (decision 5). ~~The `--run` write path waits for owner item D-26-4b.~~ (cap026-k, owner-signed 2026-12-15) Criterion 4 is cut for option K by BA/PM: the path `runs/<id>/packs/<role>-<id16>.md`, `data.path`, a second different pack, and A, B, A. CAP-026 adds `runs/<id>/packs/` to the immutable set in `src/core/book/writer.ts` and names `runs/<run>/packs/` in the "Book history is permanent" section of `docs/privacy.md`. `show` adds `docs/commands.md` text and widens the command column of `REF_MALFORMED`, `REF_NOT_FOUND` and `REF_KIND_UNKNOWN`. It may add E-lines (the `book.test.ts` registry table, and `out-of-band-read.test.ts` READS for a read with a positional). The Tech Lead names them at the re-score. No new error code.
- **CAP-027, CAP-028 and CAP-029.** Each non-required section declares a kind and `<arg>`. Each builder ticket tests that `show` gives that section's pack bytes, and that its list with every non-required section skipped fits in 1024 bytes. CAP-027 settles the stored-artifact-path subject form.
- **Kit.** `kit/roles/portfolio-analyst.md:29` says `capdesk show '<record>'`. The listed call also carries `--as-of`, so the kit line should say to run the `capdesk show` call listed there. That belongs to whichever builder or kit ticket next edits the role file (CAP-027 or CAP-034).
- **CAP-136.** The core-created name it samples is ~~`runs/<id>/packs/<role>.md` under option O, or~~ `runs/<id>/packs/<role>-<id16>.md` ~~under option K~~ (cap026-k, owner-signed 2026-12-15). `<role>` is bounded by the builder registry and `<id16>` is 16 lower-case hex digits.
- **NFRs.** No new NFR, and the owners stay as they are.
  - NFR-07 (qe-e2e): decision 3.
  - NFR-01: decisions 1 and 5.
  - NFR-03 (tech-lead): decision 4.
  - NFR-10: `show` and the 4a no-op write nothing.
  - NFR-14: the record form, no argv text in lines or messages, and the `--subject` step 1 check.
- (cap026-arch3) **Reads are not recorded (CAP-026 C26-4).** A `show` call, or `context` without `--run`, leaves no trace in the run. The manifest proves which packs were stored, not every byte an agent read. An agent cites extra sections by their id (charter rule 2). Look at this again when M1 decisions must cite their inputs (NFR-03).
- **Migration.** None. Nothing here is on main.

## Rollback

Nothing is shipped. The record form, the line and the guard live in one engine module and its golden files. Changing them regenerates the golden packs and needs a superseding ADR. Decision 4b, ~~either way,~~ (cap026-k, owner-signed 2026-12-15) now option K, is a path rule. Before any book holds packs it can be changed by superseding this ADR, with the owner's signature, since it fixes the path text of ADR-0006, ADR-0007 and ADR-0008. After that, stored packs keep the path they were written at.
