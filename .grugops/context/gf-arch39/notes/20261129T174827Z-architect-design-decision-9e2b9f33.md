---
id: 20261129T174827Z-architect-design-decision-9e2b9f33
kind: decision
by: architect-design
at: 2026-11-29T17:48:27.566Z
verified_by: 
confidence: high
refs:
  - ADR-0006
  - CAP-067
supersedes: 
seal: sha256:fbc4b357756a21edab8cb0e7a7b4028f53bfba4762267cd7247ac536e4817909
---

Architect ruling gf-arch39: CAP-067 Tech Lead item B2, the 16 MiB version read bound (ADR-0006 gf-arch22 item 4, bullet "(gf-arch32) Output and read bounds").

Sources: Tech Lead note 20261129T173903Z-tech-lead-decision-cb5ce5f3 (B2) and its estimate script; ADR-0006 gf-arch32; CAP-067.md; main 58227f0 through `git archive` into the scratchpad, built with the repo's tsconfig.build.json. I read src/core/positions/version.ts, store.ts, csv.ts, rows.ts, src/core/model/yaml.ts, escape.ts, src/core/book/read.ts and input-file.ts. Nothing was written to the repo except the ADR-0006 lines below.

## Measurement (the repo's own buildScoped + serializeVersion, main 58227f0, Node 26.12.1)
One account, built into an empty book, rows written as one generic CSV (header plus rows) of at most 1048576 bytes:
- 1-char ASCII account, short rows `A,position,<base36 id>,1,1,USD` (45645 rows): 4882997 bytes, 4.66 times the CSV. This matches the TL's 4882983 bytes; the 14-byte gap comes from the origin strings.
- U+0001 account: 5019938 bytes (4.79). U+0085 account: 4898208 bytes (4.67).
- 50 U+0085 account: 3493210 bytes (3.33). 50 U+E0001 account: 2865754 bytes (2.73).
- cash rows only (at most 17576, one per currency): 1037298 bytes from 228517 bytes of CSV (4.54).
- Rows mapped by `symbol` (the same path as `isin` or a saved mapping), where the stored instrument id comes from the master: 17-char ids give 5659086 bytes (5.40), 65-char ids 7850094 bytes (7.49), 257-char ids 16614126 bytes (15.84). The instrument id pattern has no length cap.
- Carry-forward, one max short-row import per account: 1 account 4723228 bytes, 2 accounts 9446255, 3 accounts 14169213, 4 accounts 18892171 (over 16 MiB), 5 accounts 23615129.
- Parse cost. `parseVersion` on 16152326 bytes: ok, 4.4 s, heapUsed 1105 MiB, rss 1642 MiB. The default heap_size_limit is 4192 MiB on this machine. On 14169213 bytes: 3.7 s and about 1 GB. On 23615129 bytes: 6.4 s and 1662 MiB.
- Policy half (estimate; CAP-010 is not on main). `parseBook` expands YAML aliases within its alias limit. A 159679-byte input with one anchored list and 99 aliases parsed ok and re-serialised to 20889688 bytes (130.8 times). Whether policy schema 1 accepts that much repetition (aliased vehicle lists across sleeves) is `UNKNOWN - verify`.

Scripts: scratchpad meas/measure.mjs and meas/heap.mjs. The TL's estimate is reproduced.

## Ruling
1. The per-version read bound stays 16777216 bytes (`VERSION_FILE_MAX_BYTES`). It is not raised, and its message `the stored version is larger than 16777216 bytes` is unchanged.
   - gf-arch32 assumed that a version is bounded by one input times a ratio. It is not. Its size grows with the number of accounts (carry-forward) and with instrument id length (master mapping). So no read bound covers the writers by headroom, and raising the bound to 32 MiB or 64 MiB would not close the gap.
   - A higher bound also costs memory: about 70 bytes of heap per stored byte at parse time. 16 MiB is about 1.1 GB, and 32 MiB would be about 2.3 GB, past the default heap of a smaller machine. The bound exists for memory (N4).
   - This departs from the letter of the gf-arch32 clause ("the bound is raised"), but the clause's premise turned out wrong. The clause authorises an amendment on this exact measurement. Keeping 16 MiB changes no behaviour that was ruled and is being built.
2. CAP-067 criterion 4: the limit becomes 6291456 bytes (6 MiB) per costliest single-input shape, in place of 4194304.
   - It is a regression guard on the per-input ratio (the measured worst is 5019938 bytes). It is not a bound on what the core writes.
   - The policy half waits for CAP-010.
3. Must the read bound cover the largest version the core can write? Yes. That is the CAP-072 principle: the core never writes what its own read refuses. Since the write side is unbounded, the only way to hold it is a write-side cap equal to the read bound. That cap is a rule change (below), so it is a proposal and not ruled here.

## Write-side worst case
- One write merges exactly one input onto the head:
  - an import is one CSV for one account;
  - a manual batch (CAP-020) is one trades file that names one or more accounts;
  - `policy set` (CAP-010) is one policy file.
- The head carries every other account forward byte-identical. So the number of accounts in one version is unbounded: each import for a new account adds one.
- Per account:
  - one 1 MiB CSV gives up to about 5.0 MB with instrument-id rows;
  - with master-mapped long ids there is no constant bound (15.8 times at 257 chars).
- Four max accounts already pass 16 MiB.
- Policy: alias expansion can multiply a small file many times (measured on the parser; the schema fit is UNKNOWN - verify).

