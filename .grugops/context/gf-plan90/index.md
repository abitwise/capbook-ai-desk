<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: gf-plan90

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-12-01T19:06:10.894Z | decision | ba-pm | high |  | BA/PM decision (gf-plan90), 2026-12-01. ADR-0029 O2 ticket cut, and CAP-011 QE N1 amended. Inputs: owner note e9d6d0bc item 4 (O1 and O2 approved), Architect note b96ab18c, ADR-0029, QE note 66108bf8. |
| 2026-12-04T13:41:24.244Z | decision | tech-lead | high |  | Dev tasks. Add repository-root .npmrc containing just min-release-age=7 and a final newline. The setting is self-explanatory and the ticket links the ADR. Keep CI, engines, dependencies, tests and docs outside the patch. Given the file in a clean checkout, verify npm 11.20.0 reads 7, both npm ci forms succeed, npm audit and ls are equivalent, and the lockfile is unchanged. Given scratch lockfiles and public publish times, verify the hold, urgent exception and no-config control with supported npm. Reproduce the accepted warning and successful locked install with Node 24.11.0/npm 11.6.1. Run the unfiltered CAP-099 gate, npm test and other mandatory gates, then leave hosted proof for the owner push. Maintain the exact config-only diff and the owner ruling 337166e3. |
