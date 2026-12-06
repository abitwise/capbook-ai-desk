---
id: 20261129T200036Z-architect-design-decision-05c08507
kind: decision
by: architect-design
at: 2026-11-29T20:00:36.937Z
verified_by: 
confidence: high
refs:
  - NFR-15
  - ADR-0006
  - CAP-010
supersedes: 
seal: sha256:0f15bcda69831922da38e5e64d00f45c099a227d6087a0418843af4c3d0a905e
---

Architect/Design, subtask gf-arch44. Ruling on the CAP-010 engineer's NFR-15 finding (context `cap-010`, note 20261129T194040Z-software-engineer-decision-063a3f62, section "NFR-15" and the FINDING bullet). Inputs: NFR-15 (gf-arch41), ADR-0006 gf-arch39, gf-arch41, gf-arch42 and the write cap (gf-arch39, owner-approved 2026-11-29), CAP-010 at dddab88 (readStoredPolicy, readVersion, test/cli/policy-heap.test.ts). Nothing committed. No ticket, board, queue or code edited.

## Result
DONE. The answer has two parts, and the second one is wider than the finding.
1. Files the core writes meet NFR-15, positions and policy both. The gf-arch39 short-row shape is not the worst position shape. Cash rows only need more heap, but they still complete under 1536 MiB.
2. Files the core did not write do not meet NFR-15, for any kind and at any byte bound above about 3 MiB. This is because the read parses the whole file before it checks the schema. A lower policy bound (option a) would not close this gap, so I do not recommend it. My recommendation is P3: restate the NFR-15 target to the files the core writes, and have the owner accept the hand-placed-file gap as a known risk. P4, a parse-work bound, is the later real fix.

## Measurements (scratch, not ticket evidence)
Setup: Node 26.12.1 on Linux. Each run was a child `node --max-old-space-size=1536` unless another limit is named. Positions ran on the main a5ee32c dist and policy on the CAP-010 dddab88 dist, each in a detached scratchpad worktree that was removed afterwards. Fixtures were built at measure time and deleted afterwards. maxRSS includes memory outside the heap and is evidence only.

Position versions the core writes (`serializeVersion`, then `parseVersion`):
- gf-arch39 short rows: 1 account, 155341 rows, 16777197 bytes. Completes in 6.4 s, maxRSS 1263 MiB. It also completes under 1280 MiB with the same maxRSS, so the GC was never under pressure.
- Cash rows only: 17 one-character accounts, three-letter currencies, `amount: "1"`, 284340 rows, 16777149 bytes. Completes in 6.7 s, maxRSS 1498 MiB. Under a 1280 MiB limit it completes (maxRSS 1373 MiB). Under 1152 MiB it aborts. So the peak live heap is between 1152 and 1280 MiB, which leaves about 17 to 25 per cent headroom. NFR-15 assumed 35.
- Accounts entries only: 350379 accounts, 16770533 bytes. Completes in 13.0 s, maxRSS 1401 MiB.
- Store-path model (one parsed version kept live while a second is parsed): short rows complete with maxRSS 1322 MiB, cash rows with maxRSS 1549 MiB.
- Cash rows only is the densest shape the core can write. Each import of at most 1 MiB is one account with up to 17576 cash rows, and 17 imports reach the 16 MiB write cap.

Policy, CAP-010 dist (`policy show` and `policy validate` with no file; the book as test/cli/policy-heap.test.ts builds it, with a 16777210-byte JSON-flow master and state.yaml and config.yaml at 65536 bytes):
- head of 8388604 bytes (246713 sleeves): show exit 0, 13.5 s, maxRSS 1206 MiB. validate exit 0, 38.3 s, maxRSS 1727 MiB.
- head of 6291450 bytes (185032 sleeves): show exit 0, 9.6 s, maxRSS 1232 MiB. validate exit 0, 17.8 s, maxRSS 1668 MiB.
- head of 99982 bytes with the same 16 MiB master: validate exit 0 under 1536 MiB (27.9 s, maxRSS 1670 MiB) but aborts under 1280 MiB. Most of validate's memory is the master, which is a hand-written JSON-flow file. There is no master writer yet (CAP-011).
- Canonical policy shape at 16777187 bytes (493446 sleeves): `parseBook` alone aborts. This reproduces the engineer's result.

Files the core did not write (`parseBook` or `parseVersion` on a5ee32c):
- a schema-valid flow-style position version (`{account: a,currency: AAA,amount: "1"}` rows), 16776250 bytes: `parseVersion` aborts after 26 s.
- a flow list of zeros `[0,0,...]`: completes at 1048574 bytes (maxRSS 597 MiB), 2097150 bytes (1096 MiB) and 3145726 bytes (1584 MiB). It aborts at 4194302 bytes.
- Why this matters: `readVersion` checks only the size bound and the name hash before the parse. `readInstruments` checks only the size. A hand-placed file can be written in any YAML style, schema-valid or not, and it is parsed in full before any schema check.

