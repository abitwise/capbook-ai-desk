---
id: 20261218T132203Z-architect-design-decision-6ca94fea
kind: decision
by: architect-design
at: 2026-12-18T13:22:03.540Z
verified_by: 
confidence: high
refs:
  - CAP-046
  - ADR-0036
  - ADR-0010
  - ADR-0017
  - ADR-0030
  - NFR-15
  - NFR-01
supersedes: 
seal: sha256:91116dd7514099464e002133b81e78b2706f73a885527b03a9b744121f9c77b5
---

CAP-046 design items A-046-1 to A-046-3 (task arch-046-041, 2026-12-18), answering BA/PM note 20261218T131235Z-ba-pm-decision-f785c714. Code read at main 0bf5db89. Record: memory-bank/50-decisions/ADR-0036-changes-stale-inbox-reads-and-adapter-rerun.md, decisions 1 to 4. Pointer lines added to ADR-0010 and ADR-0017 Status (no accepted text edited).

A-046-1 (account ages), accepted, ADR-0036 decisions 1 and 2.
- compute gains the data key `accounts`, right after `prices`. It holds one entry {account, as_of, age, stale} per positions accounts[] entry, sorted by account (byCodeUnit), [] when empty, "as is" under WEIGHTS_UNAVAILABLE. age = civilDays(as_of, asOf), the same function the price ages use. stale = age > monitoring.stale_positions_days (strictly greater). This is allowed by ADR-0017 decision 12, "later tickets add keys".
- It is computed in computeFigures, in the one read path. computeRead already holds pos.version.accounts and drops it today. So there is no second read and no second age function.
- A negative age (an --as-of before the snapshot; compute does not check this today) is shown as computed and is never stale. Whether compute should warn about it is a separate BA/PM question, not added here.
- Text mode: one line per entry after the rate lines. The account id is quoted. Existing lines keep their bytes.
- Declared existing-test edits that loosen nothing: the KEYS list in test/cli/compute.test.ts, test/fixtures/compute/{example,cash-sleeve,no-cash-sleeve,concentration}.golden.json, and example.golden.txt and concentration.golden.txt (new lines only). QE/E2E approves them under owner rule 2e23f8ee. docs/commands.md gains the key.
- render stale builds its rows only from compute data:
  - closes: data.prices.closes, plus each instrument with PRICE_NEVER rows in data.unvalued.positions, once, as missing;
  - FX: data.prices.fx, plus each currency with no rate, as missing. That currency is the close currency (from closes) of each FX_NEVER position row, and the own currency of each FX_NEVER cash row;
  - accounts: data.accounts.
  Criterion 13 can extend to the account rows.

A-046-2 (FIGURE_OUT_OF_RANGE in the inbox): OWNER ITEM D-046-1, proposed (ADR-0036 decision 3).
- Plain question for the owner: a holding whose price or amount is so far out of range that the desk cannot value it is already left out of the weights and listed in coverage, like a holding with no price. Should the inbox count it with the other unvalued holdings?
- Recommendation: yes (option A). The owner must act on it as on a missing price. The inbox count then equals coverage M - N and the N of every "Excludes N unvalued holdings" line. No ref changes: the reason reads only positions=, prices= and the policy's base currency.
- Option B (no): keep PRICE_NEVER and FX_NEVER only. The inbox line then needs a narrower label than "unvalued holdings".
- The draft replacement sentence for the ADR-0010 inbox row is in ADR-0036 decision 3.
- Until the owner answers, the accepted text stands. The Tech Lead plans one reason filter with a FIGURE_OUT_OF_RANGE fixture. Planning need not wait. The golden files and criterion 13 need the answer before the build.

A-046-3 (default base read), accepted, ADR-0036 decision 4.
- Read rule:
  - List runs/ once (ADR-0030 decision 4). An unlistable runs/ is one FILE_MODIFIED, file runs. A missing runs/ gives base none.
  - Open only run ids ending in -status, highest first, through readManifest. setup and update manifests are never opened.
  - RUN_NOT_FOUND (a folder with no manifest): pass over.
  - finished: stop; base = its positions, or none when that is null.
  - open, failed or abandoned: pass over.
  - A readManifest FILE_MODIFIED fault: REFUSE, as the sole error, with no block. Skipping would silently compare against an older pack. The remedy needs no write: --since <id> or --since none reads no manifest.
  - No candidate left: none.
- The workflow is taken from the run id. The manifest's workflow field is not consulted.
- This is one finder function beside findOpenRun. It keeps only status and positions.
- Read order: heads (POSITIONS_HEAD_NONE), then the base (--since resolver or the walk), then the version files in positions diff's order. The head version is always read, also when the base is none or equal to the head (criterion 14).
- NFR-15: manifests are parsed one at a time and dropped before any version is read. So the peak is max(one 16 MiB manifest, the two versions), not their sum.
- Manifests opened = 1 + the open, failed or abandoned status runs above the latest finished one (normally 1 or 2). No cap, because a cap gives a silent wrong base. The wall time is recorded, never asserted.
- Suggested extra heap case for criterion 16: no --since, with the latest finished status manifest at the full write tier, and the versions at their bound.

Candidate cases for BA/PM: ADR-0036 Consequences. Not changed by me: the ticket and the board.
