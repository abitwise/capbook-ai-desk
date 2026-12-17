---
id: 20261217T024919Z-architect-design-decision-cf9c8234
kind: decision
by: architect-design
at: 2026-12-17T02:49:19.080Z
verified_by: 
confidence: high
refs:
  - CAP-025
  - ADR-0030
  - ADR-0021
  - ADR-0013
  - CAP-051
  - CAP-048
  - CAP-033
  - NFR-15
  - NFR-10
  - d939ee78
  - 20261217T024352Z-security-nfr-decision-bbf0cb6d
  - 20261217T022824Z-software-engineer-decision-8e8f32d5
supersedes: 
seal: sha256:f9130adb5dbc7f7708ed4f278304ff7a6c61ff8eb4008907418bf0e3ae63a19a
---

Architect/Design rulings on CAP-025 Security note bbf0cb6d and code review L1 (note 8e8f32d5). Code read and probed at d939ee78. ADR text added to ADR-0030 and one pointer to ADR-0021, additions only, uncommitted.

**S25-1: class (b), clarification. Walk back to the first run id that has a manifest.** The owner does not have to sign it.
- Why (b): ADR-0030 decision 12 says a folder with no manifest "names no run". The same decision uses that phrase for `0007-x`, and there it means skipped. ADR-0013 and CAP-025 criterion 1 refuse `run start` while a run is open, and only this reading keeps both. "At most one manifest read" still holds. No shipped command accepts less: RUN_OPEN is not on main.
- What strains it: decision 12 also calls the latest run "the last name of `runIds`", and "the command goes on" can be read as "stop looking". If the owner or Security reads it that way, the added lines are the text to sign.
- Behaviour: take `runIds(names)` from last to first, each through `readManifest`. RUN_NOT_FOUND: next lower name. The first other result decides: open is RUN_OPEN with that run's id and started_at; any other status means no run is open; a FILE_MODIFIED fault refuses as the sole error. No name left: no run is open. `nextRunNumber` is unchanged, so every skipped folder still counts for the number.
- Older open run under a newer closed one: still the accepted residual of decision 12. With this rule `run start` cannot create that state.
- RUN_FLAG_REQUIRED (ADR-0021 decision 5, CAP-051): class (a), same finder, so build it as one core function. A listing or manifest fault refuses the gated write in group 2. `ledger adopt` stays exempt.
- Cost: at most one manifest parsed. Skipped folders open no file but each re-lists `runs/`: 0.24 s for 1000 empty folders, 2.0 s for 3000, 30 s for 10000 (Linux, one core). No limit set.
- Probe (scratch build of d939ee78, unpatched and patched): with 0001 open, an empty 0002-status, 0001-update, 9999-status, 0002 to 0005 plus 0007-x, and a 0002 holding only an empty proposals/ each exit 0 today and give RUN_OPEN 0001-status when patched. Unchanged: finished 0001 under empty 0002 and 0003 gives 0004; only empty folders 0001 and 0002 give 0003; open 0002 over empty 0001 gives RUN_OPEN 0002; a directory at 0002-status/manifest.yaml gives FILE_MODIFIED.

**S25-2: class (a) for CAP-025: no change, path match stays.** Only strategy.md can hold two submissions in one run, and no command stores artifacts.
- Exhaustive search with the real `latestVerdict` (one strategy chain, at most 8 steps): without VERDICT_REQUIRED a false PASS needs 4 steps. With it (CAP-051), none when each path verdict reviewed the bytes then stored.
- So CAP-051 closes it, and CAP-048, which allows the second store, must stay behind CAP-051 (it depends on it today).
- Left open, class (c), not blocking CAP-025, for the owner before CAP-033 is Ready: a late path verdict from a review of the first bytes can hide a FAIL on the second. The search found this with VERDICT_REQUIRED on, and found none once path verdicts on strategy.md are refused. Draft, as an addition to ADR-0021 decision 4: "A `subject` never names `strategy.md`. That path can hold two submissions in one run, so a verdict by path cannot say which bytes it reviewed. A verdict on a strategy uses `items`. A `compliance-verdict` whose `subject` is `strategy.md` is refused with exit 2 `VERDICT_SUBJECT_INVALID`."
- The severity rating of S25-2 is not ruled here.

**S25-3 and S25-4: nothing beyond acceptance.** S25-3 follows ADR-0013, and ADR-0030 Consequences already holds an owner draft for the related status-run case. S25-4 needs a manifest with far more kinds than the five M0 kinds.

Not checked: vitest, typecheck and lint of a real fix; macOS; CAP-026 merged; the walk with a run manifest near the size limit; other artifact kinds in the search (their paths are unique by ADR-0006, read, not run); whether any real book holds an older open run.
