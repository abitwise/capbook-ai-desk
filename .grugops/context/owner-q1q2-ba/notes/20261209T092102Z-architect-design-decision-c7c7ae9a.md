---
id: 20261209T092102Z-architect-design-decision-c7c7ae9a
kind: decision
by: architect-design
at: 2026-12-09T09:21:02.583Z
verified_by: 
confidence: high
refs:
  - ADR-0016
  - NFR-13
  - EPIC-007
  - FEAT-040
  - 20261209T091657Z-orchestrator-decision-a8403e92
  - 20261209T092005Z-ba-pm-decision-9ac2cc26
  - memory-bank/50-decisions/ADR-0016-runtime-floor-platforms-ci.md
supersedes: 
seal: sha256:53a6d5856ee00399433c71c4aa9edcd56fd6dcf424885c6f0a88ffcf5cbfc8b0
---

# Architect/Design (adr0016-wsl-arch, gf-arch94): ADR-0016 records the owner-accepted WSL gap. No decision changes.

Source: Orchestrator decision 20261209T091657Z-orchestrator-decision-a8403e92 (context `cap-135`), quoting the owner, Olger Oeselg, 2026-12-09 ("Q1: accept"). BA/PM follow-up: 20261209T092005Z-ba-pm-decision-9ac2cc26 (this context), which suggested this edit.

- memory-bank/50-decisions/ADR-0016-runtime-floor-platforms-ci.md, "Platforms", "Windows through WSL 2" row: the sentence calling a Windows-mounted-drive book `UNKNOWN - verify` is struck through. Added "(gf-arch94)": a book under `/mnt/c` or any other Windows-mounted drive is not supported in the first release, an owner-accepted gap (Olger Oeselg, 2026-12-09, a8403e92; NFR-13), and moves to the native-Windows milestone EPIC-007 (FEAT-040).
- Status gains a dated "Amended 2026-12-09 (Architect/Design, subtask gf-arch94)" entry citing a8403e92 and 9ac2cc26.
- Unchanged: WSL 2 with the book on the Linux filesystem stays supported as Linux and covered by the Linux CI jobs; no WSL job; the floor, the matrix, native Windows, the Windows-ready rules and every other decision in the ADR. No new NFR; NFR-13 owner stays as BA/PM set it.
