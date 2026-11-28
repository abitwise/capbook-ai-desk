---
id: 20261127T235415Z-architect-design-decision-ddfe53d3
kind: decision
by: architect-design
at: 2026-11-27T23:54:15.126Z
verified_by: 
confidence: high
refs:
  - ADR-0002
  - ADR-0016
  - ADR-0017
  - CAP-052
  - CAP-006
  - CAP-001
  - EPIC-001
  - NFR-01
  - NFR-08
  - memory-bank/50-decisions/ADR-0002-determinism-enforcement.md
supersedes: 
seal: sha256:adb83837ca6fbe36000a99c8e4452c2246b0ba7aefb486b8886c3feaae8e4a0e
---

Architect/Design, gf-arch13: Temporal. This answers the CAP-006 Tech Lead plan finding (note 20261127T233058Z-tech-lead-decision-f324b7dc). ADR-0002 is amended in place, marked "(gf-arch13)". No eslint or code was edited.

- Rule 1: Temporal.Now is a clock read. instant, plainDateTimeISO, zonedDateTimeISO, plainDateISO and plainTimeISO read the system clock, and timeZoneId reads the process time zone. Only src/cli may call them.
- Measured 2026-11-27 on Node v26.12.1 Linux: typeof Temporal is "object", and Temporal.Now.instant is a function. Node 24.11.0 floor (ADR-0016): UNKNOWN - verify.
- Until the floor is shown to have it, no src code uses Temporal, src/cli included. The CLI keeps Date, as the CAP-006 plan already does. The CAP-006 test fake clock may still patch Temporal.Now where it exists.
- Rule 2: the whole `Temporal` global joins coreGlobals (no-restricted-globals), so every src/core tier inherits it. Why:
  - no M0 core code needs it (ADR-0017 counts civil days from ISO strings);
  - its zoned and calendar parts depend on the Node build's tz and calendar data;
  - a name ban also catches aliases of Temporal.Now.
- WHERE IT LANDS: CAP-052 (BA/PM's ADR-0002 rule 2 lint ticket), next to its L3 clock reads. Not CAP-006, not the CAP-001 re-fix.
- Lint cases: Temporal.Now.instant() and Temporal.PlainDate.from("2026-01-01"), each linted as src/core/book/x.ts and src/core/model/x.ts, give no-restricted-globals; as src/cli/x.ts there is no error from this ban.
- UNKNOWN - verify: whether no-restricted-globals flags an undeclared `Temporal`. Those cases prove it.
- Today: a git grep of src at 685848f and at the CAP-006 branch a3308a4 finds only a comment saying Temporal is not used.
- NOT done here: the CAP-052 L1 to L4 bans are not ratified. CAP-052's Definition of Ready blocker (the ADR-0002 rule 2 amendment for L1 to L4) still needs a separate Architect pass.

Follow-ups:
- BA/PM: add the Temporal ban and its lint criteria to CAP-052 scope L3.
- Security/NFR: no new residual; this closes a gap in NFR-01 lint coverage once CAP-052 lands.
