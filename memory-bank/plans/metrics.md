# Metrics
_Updated: 2026-11-29 by Orchestrator_

<!--
  FORMAT — read before you fill values. (clear voice; this is a technical file, not a role prompt.)

  This file is grugops's delivery metric tracker. It ships EMPTY: the metric set is named below
  with its one-line meaning, but every value/period cell is blank — zero live data.

  Update owners: the daily sweep and the retro update these counts. The Factory Coach reads
  them and writes improvement tickets. Do not over-instrument; these are markdown counts,
  not a metrics platform.
-->

| Metric | Meaning | Value | Period |
|--------|---------|-------|--------|
| Throughput | tickets reaching Done per period | 9 (CAP-001, 004, 005, 006, 016, 054, 055, 056, 057) | 2026-11-27 to 2026-11-29 |
| Cycle time | Ready for Dev -> Done, median | | |
| Lead time | Backlog -> Done, median | 1 day (created 2026-11-27, Done 2026-11-28) | 2026-11-27 to 2026-11-28 |
| WIP | average tickets in flight | | |
| Blocked time | total/median time in Blocked | | |
| Rework rate | tickets bounced back a column (e.g. Review -> Development) | 4 of 9 (CAP-001, 005, 006, 016 went to Blocked at least once) | 2026-11-27 to 2026-11-29 |
| Gate pass rate | first-pass PASS at quality + security gates | 4 of 9 (CAP-004, 054, 055, 056; CAP-057 needed a Security fix round) | 2026-11-27 to 2026-11-29 |
| Escaped defects | bugs found in UAT or prod that tests missed | | |
| Velocity | (scrum) size points per sprint | | |
