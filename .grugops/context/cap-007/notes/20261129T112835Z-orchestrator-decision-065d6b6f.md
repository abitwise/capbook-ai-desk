---
id: 20261129T112835Z-orchestrator-decision-065d6b6f
kind: decision
by: orchestrator
at: 2026-11-29T11:28:35.416Z
verified_by: 
confidence: high
refs:
  - CAP-007
  - NFR-14
  - ADR-0007
  - CAP-064
supersedes: 
seal: sha256:97e2aff72fd4f5cd012b0254f4dbe658f57ff373c07513b2902bd543aaab8466
---

Risk acceptance under the owner's delegation, and board move, 2026-11-29. Security/NFR delta cap-007-sec4 (note 20261129T112757Z-security-nfr-decision-0d856c4a): PASS_WITH_RISKS at a2211f7; R1 and R2 hold after the merge; G1/G2 closed; --json exact; no required fix; gate per Security: lint, typecheck, build, licences 0; 1402/1402, 0 pending, 0 todo. Delegation: owner note 20261129T100240Z-orchestrator-decision-ecadf64c (decision 1, "accept all risks"), applied only to low/informational items. Risk owner: Olger Oeselg. Accepted:
- G3 LOW: a bare entry name like `capdesk: OK: forged` prints as a look-alike problem line. Deadline: first of the M0 release; CAP-017 or any command using refusalText for import or third-party values; any kit workflow or agent reading text-mode stderr line by line. The fix (gf-arch31 option (b)) awaits the owner's yes; it is a rule change and NOT delegated.
- Backslash point INFO: no change (ADR-0007 "Not reversible").
- S1 LOW: run() writes a thrown error's stack to stderr with line breaks kept; reachable in M0 via --book or the working directory. Deadline: as G3, plus the first command that builds a file path from book, import or agent text (then MEDIUM). Fix with gf-arch31 (ADR-0007 change, owner).
- S2 LOW: CONFIG_INVALID unknown key copies an uncapped key into `field`; config.yaml read with no size limit; output volume and memory only. Deadline: before the first change that calls loadConfig on an existing book; may ride with the writer-residual/N1 fix (CAP-064).
Earlier acceptances (note b59cc223) stand. Deadline tracking: BA/PM subtask gf-plan26 places S1, S2 and the G3 deadline on tickets (CAP-064 or the gf-arch31 follow-up).
Move: CAP-007 In Security/NFR -> Ready for UAT. Branch grugops/ticket-to-pr-CAP-007 at a2211f7 (holds local main afbe11c; merge-tree with main clean). Waits for the owner's accept (UAT option A). Subtask cap-007-sec4 closed.
