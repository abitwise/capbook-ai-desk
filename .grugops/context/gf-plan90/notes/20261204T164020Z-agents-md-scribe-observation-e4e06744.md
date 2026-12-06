---
id: 20261204T164020Z-agents-md-scribe-observation-e4e06744
kind: observation
by: agents-md-scribe
at: 2026-12-04T16:40:20.536Z
verified_by: 
confidence: high
refs:
  - CAP-121
  - ADR-0029
  - AGENTS.md
supersedes: 
seal: sha256:06307c3a8f1b0579689ff0c3de8902cf8748bb004a7fe20fb9b902d9100deb6c
---

Completed the approved AGENTS.md follow-up after CAP-121 merged into local main 18da678. Added only Commands / Dependency updates: record npm -v and use 11.11.0 or later before a lockfile change; check resolved lockfile versions and npm view publish times; use the approved per-package urgent exception and npm audit signatures and npm diff under ADR-0029 §3. Verified npm update and npm view in CAP-121 probes and npm audit signatures on the installed public package set (144 verified signatures, 61 verified attestations), and ran the npm diff recipe on cross-spawn 7.1.1 versus 7.1.2 with name-only to confirm valid options. No dependency or CI changes in the scribe follow-up.
