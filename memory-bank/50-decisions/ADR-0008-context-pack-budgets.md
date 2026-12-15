# ADR-0008: Context-pack size budgets and fill order for the M0 roles (O-2)

## Status

accepted (2026-11-27, Architect/Design, subtask gf-arch). The budget numbers are initial values, `UNKNOWN - verify` until measured on the example book in the context-pack slice (greenfield plan §7 slice 8); the unit, the fill rule and the overflow behaviour are the decision.

Amended 2026-11-27 (subtask gf-arch6).
- ADR-0024: `context … --run` stores its pack through the guarded writer. It is a write: lock, step 2a scan, `readonly` denies it. Without `--run` it stays a read.
- ADR-0026: a role and workflow pair with no builder is refused with exit 2 `PACK_UNDEFINED`.
- ADR-0025: a `--subject proposal:<id16>` that is not a proposal of the run named by `--run` is refused with `PROPOSAL_NOT_IN_RUN`.

Amended 2026-11-27 (Architect/Design, subtask gf-arch8). The Compliance Checker's initial budget rises from 24 KiB to **32 KiB**, answering the ADR-0021 follow-up. Reasoning in "Compliance budget at setup gate 1" below. Still an initial value, `UNKNOWN - verify` until measured, like every row. The SA-Q41 builder rule (which builders refuse on a missing head) is in ADR-0026 (gf-arch8). The edited cell is marked "(gf-arch8)".

Amended 2026-11-30 (Architect/Design, subtask gf-arch71). ADR-0028 names the six design 6.4 front-matter keys next to `pack_budget_bytes`: `name`, `job`, `workflows`, `core_commands`, `web`, `effort`. It requires all seven keys in every role file, with no others. It also caps `kit/charter.md` at 6144 bytes, the top of the charter estimate below, enforced by a CAP-034 unit test. "Where budgets live" gains one line marked "(gf-arch71)".

Pointer (Architect/Design, subtask cap-024-arch2, 2026-12-13). The pack front matter's `kit_version` comes from the same one source as the run manifest's. That is the kit version the book's install record names, as a string or `null`, and `null` until that record names the key. ADR-0030 decision 8.

Pointer (Architect/Design, subtask cap026-arch2, 2026-12-13). ADR-0032 settles four points without editing this text. Decision 2 gives the exact `## Omitted` line for fill step 6. Decision 3 keeps the 1 KiB reserve of fill step 1 fixed, bounds the list by builder, and adds an `INTERNAL_ERROR` guard. Decision 4a makes the same pack stored again a no-op. Decision 5 makes the front-matter `subject` a sorted list. Decision 4b, which would change the "Storage" path, is owner item D-26-4b.

Amended 2026-12-15, owner-signed (Architect/Design, subtask cap026-k, context `cap026-k`; signed by the owner 2026-12-15, verbatim "CAP-026 - option K for D-26-4b - Olger", note 20261215T075200Z-orchestrator-decision-3d59074b). ADR-0032 decision 4b is accepted as option K. "Storage" now names `runs/<id>/packs/<role>-<id16>.md`, and every stored pack is kept. The edited sentences are marked "(cap026-k, owner-signed 2026-12-15)". The fill rule, budgets and pack shape are unchanged.

## Context

§6.2: the core builds one markdown pack per role and task, deterministically, in three layers (standing, situation, memory); each role's pack has a size budget, set per role and tested; the core fills it in priority order and reports anything left out. FR-05, NFR-01 (byte-identical packs), NFR-07 (still within budget after three simulated years). The Compliance Checker's pack holds only the artifact, the `check`/`verify` results, the policy limits and the required-evidence checklist.

## Decision

**Unit.** UTF-8 bytes of the pack. Tokens depend on the model and would break determinism across harnesses. For planning only, ~4 bytes per token.

**Where budgets live.** In each kit role file's front matter as `pack_budget_bytes` (§6.4 contract, one added field). The core reads it; a test fails if an M0 role has none. Changing a budget changes golden files, so it is reviewed like code. (gf-arch71) `pack_budget_bytes` is a positive YAML integer. The other front-matter keys, and the 6144-byte charter cap, are in ADR-0028.

**Initial M0 budgets.**

| Role | Budget | Reason |
|---|---|---|
| Desk Lead | 12 KiB | Charter, digest, profile, inbox, workflow index; no holdings detail (§6.3). |
| Strategist | 48 KiB | Full strategy text, policy, profile and the presets. |
| Bookkeeper | 32 KiB | Dry-run import result (parsed rows, diff, unknowns), mapping, current version, instrument master. The raw import file is not in the pack. |
| Portfolio Analyst | 32 KiB | Computed state, diff, previous report, unknowns. |
| Compliance Checker | ~~24 KiB~~ 32 KiB (gf-arch8) | The artifact, verify result, limits, checklist. At setup gate 1: up to five proposals at once (ADR-0021). |