## Proposal (rule change; for the owner or the Orchestrator under the owner's delegation; ADR not edited for it)
P1. A version write cap equal to the read bound.
- Every version writer serialises the version and then compares `bytes.length` with `VERSION_FILE_MAX_BYTES`, imported from src/core/book/read.ts so the two can never differ. This happens before the self-parse check and before anything is written.
  - The writers are storeScopedVersion (positions import and positions add) and CAP-010's policy writer.
- Above the cap:
  - exit 2, one error, nothing written (NFR-10), the same on a dry run;
  - proposed new code `VERSION_TOO_LARGE`;
  - message `the new version would be larger than 16777216 bytes`, fixed ASCII with no row, account or path text;
  - hint `a version holds every account's rows; the limit is 16777216 bytes (16 MiB)`.
- Why it is a rule change:
  - it sets a new product limit (a ceiling on book size);
  - it adds a code to the contract (ADR-0026, the CAP-006 registry, docs/commands.md).
- Who is affected today: nobody. At 58227f0 storeScopedVersion has no caller, and `policy set` is not merged, so nothing accepted today is refused. A real one-owner portfolio is far below the cap: about 16 MiB holds roughly 150000 short rows.
- Recommendation: accept. If accepted, the Architect amends ADR-0006 (the rule) and ADR-0026 (the code).
  - BA/PM places the positions half in one small new ticket. It takes CAP-067's hard-prerequisite rule: merged before CAP-017 or CAP-020 is pulled. It touches only store.ts, codes.ts and docs/commands.md, so CAP-067 stays S and unchanged.
  - BA/PM adds one criterion to CAP-010 for `policy set`.
  - Alternatively, BA/PM may fold the positions half into CAP-067 as a criterion 6, at the cost of growing its scope past read.ts and versions.ts.
- Rejected:
  - raising the read bound: it does not bound the writers, and it costs memory;
  - capping the account count or the instrument id length: indirect, and still unbounded by rows and ids, and an id cap needs a master schema change;
  - a streaming parse: a large change for no M0 need.

## Parts that are and are not rule changes
- Read bound kept at 16 MiB: not a rule change. No behaviour changes from the accepted ADR.
- Criterion 4 limit from 4 MiB to 6 MiB: not a rule change. It is a test threshold inside the gf-arch32 clause.
- Write cap (P1): a rule change. It adds a new refusal and a new code. Nothing reaches it yet. Owner or Orchestrator decision.
- The writers keep "do not check it" until P1 is ruled. The gap is unreachable until the first CLI caller of a version writer (CAP-017, CAP-020, CAP-010).

## ADR-0006 lines added (marked "(gf-arch39)")
- Status: a new "Amended 2026-11-29 (Architect/Design, subtask gf-arch39)" paragraph.
- Under "Why 16 MiB for versions and not 64 KiB", after the gf-arch32 UNKNOWN sub-bullet, three sub-bullets:
  - "(gf-arch39) The measurement (CAP-067 B2)";
  - "(gf-arch39) The read bound stays 16777216 bytes and is not raised";
  - "(gf-arch39) The write side is open".
- The gf-arch32 text is kept as history.

## CAP-067 wording for BA/PM
Criterion 3: unchanged, word for word. The bound stays 16777216, the 16777217-byte and 16777216-byte fixtures stay, and the message `the stored version is larger than 16777216 bytes` stays.

Criterion 4, replace with:
"4. (The per-input size check, ADR-0006 gf-arch39) **Given** a synthetic change scoped to one account, built into an empty book with `buildScoped(null, null, change)`, whose rows written as the generic CSV (header plus rows, LF line ends) total at most 1048576 bytes, in each of three shapes: (a) a 1-character ASCII account and short rows `A,position,<id>,1,1,USD` with the shortest unique instrument ids; (b) the same rows with the account U+0001; (c) the account of 50 U+0085 characters, **when** `serializeVersion` builds the version, **then** the test records each byte size and asserts each is at most 6291456 bytes (6 MiB). At 58227f0 they measure about 4882997, 5019938 and 3493210 bytes. Fixtures hold no unpaired surrogate. This assert guards the per-input ratio. It is not a bound on what the core can write, which grows with the number of accounts (ADR-0006 gf-arch39). The policy half waits for CAP-010. It is not written here, and no skip is added. If an assert fails, this ticket stops, and the Architect amends ADR-0006 before it merges."

Scope bullet "The 16 MiB check", replace with:
"**The per-input size check (ADR-0006 gf-arch39).** This ticket measures the costliest single-input position versions against 6 MiB (criterion 4). The read bound stays 16777216 bytes. A write-side cap is not in this ticket. It is proposed to the owner (context `gf-arch39`), and if accepted it is placed by BA/PM before CAP-017, CAP-020 or CAP-010's `policy set` is pulled."

Readiness and NFR lines: "4 MiB" becomes "6 MiB (per input)".

## Merge effect
- CAP-067 can merge on this ruling. B2 is answered: no constant changes, and the T6 threshold becomes 6291456 with the three shapes above.
- P1 does not block CAP-067. It blocks CAP-017, CAP-020 and CAP-010's `policy set` until it is ruled.

## For Security/NFR (observation, not ruled)
- At the 16 MiB bound, one version parse holds about 1.1 GB of heap for about 4.4 s. That is within the 4192 MiB default heap measured here, but it is large.
- The residual is unchanged: readVersion's per-candidate problems are uncapped (TL scope).
