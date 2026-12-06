---
id: 20261130T084131Z-architect-design-decision-fe96bb8f
kind: decision
by: architect-design
at: 2026-11-30T08:41:31.989Z
verified_by: 
confidence: high
refs:
  - ADR-0011
  - ADR-0001
  - CAP-009
  - CAP-094
supersedes: 
seal: sha256:e3f28eb828dc0da3e55c8930b02a034af686e4bc2d2734739f538a9d7062cf07
---

Architect/Design, subtask gf-arch58, 2026-11-30. Two items: CAP-009 Security R1 / QE G2 (remedy hints that name `ledger adopt`), and the CAP-094 Tech Lead clarification on the P4 `\x18` weight. ADRs edited: ADR-0011 and ADR-0001, with every line marked "(gf-arch58)". No ticket, board, code or queue file was edited, and nothing was committed. `state-check` gives no findings.

## Item 1: CAP-009 R1 / G2. Ruled in ADR-0011, "(gf-arch58) Remedy hints"
Inputs: Security 30f9417e (R1), QE b66f1027 (G2), and the code on branch grugops/ticket-to-pr-CAP-009 at f4192cb (src/core/book/{adopt,scan,writer}.ts, docs/commands.md and the tests), read with `git show`.

Finding, confirmed in the code:
- **The doctor hints are not in ADR-0026.** They are scan.ts constants from CAP-008, and ADR-0004 item 6 (gf-arch29) lists the four `FILE_UNTRACKED` hint classes. The step 2a warning hint is ADR-0011 gf-arch52 text, at writer.ts:281.
- **Three hints name adopt where adopt refuses:**
  - `UNTRACKED_CORE_HINT` is `... record it with capdesk ledger adopt, or remove it`. Adopt never takes an untracked file today.
  - `MODIFIED_HINT` is `restore it from git, or record it with capdesk ledger adopt`. Adopt takes an edit only of the config.
  - `MISSING_HINT` is `... record the removal with capdesk ledger adopt`. Adopt refuses every deletion, so this hint is false at every path.
- **Rule 5 gives an untracked `strategy.md` the not-regular row.** `test/core/book/adopt.test.ts` pins this in the test named "rule 5: strategy.md untracked or FILE_MODIFIED is not-regular".

Ruling (all fixed ASCII, no path text, NFR-14):
- **Rule.** A fixed hint names `capdesk ledger adopt` only where adopt, in the same version, can take that finding at that path.
- **What adopt takes.**
  - After CAP-009: an `OWNER_EDIT` `strategy.md`, and a `FILE_MODIFIED` config.
  - After CAP-086: the prices class, modified or new.
  - After CAP-089: the mappings class, modified or new.
  - Never: a `FILE_MISSING` at any path.
  - Refused for good when untracked: anything under `policy/`, `positions/`, `reports/`, `runs/` and `.capdesk/`; anything under `imports/` outside the mappings class; `policy.yaml`, `instruments.yaml`, `unknowns.yaml`, `.gitignore` and `.gitattributes`; any `prices/` path outside the class shape; and `strategy.md`, unless the owner approves proposal A.
