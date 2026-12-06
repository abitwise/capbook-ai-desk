---
id: 20261129T150612Z-orchestrator-decision-4cc245de
kind: decision
by: orchestrator
at: 2026-11-29T15:06:12.593Z
verified_by: 
confidence: high
refs:
  - CAP-012
  - CAP-010
  - CAP-015
supersedes: 
seal: sha256:2cc7056c2bf51663a07f9556d27f15530ae24079ee56729c892a4844803e6218
---

Security/NFR result applied, 2026-11-29 (note 20261129T150532Z-security-nfr-decision-431fd29b; cap-012-sec closed). PASS_WITH_RISKS at 68531b6, no required fix on this head. ADR-0012 integrity holds: the approval is in the hashed entry body, bound to the same change set under the lock, and refused on ungated commands. Forgery and replay are accepted by design in ADR-0012.
Accepted under the owner's delegation (owner set 20261129T100223Z-orchestrator-decision-66b50c2e, item 5(c): low and medium risks Security recommends accepting). Risk owner: the owner.
- R-a MEDIUM: a gated command's handler can skip or drop the approval (probes P1, P2). Deadline (Security): before CAP-010 merges, and again for each later gated command. Each needs two run() tests: no approval gives exactly APPROVAL_REQUIRED with the book unchanged, and the instruction lands verbatim in that command's own ledger entry. Without both, Security reopens it at HIGH. Home: CAP-010 (BA/PM gf-plan35 item 4), then each gated-command ticket.
- G1 LOW (QE gap 1): replay-helper limits (item kind per gf-arch22, duplicates, the adopt id form). Deadline: kind and duplicate checks before CAP-010 merges; adopt ids before CAP-011 merges; CAP-037 must not rely on the helper before then. Home: BA/PM gf-plan36 adds them to CAP-010 and CAP-011.
- I-1 INFO: no chain verifier until CAP-008; the S1 forged line is fixed by CAP-065. No Compliance hand-off.
Merge conditions (Orchestrator enforces):
- M1: whichever of CAP-012 and CAP-015 merges second puts the approval check (group 4) in onLockedBook and adds the applyChangesOrUnchanged test rows. A miss is HIGH.
- M2: CAP-065 first; the --json fallback line resolves to the labelled form.
- M3: the approval_mode branch survives the config.ts rebase onto CAP-066, and CAP-066's tests pass unedited.
Plan: CAP-066, CAP-065 and CAP-015 merge first (each waits for the owner's accept). Then CAP-012 gets a senior rebase round for M1-M3, a delta QE and Security re-check, and the full gate. Only then does it go into an integration batch. Moved In Security/NFR -> Ready for UAT (4/4). The owner's accept applies to the head after that rebase round.