## 1. Is the positions shape safe?
- For versions the core writes: yes. The densest shape the core writes is cash rows only, not the gf-arch39 short rows. It completes under 1536 MiB, with about 17 to 25 per cent headroom instead of 35. Holding two parsed versions also completes (maxRSS 1549 MiB). So the store path probably meets NFR-15, but with a thin margin. Whether CAP-017, CAP-020 and CAP-062 meet it as built stays `UNKNOWN - verify` until their own measurements.
- For hand-placed position heads: no. A flow-style schema-valid head of 16 MiB aborts. This falls under the P3 accepted risk. It is the same gap as the policy one, not a separate issue.
- Ticket impact (BA/PM words it; I edit no ticket):
  - CAP-074: the boundary test is unchanged. If its accepted 16777216-byte case also counts as NFR-15 evidence (criterion 2), its fixture must be cash rows only.
  - CAP-017, CAP-020 and CAP-062: their NFR-15 measurement uses cash rows only. CAP-062 parses two such versions.
- Edit within the rules (made): NFR-15 "Verified by" now names cash rows only in place of the gf-arch39 short rows, and "Why 1536 MiB" records the smaller headroom. The target itself is unchanged.

## 2. The options
- (a) A policy-specific read bound. **Rejected as the fix.**
  - It changes what the tool refuses: an intact policy version between the new bound and 16 MiB would be refused. So it is an owner rule change (gf-arch41 "Conditional, for later").
  - It closes only the engineer's case, a canonical dense policy. A hand-placed file of 4 MiB in a dense YAML style still aborts (the zeros list above). A flow-style policy version is denser per byte than the canonical one, so at 8 MiB it may also abort. That is `UNKNOWN - verify` (not measured).
  - The core gains nothing from it: policy set builds at most 6290469 bytes and at most about 52000 sleeves from a 1 MiB input. That is far below the abort point in bytes and in nodes.
  - Fallback, only if the owner wants it as cheap hardening anyway:
    - value 8388608 (8 MiB), measured passing above;
    - one constant `POLICY_VERSION_MAX_BYTES` in `src/core/book/read.ts`;
    - check point: `readVersion` for kind `policy` reads at most the bound plus 1 bytes, before the hash and the parse, exactly like the existing 16 MiB check;
    - existing code `FILE_MODIFIED` naming the version path, `message: the stored version is larger than 8388608 bytes`;
    - policy set's write cap becomes the same constant, so the core never writes what it refuses to read. `VERSION_TOO_LARGE` stays, with `message: the new version would be larger than 8388608 bytes` and `hint: a policy version holds the whole policy; the limit is 8388608 bytes (8 MiB)`. The position writers keep 16777216 and their hint.
    - ADR lines that would change: ADR-0006 item 4 "A stored version, the bound" (per kind), the gf-arch42 policy-half bullet, "The write cap" check bullet; the ADR-0026 `VERSION_TOO_LARGE` row and section (message and hint per kind); ADR-0004 gf-arch24 item 141 (the bound list); NFR-15 target.
- (b) Restate the NFR-15 target. **Recommended, as P3 below.** It refuses nothing new, but it narrows a quality target and accepts a risk. Only the owner can accept a risk, so it goes to the owner.
- (c) A lighter parse, or a bound on parse work. **The real fix, but not now.** A byte bound cannot fix this, because heap per byte depends on the YAML style, and a hand-placed file chooses its own style. A streaming token count before `parseBook` builds the document would bound the work whatever the style. That count could use the `yaml` Lexer, which yields token strings and builds no nodes. Proposed as P4. It needs its own design subtask: setting the budget needs a measurement, and a canonical 16 MiB cash version (about 2.0 million nodes, computed from 284340 rows of 7 nodes) is already near the point where a list of zeros aborts (about 2.1 million scalars at 4194302 bytes). So the budget interacts with the owner-approved P1 write cap.

