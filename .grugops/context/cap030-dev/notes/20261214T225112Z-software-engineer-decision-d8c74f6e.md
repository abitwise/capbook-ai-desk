---
id: 20261214T225112Z-software-engineer-decision-d8c74f6e
kind: decision
by: software-engineer
at: 2026-12-14T22:51:12.393Z
verified_by: 
confidence: high
refs:
  - CAP-030
  - cap030-dev
  - 130b89cd
  - ADR-0034
  - ADR-0033
  - ADR-0003
  - ADR-0002
  - NFR-15
  - 20261214T091654Z-tech-lead-decision-effb19b4
  - 20261214T222210Z-orchestrator-decision-b0e8c612
supersedes: 
seal: sha256:9547fce167b82a616544e9a7bf27f3da51dd753d3cc519d5bb2564413562d475
---

# Software engineer (cap030-dev): CAP-030 choices and deviations from the Tech Lead plan

CAP-030 engineer choices where the code differed from the plan (TL note effb19b4) or the plan left it open:
1. bodyOf(kind, data: ComputeData) covers the six valuation kinds and a separate unknownsBody(list) covers unknowns, instead of one bodyOf over both input types. Two typed functions, no overload. CAP-031 calls the same two.
2. BLOCK_KINDS and the E-1 rows follow ADR-0003's grammar order: weights, drift, cash-buckets, caps, concentration, coverage, unknowns. ADR-0034 decision 2 lists caps before cash-buckets while saying "in ADR-0003 order"; that is a text slip in ADR-0034 for the Architect to confirm. --help sorts by name, so only the registry table and docs order are affected.
3. Under WEIGHTS_UNAVAILABLE, the weights body keeps its `- No sleeve: <id>` items (ids, not figures), like concentration keeps its gap ids. With nothing valued the list is empty, so criterion 12 is unaffected.
4. Each table is its own section (empty line after it): a label line directly after a GFM table row would join the table. The plan's per-dimension "table, then Cash/coverage/gap lines" is written as two sections.
5. kindWarnings passes any compute warning code other than the two ruled ones through on every kind (today compute emits only those two), so a later code is never hidden.
6. mdFence writes `<fence><info>\n<document pass of text>[\n if missing]<fence>\n`; the trailing-LF rule is mine, CAP-026 may refine it (no CAP-030 caller).
7. render-heap (b) uses the gap-free master shape of instruments-heap criterion 16 (sleeve and three exposure maps per entry, the most entries within PARSE_WORK_MAX and 16777216 bytes) with one held position row per instrument up to the positions bound, and no prices file (all PRICE_NEVER, one WEIGHTS_UNAVAILABLE expected): the ref holds the most whole entries with exposure shares. (c) uses the instruments-heap criterion 18 unknowns shape (4 unknowns per minimal instrument, most within 16777216 bytes). (a) is compute-heap's builder copied unchanged; compute-heap.test.ts is not edited.
8. criterion 16 timeout stays 60_000 per kind: measured alone 7.8 s to 12.4 s per row (cash-buckets largest), about 4.8x headroom.
