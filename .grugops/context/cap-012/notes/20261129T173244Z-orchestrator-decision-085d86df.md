---
id: 20261129T173244Z-orchestrator-decision-085d86df
kind: decision
by: orchestrator
at: 2026-11-29T17:32:44.449Z
verified_by: 
confidence: high
refs:
  - CAP-012
  - CAP-072
supersedes: 
seal: sha256:7b36f7e6e2537de98f3870ecb0b0494508f720b640b6b80c021911f282021e98
---

Security/NFR delta result applied, 2026-11-29 (note 20261129T173202Z-security-nfr-decision-dfcc870d; cap-012-sec2 closed). PASS_WITH_RISKS at 105f7f0, with no required fix. M1, M2 and M3 are met. The forged stderr line, I-1(b), is closed on this base.
Accepted under the owner's delegation (risk owner: the owner):
- R-a MEDIUM and G1 LOW stay accepted, with the deadlines unchanged: R-a before CAP-010 merges and then for each gated command; G1's kind and duplicate checks before CAP-010, adopt ids before CAP-011 (the artifact-path part of G1 is closed by dd7c61f).
- QE gap 3 INFO: writeChangeSet is exported and skips the approval check. The CAP-064 writer-call grep watches for new callers.
- QE gap 4 LOW: after CAP-072, `--approval` text holding a lone surrogate bricks the ledger, with no data lost. A real argv cannot carry one. The fix goes in CAP-072 as one general writer rule: the core never writes a string its own read refuses, checked before the first byte, in writeChangeSet or earlier, never in makeEntry or appendEntry.
New pair condition M4 (the Orchestrator enforces; owner: CAP-072's Tech Lead). CAP-072 does not merge without that rule and a test that the book stays unchanged and the ledger readable. Whichever of CAP-012 and CAP-072 merges second adds the readInstruction refusal (APPROVAL_REQUIRED, field approval, fixed message) and its docs line. The expected order is CAP-012 first, so all of this lands in CAP-072.
Owner acceptance: decision 5f3bcc59 item 3 accepted CAP-012 in principle, provided the rebase round met M1-M3, the delta QE passed, and Security found nothing above MEDIUM. All three hold, and no approval semantics changed, so CAP-012 is accepted under UAT option A at 105f7f0. Moved In Security/NFR -> Ready for UAT. It waits there because In UAT is over its limit (note ab7c9d61). After the owner pushes, it enters In UAT and merges into local main ahead of CAP-072 (the M4 order).
