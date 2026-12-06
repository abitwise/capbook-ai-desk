---
id: 20261129T145626Z-orchestrator-decision-c5796498
kind: decision
by: orchestrator
at: 2026-11-29T14:56:26.791Z
verified_by: 
confidence: high
refs:
  - CAP-065
  - CAP-012
supersedes: 
seal: sha256:3b793e8026c06c3820d190a212b559a5919bf3b9e20782917f95f44a8ad198f4
---

Security/NFR result applied, 2026-11-29 (note 20261129T145534Z-security-nfr-decision-7b7e82ee; cap-065-sec closed). PASS_WITH_RISKS at eb01b90, no required fix. G3 and S1 closed on the branch (the original cap-007-sec4 probes, extended: all hold on the branch, all fail on main). The stackLines fast path is safe. C2 stays LOW. It is the owner-approved gf-arch33 residual with the owner as risk owner, so no new acceptance is needed. Security's added re-rate trigger is recorded: C2 becomes MEDIUM if any change saves stderr, stack or INTERNAL_ERROR text into the book, a run record, a report or a log, or sends it out through the notifier or the price provider. The --json fallback line is closed. The forged-frame look-alike is INFO (the gf-arch33 residual).
New merge condition (MEDIUM if missed): CAP-012 at c0aa96d rewrites the same --json fallback line with no label. Whichever of CAP-065 and CAP-012 lands second resolves it to `  error: result could not be serialised: ${escapeValue(thrown)}\n`. Order: CAP-065 first; CAP-012 rebases onto it. Copied to context cap-012.
The deadline triggers are not met until the merge (CAP-017: its branch is cut from a main holding CAP-065) and Done (M0 release). BA/PM gf-plan35: CAP-017 line 156 "if the owner approves (b)" is now stale.
QE gap 1 docs fix before Ready for UAT: subtask cap-065-r2 (mid engineer) changes docs/commands.md line 33 from the span `  stack: ` to `  stack: <part>`. That is the ADR-0007 gf-arch33 span, so it stays word for word from the ADR. A docs-only change needs no Security re-review (Security). I re-run the gate after it.
