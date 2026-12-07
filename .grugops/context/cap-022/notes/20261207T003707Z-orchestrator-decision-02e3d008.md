---
id: 20261207T003707Z-orchestrator-decision-02e3d008
kind: decision
by: orchestrator
at: 2026-12-07T00:37:07.683Z
verified_by: 
confidence: high
refs:
  - memory-bank/plans/tickets/CAP-022.md
  - src/core/book/scan.ts
supersedes: 
seal: sha256:0e1ecce4a3d1a585d8f4c94de3bc2dec99c9a0cca41cecec53318e477a17c7da
---

# G-QE3-1 accepted (LOW) until its follow-up ticket lands; CAP-022 to Ready for UAT

Under the owner's standing delegation (cap-007 note ecadf64c, Olger Oeselg: "I allow you to do similar decisions 1, 2 and 3", where 1 includes accepting a risk until its follow-up ticket lands):
- G-QE3-1 (QE d13d5f69; Security/NFR 5e606e80, 00327148: LOW, not directly related to CAP-022): the pre-existing out-of-band scan (scan.ts:218 -> hashBookFile -> locate) lists the parent folder again per ledgered file, so every book-opening command grows with the square of the files in prices/ (CLI compute 10.9 s, doctor 43.8 s at 7300 files; about 0.3 s scan at ~1100 files). Accepted until the follow-up ticket lands; risk owner Olger Oeselg. The owner may override this and reprioritise the follow-up.
- R-022-2 closed by T1 52d272f7 (Security/NFR 5e606e80): compute's own reads list prices/ once, ADR-0017 decision 14 met as written. End to end the symptom is reduced (17 s -> 10.9 s at 7300 files), not removed; the rest is the shared scan.
- INFO 1 (no file-kind check from the listing before opening in readLatestPrices) and INFO 2 (accepted ADR-0004 gf-arch24 residual window) go to the follow-up ticket's scope as optional items.
- CAP-022: In Security/NFR -> Ready for UAT at 5636c17e. Before merge: owner signs E-1/E-4 by name. The macOS / Node 24.11 condition: routine CI is Node 26 on Ubuntu and macOS (CAP-125); Node 24.11 runs on demand only (ADR-0016 gf-arch88) and stays an open owner item.