## PROPOSAL P3, for the owner
Restate the NFR-15 target to the files the core writes, and accept the hand-placed-file gap as a known risk until P4.
- Target, restated: "one capdesk command process completes with `--max-old-space-size=1536` when every book file it parses is the largest file the core writes, in the densest shape the core writes:
  - a position version of 16777216 bytes (the write cap), cash rows only;
  - a policy version of 6291456 bytes (CAP-010 criterion 24's limit; it covers every input of at most 1048576 bytes), the most sleeves with short ids;
  - `.capdesk/state.yaml` and `.capdesk/config.yaml` at 65536 bytes;
  - `instruments.yaml` at its 16777216-byte bound, in the shape its writer (CAP-011) writes. Until CAP-011, the JSON-flow master of the CAP-010 test stands in, which is conservative.
  A file the core did not write is outside the target."
- Accepted risk: a hand-placed or hand-edited book file of more than about 3 MiB, written in a dense YAML style, can make a command that reads it crash with a V8 out-of-memory abort (SIGABRT or exit 134, no JSON result) under a 1536 MiB heap. Nothing is written, because every reader and writer parses before writing, so the book is unchanged. Only someone who can already write the book can place such a file. Security/NFR rates it at the CAP-010 gate.
- Until when: until P4 ships. The owner schedules P4. At the latest it ships before the first ticket that runs a book-reading command unattended is pulled.
- Rule change? Nothing the tool refuses changes. It is still an owner decision, because it narrows an NFR target and accepts a risk.
- If yes: NFR-15 "Target" and "Known gap" are rewritten as above. ADR-0006's gf-arch41 NFR-15 line changes "with every parsed version at 16777216 bytes" to "with every parsed file at the largest size and densest shape the core writes", marked "(gf-arch44, owner-approved <date>)". No other ADR line changes. The write cap and every read bound stay.

## PROPOSAL P4, for the owner (later, design first)
A bound on parse work for every `parseBook` call: a streaming token count before the document is built, which refuses above a fixed node budget with each caller's existing parse-failure code (`FILE_MODIFIED`, `CONFIG_INVALID`, `YAML_MALFORMED`). This is a new refusal, so it is an owner rule change. A design subtask sets the budget and its interplay with the write cap before anything is built. It is not ruled here.

## 3. CAP-010 in its rework round
CAP-010 already has one rework item: drop the `parseBookNoAliases` seam once CAP-075 merges. Add this to the same round, so CAP-010 is reworked only once.
- If the owner approves P3, BA/PM adds this criterion:
  "26. (gf-arch44, P3 owner-approved <date>; NFR-15 as restated) **Given** a book whose policy head is a self-named version built with the core serializer, holding the most sleeves with 5-character ids whose version is at most 6291456 bytes (the test asserts at least 6000000 bytes), an `instruments.yaml` of at least 16777088 bytes, and `.capdesk/state.yaml` and `.capdesk/config.yaml` of 65536 bytes each, **when** `capdesk policy show --json` and `capdesk policy validate --json` (no file) each run in a child `node --max-old-space-size=1536` process, **then** each child exits normally and the command returns exit 0, not a heap abort. **And** `policy set` of the costliest 1 MiB input (one sleeve id of raw U+007F) in the same child setup returns exit 0. maxRSS and wall time are recorded, never asserted. The timeout is declared, and the test is never skipped."
  - In test/cli/policy-heap.test.ts, the 16 MiB head case becomes the 6291456 case above, with its exits asserted. The 16 MiB measurement is not kept in the suite: it costs about 25 s of aborting children and proves only the accepted gap, which this note and the engineer's note record.
- If the owner says no, or has not ruled when CAP-010 is otherwise ready:
  - CAP-010 ships test/cli/policy-heap.test.ts as it is at dddab88, as recorded evidence (exit or signal, maxRSS and wall time, nothing asserted but the fixture sizes).
  - The PR lists the NFR-15 gap as an open risk, and the owner accepts it explicitly at merge. The owner holds the merge.
  - The gap stays open until P3, P4 or the option (a) fallback is ruled and built. It must be ruled before the first ticket that runs a book-reading command unattended is pulled.
  - CAP-010 builds no new bound while P3 is pending.

## Edits made (within the existing rules: no refusal, target or bound changes)
- memory-bank/plans/nfr/NFR-15.md:
  - "Why 1536 MiB": one sentence on the smaller cash-rows headroom.
  - "Verified by": cash rows only replaces the gf-arch39 short-row shape as the densest position fixture.
  - New "Known gap (gf-arch44)" bullet.
  - "Evidence" points to the scratch measurements.
- memory-bank/50-decisions/ADR-0006-book-layout-m0.md: one amendment line "(Architect/Design, subtask gf-arch44)", and one sub-bullet "(gf-arch44) NFR-15 at the bound, measured" after the gf-arch42 policy-half bullet.

## Routing
- Orchestrator: queue P3 (and P4 as a later item) to the owner. Route CAP-010's rework item to the Tech Lead and BA/PM after the owner's ruling. Route the NFR-15 shape change to BA/PM for CAP-074 (only if criterion 2 counts as NFR-15 evidence), CAP-017, CAP-020 and CAP-062.
- Security/NFR: rate the accepted risk at the CAP-010 gate.

Not checked: macOS, Node 24.11, and heap limits other than those named. Whether `doctor` parses stored versions. The densest canonical master CAP-011 will write. All measurements ran while other suites were using the machine, so the wall times are noisy. The pass or abort results do not depend on wall time.
