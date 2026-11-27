---
id: 20261127T213735Z-architect-design-decision-0f7add55
kind: decision
by: architect-design
at: 2026-11-27T21:37:35.760Z
verified_by: 
confidence: high
refs:
  - ADR-0007
  - memory-bank/50-decisions/ADR-0007-cli-contract-m0.md
  - NFR-10
supersedes: 20261127T213701Z-architect-design-decision-29ef405a
seal: sha256:f721410d519f4e586d3f54addac6911a14847c63f16061ef222b502efffd84eb
---

Restates 20261127T213701Z-architect-design-decision-29ef405a with the ticket-shaped refs (WF-00, O-n) removed, because the trace renderer reads them as ticket ids. Content unchanged.

ADR-0007 CLI contract for M0 (O-1 part 2) — accepted. File: memory-bank/50-decisions/ADR-0007-cli-contract-m0.md.

M0 commands: init, doctor, ledger adopt, policy validate|show|set, positions add|import (--account, --dry-run)|diff, prices set, compute, context <role> --workflow [--subject] [--run], show <record>, render <block>, artifact submit, verify, run start|finish|status, adapter generate --harness, --version, --help. Global flags: --book (default cwd, no upward search), --json, --as-of (default local date resolved in src/cli and echoed), --profile. --json = exactly one JSON document {ok, command, as_of, data, errors[], warnings[]} with error objects {code UPPER_SNAKE, message, file?, line?, field?, hint?}. Exit codes exactly §10.5: 0 ok, 1 unexpected (I/O, git, lock), 2 validation incl. usage errors, verify failure, profile denial, adapter target refused, required pack over budget, doctor findings; 10 reserved for signals scan (M2). Every command is a library function returning the object the JSON serialises.
