---
id: 20261127T221603Z-system-analyst-observation-823d9e2c
kind: observation
by: system-analyst
at: 2026-11-27T22:16:03.385Z
verified_by: 
confidence: high
refs:
  - EPIC-001
  - FEAT-002
  - FEAT-003
  - req:FR-01
  - req:FR-02
  - req:FR-03
  - ADR-0007
  - ADR-0009
  - ADR-0012
  - ADR-0013
  - ADR-0014
  - ADR-0017
  - ADR-0018
  - NFR-10
  - NFR-11
  - memory-bank/plans/features/FEAT-002.md
  - memory-bank/plans/features/FEAT-003.md
supersedes: 
seal: sha256:1541f8c9da1a368cab87c0477dde204811b6ba0bb101e5038e40d804aa05c248
---

M0 behavior map refresh, part 2 of 3: setup and update, imports, trade batches (FEAT-002, FEAT-003). System Analyst, subtask gf-analysis2. This replaces the matching parts of gf-analysis note 20261127T214007Z-system-analyst-observation-9d8ffd9c. Full tables: the `## Behavior` sections of FEAT-002.md and FEAT-003.md.

SETUP (owner decisions 9, 10, 15; ADR-0009, ADR-0012, ADR-0013, ADR-0017)
- Precondition: a book from `init`, plus `adapter generate`. The example inputs are preset choice, instruments, one CSV per account (at least 2) and prices. Preset only. The single preset's values are owed by the owner (CAP-013).
- Order: `run start` (handles RUN_OPEN and OUT_OF_BAND_PENDING) -> Strategist drafts strategy, policy, digest, profile and instruments in scratch. The preset writes excess_must_be_labelled false and the stale thresholds 7/45 explicitly -> `policy validate <policy> --instruments <instruments>` -> Compliance on the drafts -> owner gate 1, item by item -> `instruments set` (SLEEVES_UNCHECKED; sleeve and exposure unknowns queued in the same change set) -> `policy set` (two-way sleeve check; defaults materialised) -> submit strategy, strategy-digest and profile. Each of these writes carries the owner's words via --approval-file -> the Bookkeeper imports first positions per account (dry run -> Compliance -> gate 2 -> apply with --expect-head) -> Compliance PASS on each stored strategy, digest and profile artifact -> `run finish` -> closing message.
- Testable end: the ledger-replay check finds exactly one approval record per confirmed item, including each positions apply. Version 1 has parent null. The manifest shows status finished.
- Derived rule: because each apply is bound to its own dry run's head (ADR-0014), a multi-account setup is one dry-run, Compliance, gate and apply cycle per account, in sequence (SA-Q35 asks BA/PM to confirm the owner experience).
- A FAIL on a stored, owner-approved strategy, digest or profile is revised by a new gated submit with `supersedes`. The owner approves the revised item again, up to 3 submissions per chain.

UPDATE (owner decision 8; ADR-0007, ADR-0009, ADR-0014)
- Dry run with --source (default generic), optional --map and --as-of (the date the owner says holdings are true) -> data.head -> Bookkeeper quotes the diff -> Compliance -> owner gate -> apply with --expect-head and --approval-file. The version gets accounts[] per-account as_of and origin.source. The mapping is saved on apply.
- A refused import writes nothing and lists every failing row: errors[] ROW_UNMAPPED, plus data.unmapped[] with instrument_draft (owner-only fields null), add_command, map_command, and data.retry_command. Route: draft -> `instruments set --dry-run` -> owner confirmation -> `instruments set` -> retry dry run, or `--map` for an instrument that already exists.
- Decided edges: NO_CHANGE when rows and as-of are both the same; a new version when the rows are the same but the as-of is later; AS_OF_BEFORE_HEAD; HEAD_MOVED; MAPPING_CONFLICT; INSTRUMENT_UNKNOWN; AMBIGUOUS_ISIN/SYMBOL. Duplicate rows and a row currency that differs from the master are refused (BA/PM rule); their error codes are not named yet (Architect).

CONVERSATION PATH, positions add (owner decision 12; ADR-0018)
- The owner states every figure, and the Bookkeeper only transcribes them into a batch of quoted decimal strings. The dry run returns gross, cash_change and before/after rows, which the Bookkeeper quotes. Then Compliance -> owner confirms -> apply with --expect-head and the approval. One version per batch; a batch may span several accounts, and only the rows it names change. Exact BigInt arithmetic. accounts[].as_of is not advanced (Architect default).
- Refusals: INSTRUMENT_UNKNOWN (with the instruments set hint), ACCOUNT_UNKNOWN, CURRENCY_MISMATCH, POSITION_NOT_HELD, QUANTITY_EXCEEDS_HELD, DECIMAL_STRING_REQUIRED, TRADES_EMPTY, AS_OF_BEFORE_HEAD. CASH_NEGATIVE is a warning.
- Still open: partial-sell cost basis (owner; CAP-020 BLOCKED); opening balances stated in chat (impossible in M0 because of ACCOUNT_UNKNOWN); cross-currency settlement; `positions close`. `positions close` is in FEAT-003 scope but in no ADR command list.