**Pack shape.** YAML front matter (`role`, `workflow`, `subject`, `as_of`, `budget_bytes`, `core_version`, `kit_version`, `policy`, `positions`, `prices`), then sections, each a `## ` heading preceded by `<!-- capdesk:section id=<id> layer=<standing|situation|memory|task> -->`, then a closing `## Omitted` section. No timestamps, no absolute paths. The pack id is `sha256:` of its bytes.

**Compliance budget at setup gate 1 (gf-arch8).** ADR-0021 puts every gate-1 item before Compliance at once: the `instruments`, `policy`, `strategy`, `strategy-digest` and `profile` proposals, each required, plus the charter and each artifact's verify result. Nothing has been measured yet, because none of these texts exist. A planning estimate from the parts' intended sizes: charter about 4 to 6 KiB, strategy about 4 to 8 KiB, digest one page (about 3 KiB), profile about 2 to 3 KiB, policy with defaults materialised about 1 to 2 KiB, an instruments draft for the example book about 2 to 4 KiB, verify results about 1 KiB, plus front matter and the fixed 1 KiB `## Omitted` reserve. That is about 18 to 28 KiB of required sections, so 24 KiB would often fail with `PACK_REQUIRED_OVER_BUDGET`, and the kit would split gate 1 into two verdicts on every setup. 32 KiB holds the estimate with room for the limits and checklist sections, matches the Bookkeeper and Portfolio Analyst budgets, and stays well below the Strategist's 48 KiB, whose pack holds the same texts plus the presets. The split fallback (ADR-0021 rule 3) stays: a long owner strategy still splits, and the strategy and policy proposals must stay in the same verdict so the Strategist bar can be checked. The measured sizes on the example inputs (CAP-027, CAP-043) confirm or move the figure.

**Fill order.**
1. Front matter and the `## Omitted` reserve (fixed 1 KiB) — always.
2. **Required** sections, never dropped: the charter, then the role's task inputs (for the Compliance Checker: the artifact and the verify result; for the Bookkeeper: the dry-run result; for the Portfolio Analyst: the computed state). If the required sections alone exceed the budget, the command fails with exit 2 `PACK_REQUIRED_OVER_BUDGET` naming the sizes. A partial artifact is never reviewed.
3. Standing: strategy digest, then owner profile.
4. Situation sections in the order the role's builder lists them (most decision-relevant first: breaches and unknowns before full tables).
5. Memory sections, newest first; recent items in full, older periods as their summaries (roll-ups arrive in M5; in M0 memory is the previous report only).
6. A section that does not fit whole is skipped, never cut mid-way; filling continues with the next smaller section. Every skipped section is listed under `## Omitted` with its id, size, and the `capdesk show` call that fetches it.

**Builders.** One function per role in `src/core/context/roles/<role>.ts` declares that role's sections for each workflow. What a role sees is code, reviewed and golden-tested, not configuration.

**Storage.** With `--run <id>` the pack is written to ~~`runs/<id>/packs/<role>.md`~~ `runs/<id>/packs/<role>-<id16>.md` (cap026-k, owner-signed 2026-12-15) (ledgered) and its id, size and omitted list go into the manifest (FR-05, NFR-03). The agent reads that file. Without `--run` the pack only goes to stdout. (cap026-k, owner-signed 2026-12-15) `<id16>` is the first 16 hex digits of the pack id. Every stored pack is kept and never rewritten, so a second, different pack for the same role in one run is a second file with its own manifest entry, and the first file is unchanged (ADR-0032 decision 4b).

**Tests.** Golden packs per M0 role on the example book; a property test that no pack exceeds its budget for generated books of increasing size; a test that the same inputs give the same bytes (ADR-0002).

## Alternatives

- Token budgets: model-specific, so not deterministic.
- Truncating a section to fill the last bytes: produces half-tables an agent may quote. Rejected.
- (gf-arch8) Keep the Compliance budget at 24 KiB and always split setup gate 1 into two verdicts: an extra Compliance pass and more kit sequence on every setup, to keep a number that was never measured. Rejected.
- Budgets in `.capdesk/config.yaml`: lets a user break the tested guarantee of NFR-07. Rejected.
- Section lists in role front matter: splits one design fact between markdown and code; the builder needs code for computed sections anyway.

## Consequences

- The Compliance Checker can refuse an artifact that is too large to review whole, which is the safe failure.
- NFR-07 becomes testable from M0 for M0 roles; later roles add budgets as they arrive.
- The numbers above will move after measurement; each move is a front-matter change with golden updates, not a new ADR, unless the fill rule changes.

## Rollback

Budgets are data; the fill rule is one module. Changing either regenerates golden packs. Supersede this ADR for a rule change.
