---
id: 20261129T204124Z-orchestrator-decision-23544e43
kind: decision
by: orchestrator
at: 2026-11-29T20:41:24.997Z
verified_by: 
confidence: high
refs:
  - CAP-074
  - NFR-15
supersedes: 
seal: sha256:d21f20faee571645409ef0cecf094eb148cc3e8e6238a7e46e70239d6348d00d
---

CAP-074 accepted, 2026-11-29. Security PASS (note 800cafb8; no required fix). Accepted under UAT option A, which the owner delegated per ticket (notes 66b50c2e item 5, ecadf64c, 5f3bcc59).
Risks accepted under the owner's delegation (LOW):
- R-074-1: NFR-15 at the densest store path has only 12.5-16.7% headroom (Node 24.11 and macOS UNKNOWN - verify). The worst outcome is a heap abort with the book unchanged. Condition: CAP-017 and CAP-020 measure with the dense cash-only head and allow about 30-65 s of child work.
- R-074-2: test memory on the macos-latest CI runners. The first CI run is the check; if it fails, the Tech Lead's fallback applies (move the refused cases into the child, no skip).
Forward, MEDIUM, F-074-1: not a CAP-074 risk. It goes to the CAP-017 and CAP-020 plans: measure the accepted and refused store at 1536 MiB with a dense head; CAP-017 holds the master at its bound and drops the master reference before the store. BA/PM records it in both tickets at the next plan touch (gf-plan51).
Merge: CAP-074 shares no file with CAP-075 (the Tech Lead: order is not a block). It merges now as integration batch 9 into local main 46df4f9, with a full gate run on its own. Moved In Security/NFR -> Ready for UAT -> In UAT.
