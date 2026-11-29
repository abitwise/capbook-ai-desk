---
id: 20261129T223946Z-architect-design-decision-ed0cf428
kind: decision
by: architect-design
at: 2026-11-29T22:39:46.034Z
verified_by: 
confidence: high
refs:
  - NFR-15
  - ADR-0006
  - P3
supersedes: 
seal: sha256:4456021fedff156b83d4342ea1197c7465aadd46af25bc14db4138a3b0fcc95d
---

Architect/Design, subtask gf-arch49. Applies the owner's P3 approval (2026-11-29; owner-decisions note 20261129T223356Z-orchestrator-decision-0449f919) to the NFR and ADR text, per the "If yes" list of PROPOSAL P3 in the gf-arch44 note (20261129T200036Z-architect-design-decision-05c08507). Nothing committed; the Orchestrator commits. No ticket, board, queue or code edited. The write cap and every read bound stay as written. No measurement was run.

## Edits
1. memory-bank/plans/nfr/NFR-15.md
   - "Target" (line 5, now lines 5-11), rewritten, marked "(gf-arch44 P3, owner-approved 2026-11-29)". New target sentence: "one capdesk command process completes with a V8 heap limit of 1536 MiB (`--max-old-space-size=1536`) when every book file it parses is the largest file the core writes, in the densest shape the core writes: a position version of 16777216 bytes (the write cap), cash rows only; a policy version of 6291456 bytes (CAP-010 criterion 24's limit), the most sleeves with short ids; `.capdesk/state.yaml` and `.capdesk/config.yaml` at 65536 bytes; `instruments.yaml` at its 16777216-byte bound, in the shape its writer (CAP-011) writes, the CAP-010 JSON-flow master standing in until CAP-011. A file the core did not write is outside the target."
   - "Verified by" (now line 15): parsed files built at the sizes the target names; positions cash rows only (16000000 to 16777216 bytes); policy most sleeves with short ids, at most 6291456 bytes, with CAP-010 criterion 26 as the policy evidence once BA/PM adds it.
   - "Known gap" (now line 17), rewritten as "Known gap, owner-accepted risk (gf-arch44 P3, owner-approved 2026-11-29)": a hand-placed or hand-edited book file over about 3 MiB in a dense YAML style can abort a reading command on heap (SIGABRT or exit 134, no JSON result); nothing is written; owner-rated MEDIUM, availability only; open until P4 (a streaming parse-work budget before `parseBook` builds the document) ships; P4 must ship before the first ticket that runs a book-reading command unattended is pulled. One sentence states that the small-file nested complex-key DoS is tracked separately under CAP-075 Security and is not accepted by P3.
   - Not changed: the title ("at the book read bounds"), "Why 1536 MiB", "Applies to", "Version writers and P1", "Owner", "Evidence".
2. memory-bank/plans/nfr-catalog.md line 44, now: "- [NFR-15](nfr/NFR-15.md) performance: one command completes under a 1536 MiB V8 heap with every parsed file the largest the core writes, densest shape". The "_Updated_" header line now says gf-arch49.
3. memory-bank/50-decisions/ADR-0006-book-layout-m0.md
   - Line 163 (gf-arch41 NFR-15 line): "with every parsed version at 16777216 bytes" is now "with every parsed file at the largest size and densest shape the core writes (gf-arch44, owner-approved 2026-11-29)".
   - Line 168 (gf-arch44 sub-bullet): now "The owner approved P3 on 2026-11-29 (gf-arch44 note): NFR-15's target is restated to the files the core writes, and the hand-placed-file gap is an owner-accepted risk until P4. The write cap and every read bound stay as written."
   - No other ADR line changed. No amendment header line was added.

## Check
`node tools/grugops/state-check.js .` reports no findings.

## Open
- The NFR-15 title still reads "at the book read bounds". It was left as written because the P3 edit list does not name it. A later NFR edit can rename it to match.
- CAP-010 criterion 26 is BA/PM's (gf-plan52). P4 is filed after cap-075-sec reports (owner-decisions note).
