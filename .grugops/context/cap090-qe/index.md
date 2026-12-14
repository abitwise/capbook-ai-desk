<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap090-qe

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-12-14T21:56:00Z | decision | orchestrator | high |  | gate-cap090 PASS at a0e81a0a (gate2 single run, 9091/9091, 341 files, N=0, 19:54-20:35Z; lockchain queue7.out). CAP-090 moves Ready for Dev -> In Review. Route QE (grugops-qe-e2e) to break the change: release of a lock when the book root is 0100 or .capdesk is 0300, plus mutation of readUnlistedFile/releaseText. Branch base f77493e4 is older than main d7bee414, so QE does a trial merge (merge-tree) onto main and reports conflicts. QE single-file runs only, under taskset -c 0; no full-suite runs (suite lock held by the gate queue). |
| 2026-12-14T22:12:35.783Z | observation | qe-e2e | high |  | CAP-090 QE runs and mutation (task cap090-qe), Node v26.14.0, Linux, every vitest run single-file under `taskset -c 0 ... --maxWorkers=1 --coverage.enabled=false`. No full-suite or heavy run; the suite lock was not touched. |
| 2026-12-14T22:12:43.567Z | observation | qe-e2e | high |  | (Published as an observation: the note tool refuses an artifact-ref without sha, gate_run and content_hash, and no gate has run over fac2c8d9. The artifact-ref is due after the gate that covers the QE head.) |
| 2026-12-14T22:12:43.612Z | decision | qe-e2e | high |  | CAP-090 QE verdict: PASS_WITH_GAPS. QE head fac2c8d9 on grugops/qe-CAP-090 (cut from a0e81a0a). Runs, mutants and trial merge: observation af668538; tests: the test-list observation of this context (artifact-ref due after a gate over fac2c8d9). |
