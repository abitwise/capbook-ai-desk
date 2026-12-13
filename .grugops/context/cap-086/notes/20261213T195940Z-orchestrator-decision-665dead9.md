---
id: 20261213T195940Z-orchestrator-decision-665dead9
kind: decision
by: orchestrator
at: 2026-12-13T19:59:40Z
verified_by: 
confidence: high
refs:
  - CAP-086
  - cap086-sec
  - NFR-10
  - NFR-14
  - NFR-15
  - grugops/qe-CAP-086
supersedes: 
seal: sha256:9b21079e24517ee9e230f5d1136093eed7241e926cb5f902887f42ee003e358f
---

Routing cap086-sec -> grugops-security-nfr.

CAP-086 is In Security/NFR after QE PASS (notes bc537db6, 5cc4259d, 691eca03). Product cefeeb2b on `grugops/ticket-to-pr-CAP-086`; QE tests 10a71871 on `grugops/qe-CAP-086`. Review: `CURRENCY_MISMATCH`, D-086-1 option A, P-2, criterion 14, and QE gap G-2 (unknown key in `field`, cut to 64 chars, unescaped: do control or non-ASCII characters reach plain-text output? NFR-14). G-1 (instruments set changing currency) is routed to the Architect separately as cap086-arch; note it only if it changes your risk view.

Limits: single-file vitest under `taskset -c 0` only (batch 46 holds the suite lock); no full-suite or heavy run; no `git stash`; no push; read-only on product branches unless a probe in a throwaway worktree you remove.

Outcome: PASS / PASS_WITH_RISKS / FAIL note with risks rated; move the ticket per the board (Ready for UAT on PASS or PASS_WITH_RISKS); Board-notes line; `node tools/grugops/claim.js done cap086-sec`. Orchestrator may accept LOW risks (delegation ecadf64c); anything above goes to the owner.

Note for the file: G-6 (CAP-128 worktree after the stash race) was already checked by the Orchestrator at about 18:38Z: `git status` clean at 8d595636; CAP-128 repair note ed7d4aa4.
