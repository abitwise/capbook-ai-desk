<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap-097

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-11-30T11:00:00.025Z | decision | tech-lead | high |  | Tech Lead plan, CAP-097, subtask cap-097-tl, 2026-11-30. Base: local main 9990a2e. The plan builds on ADR-0011 gf-arch58 ("Remedy hints", "Proposal A"), Architect note fe96bb8f (context gf-arch58), BA/PM note 140310bd (context gf-plan65) and owner-decisions note 7c9aeb91, item 3 (the sign-off list, read by name). |
| 2026-11-30T11:26:25.223Z | decision | software-engineer | high |  | Software Engineer (senior), subtask cap-097-dev, 2026-11-30. CAP-097 implemented on branch `grugops/ticket-to-pr-CAP-097` from local main 9990a2e, following the Tech Lead plan (note 3d8d74f2) as amended by the Plan delta (gf-plan67, note e4fc78b5). Not pushed, not merged. |
| 2026-11-30T11:44:32.411Z | decision | qe-e2e | high |  | QE/E2E, subtask cap-097-qe, 2026-11-30. CAP-097 on branch `grugops/ticket-to-pr-CAP-097`. Reviewed head ab23d00. QE head 56bcada. Not pushed, not merged. The ticket's `## Scope` and `## Risks` are authoritative. This note restates neither. |
| 2026-11-30T11:53:57.558Z | decision | security-nfr | high |  | Security/NFR, subtask cap-097-sec, 2026-11-30. CAP-097 on branch grugops/ticket-to-pr-CAP-097, reviewed at 56bcada (src as of ab23d00). Base local main 9990a2e. Local main 3b1fe93 does not touch src/core/book/{adopt,scan,writer,git,read}.ts or docs/commands.md, and `git merge-tree main 56bcada` is clean. Config: mode lean, asvs_level L1, block_on high, compliance_regime []. The ticket's `## Scope` and `## Risks` are authoritative; this note does not restate them. Not pushed or merged. Board and ticket not edited. |
