---
id: 20261214T081855Z-security-nfr-observation-c20789d1
kind: observation
by: security-nfr
at: 2026-12-14T08:18:55.174Z
verified_by: 
confidence: high
refs:
  - CAP-023
  - cap023-sec
  - NFR-01
  - NFR-14
  - NFR-15
  - ADR-0017
  - commit:baa7e488
  - commit:27fc430f
  - 20261214T081838Z-security-nfr-decision-bc401e1a
  - CAP-128
  - ecadf64c
supersedes: 
seal: sha256:9342ae253eb44e14bfe95cfb449dbe9fb083e0d92b8f9ce06300ae60d942f5af
---

# Security/NFR: CAP-023 result PASS_WITH_RISKS; In Security/NFR -> Ready for UAT

Subtask cap023-sec, 2026-12-14 (UTC). Candidate baa7e488 plus QE 27fc430f. Evidence and rulings are in decision note 20261214T081838Z-security-nfr-decision-bc401e1a.

## Trace
- **Result: PASS_WITH_RISKS.** There is no required fix and no finding. Nothing is high, so nothing blocks under block_on: high.
- **NFRs reviewed:**
  - NFR-01: PASS on Linux and Node 26.14.0. macOS and the CI matrix are UNKNOWN - verify on CI.
  - NFR-15:
    - Criterion 7 PASS on the engineer's runs (f48355af: 1536 MiB exit 0, maxRSS 1562; 1280 MiB exit 0, maxRSS 1392; also inside both full runs). The batch gate re-runs it.
    - The held-map shape is UNKNOWN - verify (R-023-1).
  - NFR-14: PASS.
  - NFR-04 and NFR-10: PASS (no change to the read path or the fail-closed path).
- **ASVS L1 delta:** PASS on V1.2.3, V1.2.5, V1.3.2, V2.1.1, V2.2.1, V2.2.2, V5.2.1, V5.2.2, V5.3.2, V15.1.1, V15.2.1 and V15.3.1. Every other L1 item stands as in be801775.

## Accepted risk (needs the owner's name)
**R-023-1, LOW** (NFR-15 evidence; availability only). The criterion 7 child holds no instrument, so no exposure map is kept and no name is computed.
- Unmeasured: a held, valued instrument whose writer-accepted map has as many names as P4 allows, about 906k.
- Scaled probes estimate:
  - about 88 MiB kept through the prices parse, so a peak of about 1240 to 1368 MiB against the 1536 MiB cap;
  - an output phase of about 0.3 to 0.55 GiB.
- It probably passes, but headroom may fall below the owner-approved band of 256 to 384 MiB (gf-arch44 P3). A heap abort would leave the book unchanged.
- Owner: Olger Oeselg. The Orchestrator may record it under ecadf64c.
- Control, recommended before merge but not required for UAT: one heavy run, scheduled by the Orchestrator under the lock (details below).
- If the 1536 MiB child aborts: an NFR-15 finding for the Architect. If only the 1280 MiB child aborts: an owner item on the headroom band. Either way, never a test edit.
- Deadline: before merge to main.

## Heavy run named (Orchestrator schedules it under the lock; not run by me)
A throwaway copy of test/cli/compute-concentration-heap.test.ts, run as two heap children, at 1536 MiB and at 1280 MiB. Record maxRSS and wall time; do not assert them. The book:
- the CAP-022 criterion 18 book, but the positions version at its bound holds one instrument row (id A) beside the cash rows;
- instruments.yaml is one entry A whose sector map has the most names within PARSE_WORK_MAX and 16 MiB (one name at 1, the rest at 0), written through stringifyBook;
- the W1 rates file, plus an earlier dated prices file with A's close in EUR.

## INFO (no action)
- INFO-1: in a hand-edited master, `__proto__` at share 0 is dropped by the schema, and a nonzero share is refused. An unquoted `1.0` key reads as the name "1". The writer prevents both. There is no prototype pollution.
- INFO-2: the decision 15 cash-line domain change for cash-sleeve books is ruled (ADR-0017 line 247). It fails safe. UAT should be aware of it.
- INFO-3: a repeated master id is merged per dimension until CAP-128 lands. Only a hand edit can cause it, and the edit raises OUT_OF_BAND_PENDING. CAP-128 R1 makes it unreachable.

## Merge-time checks (for the human; not findings)
- G-2: the 27 QE cases run in a gate when the QE branch joins a batch.
- G-3: the ADR-0016 CI matrix (macOS) is green.
- G-4: the CAP-023 compute cases run on the tree that carries CAP-128.
- G-5: the owner signs "CAP-023 E-1..E-5" by name.
- The R-023-1 heavy run is done.

## Compliance
- Same route as CAP-022: owner d21d5905, covered by CAP-068 C5.
- CAP-023 adds derived figures from the owner's own master (sector, country and currency names and shares). It adds no new store, recipient, network call or telemetry.
- Recommendation: the Orchestrator records that C5 covers this ticket. No separate Compliance Officer pass is needed.
