<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: local-runs

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-12-09T20:39:51.774Z | decision | orchestrator | high |  | Owner ruling, verbatim: "local runs: --maxWorkers=1, raise the kill limit to 5400 s – Olger" (2026-12-09). Reason given by the owner: a full parallel run (about 23 workers on this 24-core host) makes the machine loud. |
| 2026-12-09T22:29:52.310Z | decision | orchestrator | high |  | Owner instruction, verbatim: "is this project using vitest? make sure parallelism is 1 cpu max due to high cpu usage and temperature" (2026-12-09). This tightens ruling ae6bfbfd. |
| 2026-12-09T22:40:16.596Z | observation | orchestrator | high |  | Owner measurement, verbatim: "whole suit accross all cores drove temps to 100 degrees °C, one worker caused it to have 80 degrees." (2026-12-09) |