- **`FILE_UNTRACKED`, core-managed, not adoptable when new** (every core path today): `the core manages this location and ledger adopt cannot record a new file here: move it out of the book, then run the command again`.
- **`FILE_UNTRACKED`, core-managed, adoptable when new** (prices shape from CAP-086, mappings shape from CAP-089; the hint ticket does not add it): `the core manages this location: record it with capdesk ledger adopt, or move it out of the book`. So there are four hint classes now and five after CAP-086. This amends ADR-0004 item 6. ADR-0004 was not edited (outside this subtask's file list); the Orchestrator may add a one-line pointer there.
- **`FILE_MODIFIED`.** The config (and each class once its ticket lands) keeps the adopt hint. Every other path gets `restore it from git; ledger adopt cannot record a change to this file`.
- **`FILE_MISSING`:** `restore it from git; ledger adopt cannot record a deletion`.
- **The step 2a warning hint:** `run capdesk doctor and follow the hint of each listed path: record an allowed edit with capdesk ledger adopt <path>, restore a changed or deleted file from git, or move a new file out of the book; then run the command again`. The message and the shape are unchanged.
- **New `NOT_ADOPTABLE` row, "new strategy"** (`strategy.md` with `FILE_UNTRACKED`, any type; rule 5 split):
  - message `strategy.md is not in the ledger, and only an edit of a recorded strategy.md can be adopted`;
  - hint `move it out of the book, then run the command again; a new strategy.md comes only from capdesk artifact submit --kind strategy`.

  The not-regular row keeps its text for a `FILE_MODIFIED` `strategy.md` and for a failed rule 6 read. `ADOPT_ROWS` goes from 12 to 13.
- **Policy row hint:** `restore it from git, or move it out of the book if it is new; change the policy with capdesk policy set`. The reason: `init` writes no `policy.yaml`, so a hand-copied one is untracked, as in ADR-0026's `policy show` case.
- **Unchanged.** The master and core-file rows: `init` ledgers those files, and a deletion is never adopted, so they cannot be untracked. The other rows already offer to remove or move a new file. `OWNER_EDIT` and `CHAIN_BROKEN` are unchanged.

**Within the rules: YES** for every ruled change. Each one is a message or hint correction (ADR-0007: messages may improve), or a split of one `NOT_ADOPTABLE` row into two with the same code. Nothing new is refused or accepted. Codes, exits, order and shapes are unchanged. The gf-arch52 rollback names this kind of change: an amendment, docs and tests.

**Owner question (not ruled): proposal A, adopt a new `strategy.md`.**
- Under A, an untracked `strategy.md` goes through rule 6: a bounded no-follow read, at most 1 MiB, and fatal UTF-8.
- It accepts a file the table refuses today, so it is a rule change. The Architect recommends A, on design §9: `strategy.md` is the one owner-written file, and `init` writes none.
- UNKNOWN - verify: whether artifact submit, the strategy digest or ADR-0023 expects a prior strategy entry in the ledger. None is built at local main 8d13e89.
- If A is approved before the hint ticket is planned, it folds into that ticket.

**Ticket for BA/PM** (after CAP-009 merges; on the M0 exit path). ADR-0011 Consequences (gf-arch58) holds the full list.
- src/core/book/scan.ts: `MODIFIED_HINT`, `MISSING_HINT`, `UNTRACKED_CORE_HINT`, `untrackedHint`, and a hint choice by path for `FILE_MODIFIED`.
- src/core/book/writer.ts: the `OUT_OF_BAND_PENDING` hint.
- src/core/book/adopt.ts: `ADOPT_ROWS` (the new row and the policy hint), the rule 5 split, and the class shape exported for scan.ts so the two cannot drift. doctor.ts: no change.
- docs/commands.md: the doctor hint list, the step 2a paragraph, and the `ledger adopt` table.
- Pinned tests: test/core/book/adopt.test.ts (rule 5 test, the row pins, 12 to 13); test/cli/cap009-qe.test.ts (its docs drift guard walks `ADOPT_ROWS`); test/cli/out-of-band-write.test.ts and test/core/book/rule-f.test.ts (warning hint); test/cli/{doctor,cap008-doctor-qe,cap008-doctor-qe2,doctor-unsearchable,out-of-band-read,positions-diff}.test.ts (doctor hint literals). The Tech Lead confirms the list with `git grep`.
- New tests: the hand-made `strategy.md` loop (doctor hint, write hint, adopt row, move out then the write exits 0); an untracked file in each core directory; FILE_MODIFIED on instruments.yaml against the config; FILE_MISSING; a hand-copied policy.yaml; and a pin that no other fixed hint names `ledger adopt`. A docs drift guard for the doctor hints is recommended.
- CAP-086 and CAP-089 each gain one criterion: their class shape moves to the adoptable hints.

## Item 2: CAP-094 `\x18` weight. Confirmed, ADR-0001 P4 row amended
- **Words added:** "(gf-arch58) It then adds the block ws weight, 15, whatever the mode before it: `- [a\n- b\n` counts 357, not the 362 that the flow ws weight would give."
- **Evidence:**
  - Both calibration probes add 15. gf-arch50 prepass.mjs has `else if (t === "\x18") { depth = 0; u += W.b.ws; }`, and gf-arch57 p4.cjs has `{ depth = 0; sum += W.ws[0]; }`.
  - The weight-fit counter count2.mjs files `\x18` as block "other". None of the 43 fit shapes in data1m.jsonl holds one (0 "other" counts), so the fit does not constrain the weight.
  - Re-run (bounded): yaml 2.9.1 tokens for `- [a\n- b\n` are [\x02, -, ␠, [, \x1f, a, \n, \x18, -, ␠, \x1f, b, \n]. The sum is 357 with 15, 362 with flow ws 20, and 342 with 0. This matches the TL's pinned 357.
- **The fixture point is confirmed and added to the row.**
  - test/cli/positions-diff-heap.test.ts: the builder copied from local main 8d13e89 at bound 16777216 gives v1 284342 rows, 16777216 bytes, 1546.75 units, and v2 284341 rows, 1546.74 units. Both are over 1408.
  - A binary search in the same builder shape (lower-case accounts, source "x") gives at most 258835 rows, 15272191 bytes, 1407.996 units. 258836 rows gives 1408.002.
  - The ADR row now names the fixture and the re-base as a declared assertion change. The owner signs it off, per the TL plan.
- **Within the rules.** This is a clarification of the owner-approved P4 rule. P4 is not built, so no file changes outcome.

## Probe hygiene
- Scratch build: `git archive main` (8d13e89) of src and the tsconfig files into the scratchpad (arch58/build), with node_modules symlinked from the main checkout, then tsc.
- Each node command ran under `timeout 300` and `--max-old-space-size=4096`. maxRSS was 601 MiB. No yaml `Node.toString()` call was made.
- No background process was started.
