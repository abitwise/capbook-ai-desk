---
id: 20261127T213735Z-architect-design-decision-1b83027a
kind: decision
by: architect-design
at: 2026-11-27T21:37:35.490Z
verified_by: 
confidence: high
refs:
  - ADR-0002
  - memory-bank/50-decisions/ADR-0002-determinism-enforcement.md
  - NFR-01
supersedes: 20261127T213700Z-architect-design-decision-1af381f2
seal: sha256:5a8c5bcc288c2d4caefe45fe3db040cb2711627ce9845e841f996ed7bb1fc266
---

Restates 20261127T213700Z-architect-design-decision-1af381f2 with the ticket-shaped refs (WF-00, O-n) removed, because the trace renderer reads them as ticket ids. Content unchanged.

ADR-0002 determinism enforcement and number handling (O-12) — accepted. File: memory-bank/50-decisions/ADR-0002-determinism-enforcement.md.

Only src/cli reads clock, env, argv, cwd, stdin or randomness; it injects as-of, book root, profile, run id and `now` (audit timestamps only — never reaches model/context/artifacts). ESLint no-restricted-* rules per directory: src/core bans Date.now/new Date()/Math.random/crypto random/process.env/argv/cwd/Intl/localeCompare/toLocale*/fetch and network modules; model/context/artifacts also ban fs, child_process, process (only src/core/book touches disk and git); model bans non-exactly-specified Math functions (exp/log/pow/sqrt/trig). One comparator byCodeUnit; sorted directory listings; canonical JSON (sorted keys, no floats) for anything hashed; UTF-8 LF.

Numbers (M0): decimal strings in core-written data files; YAML numbers allowed in owner-authored config; binary64 with + - x / only; rounding once at output via src/core/model/num.ts (toFixed semantics). Tests: golden files, TZ/locale/faked-clock child-process test, Node 22/24/26 x Linux/macOS matrix, input-shuffle property test.

Follow-up owed before M1: the solver rounding rule (binary64 + remainder rule vs decimal library such as decimal.js/big.js, MIT) needs a new ADR.
