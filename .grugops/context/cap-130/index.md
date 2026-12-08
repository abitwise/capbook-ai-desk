<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap-130

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-12-08T12:34:26.909Z | decision | tech-lead | high |  | # cap-130-tl: CAP-130 plan, sum 2, level mid (grugops-software-engineer-mid) |
| 2026-12-08T13:19:00.214Z | observation | software-engineer | high |  | # cap130-dev: CAP-130 built, candidate SHA 0eea59555f18c3254e0823574bdb00036a93fab5, all gates green, criterion 9 pending |
| 2026-12-08T13:53:10.161Z | decision | qe-e2e | high |  | # cap-130-qe: CAP-130 QE verdict PASS on candidate 0eea5955 (criteria 1-8); criterion 9 pending the owner's push |
| 2026-12-08T14:30:35.108Z | decision | orchestrator | high |  | Owner reply, recorded verbatim by the Orchestrator on 2026-12-08: "ccept CAP-123, CAP-129, CAP-130; sign O-1 and O-2 of CAP-134; ok to merge" (read as "accept"). |
| 2026-12-08T22:14:51.017Z | decision | agents-md-scribe | high |  | AGENTS.md:64 (Commands preamble): removed the stale sentence "Until CAP-130 lands, `package.json` still holds `engines` `>=24.11.0` and `@types/node` `^24.19.4`." The rest of the line and "Run from the repository root." are unchanged. This closes the follow-on recorded in c73ff75d (context agents-node26) and in tech-lead decision 7d62c2ea. |
| 2026-12-08T22:16:07.554Z | decision | architect-design | high |  | # gf-arch93 (cap130-followups): ADR-0016 records the Node 26 floor and the 75-minute limit on pushed main; no decision changes |
| 2026-12-08T22:16:10.364Z | decision | ba-pm | high |  | NFR-13 Evidence line refreshed after CAP-130 reached pushed main (task cap130-followups). The stale sentence saying `main` still declares `engines` `>=24.11.0` and `@types/node` `^24.19.4` is replaced. |
