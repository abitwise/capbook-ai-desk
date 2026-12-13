# ADR-0013: Run lifecycle, open runs, Compliance FAIL and revisions

## Status

accepted (2026-11-27, Architect/Design, subtask gf-arch2). Amends ADR-0006 (manifest fields and status values) and ADR-0007 (commands, error codes). Answers System Analyst questions SA-Q18 and SA-Q19 (context `gf-analysis`).

Amended 2026-11-27 (subtask gf-arch4) by ADR-0021, for owner decision 10, which answers SA-Q5: Compliance runs before every owner gate.
- For `run finish`, a stored artifact's latest verdict may be a pre-gate verdict whose `items` hold an `artifact` item with the same content hash.
- The three-review bound also applies per run and item kind to proposals: after three `FAIL` verdicts, recording another proposal of that kind is refused with `REVISION_LIMIT`. (gf-arch12) Now per run and **revision scope**, not per item kind: positions by account, mapping by source, artifact by artifact kind, policy and instruments by kind (ADR-0021 rule 7, CAP-048).
- Every verdict carries a `gate`.

The sentence below leaving Compliance timing to BA/PM is answered by that decision.

Amended 2026-11-28 (subtask gf-arch14), answering System Analyst SA-Q50 (context `gf-analysis7`). The chain bound's place in the refusal order (ADR-0026, "`artifact submit`'s change set") is noted at the bound, marked "(gf-arch14)".

Amended 2026-11-27 (subtask gf-arch6) by ADR-0023.
- A run holds at most one chain per artifact kind, `compliance-verdict` excepted.
- A second artifact of a kind without `supersedes` is refused with `SUPERSEDES_REQUIRED`. Identical bytes are refused with `ARTIFACT_DUPLICATE`.
- So "every chain head" in `run finish` means at most one head per kind.
- ADR-0024: `run abandon` stays a write. It is refused while a blocking out-of-band finding is pending.

Pointer (Architect/Design, subtask cap-024-arch, 2026-12-13). An id that names no run (absent manifest, or not in the run id form) is `RUN_NOT_FOUND`, not `RUN_NOT_OPEN`, on `run finish`, `run status` and `--run` (ADR-0030 decision 5). `RUN_NOT_OPEN` keeps its meaning for a run that exists and is not open. The text below is not edited.

Pointer (Architect/Design, subtask cap025-026-arch, 2026-12-13). ADR-0030 decisions 10 to 14 fix what this ADR leaves open for CAP-025. Decision 10: the shape of `outcome_reasons` (`{artifact, verdict, reasons}`, `[]` unless `failed`) and `reason` (`null` unless abandoned with `--reason`); both always written, and read as `[]` and `null` when absent. Decision 11: the stored artifact's content hash is recorded on its `artifacts[]` entry, so `run finish` reads no file, and `run status` uses both halves of ADR-0021 decision 6. Decision 12: `RUN_OPEN` reads the latest run's manifest only; its error shape. Decision 13: `run abandon` on a run that is not open is `RUN_NOT_OPEN`. Decision 14: `--reason` is 1 to 4096 bytes of well-formed text, else `FLAG_VALUE_INVALID`. The text below is not edited.

## Context

A run's manifest records one as-of, the pack ids, the artifacts and the verdicts (§9.5, ADR-0006). Agents crash, and harness sessions end mid-run, so a run can be left `open` (SA-Q19). A second `run start` while one is open would interleave writes from two runs.

The Compliance Checker can return `FAIL` for a status pack that `artifact submit` has already stored in `reports/` (SA-Q18). Three things are undefined: what happens to that pack, how a revision is linked to it, what stops an endless revise loop, and what the owner is told. ADR-0002 forbids the clock in behaviour, so there can be no time-based expiry.

## Decision

**One open run per book.**
- `run start` while a run is open is refused with exit 2 `RUN_OPEN`, naming the open run and its `started_at`, with the hint `capdesk run abandon <id>`.
- Any command given `--run <id>` for a run that is not open is refused with exit 2 `RUN_NOT_OPEN`.
- Commands that take no `--run` (for example `prices set` by the owner) still work with no run open.

**`capdesk run abandon <id> [--reason <text>]`** (new command). It closes an open run with `status: abandoned`, `finished_at` and `reason`. It is not gated, because it changes only the manifest. Artifacts and verdicts already stored stay, since artifacts are never deleted. There is no automatic expiry. The Desk Lead abandons a leftover run when `run start` reports `RUN_OPEN`, and must say so in its closing message (kit rule).

**Revisions are new submissions.** Artifacts are never rewritten or deleted.
- A revised artifact is submitted as a new file. Its front matter adds `supersedes: <path>`.
- Verify accepts `supersedes` only when all of these hold: the superseded artifact is in the same run and has the same kind; its latest verdict is `FAIL`; and nothing else already supersedes it. Otherwise `SUPERSEDES_INVALID`, exit 2. Chains are linear, and only a Compliance `FAIL` opens a revision.
- **Bound:** a chain holds at most three submissions per run, the original and two revisions. A fourth is refused with exit 2 `REVISION_LIMIT`. The Desk Lead then stops and hands back to the owner (kit rule). (gf-arch14) The bound is part of `verify` step 4. At submit it is in ADR-0026 step 3 group 5, so it comes before `VERDICT_REQUIRED`. The proposal bound of ADR-0021 rule 7 is the one in group 6.

  The number 3 is this ADR's default. It mirrors the factory's "two rounds then human". No design value exists.

**Manifest changes (amends ADR-0006).**
- `artifacts[]` entries gain `supersedes` (path or `null`).
- `status` takes `open | finished | failed | abandoned`.
- New field `outcome_reasons[]`.

**`run finish <id>`** decides the status. The **head** of a chain is its last submission.
- `finished` when every head artifact of a kind that needs a verdict has a latest verdict of `PASS`. In M0 that is every kind except `compliance-verdict`.
- Otherwise `failed`, with `outcome_reasons` listing each head artifact without a `PASS` and its last verdict reasons.

`run finish` exits 0 either way: it recorded the outcome. `data.status` carries the result, and `run status` reports it. When Compliance runs relative to the owner gates in setup is BA/PM's call (SA-Q5). This rule only needs a verdict per artifact by the time of `run finish`.

**What the owner is told** (the SA-Q18 answer).
- A `FAIL`ed pack stays in `reports/` as a record, linked to its verdict in the manifest.
- The Desk Lead's closing message for a `failed` run states that Compliance failed the pack, quotes the reasons from `run status`, and names the latest revision, if any (kit rule).
- Whether an unverdicted or failed pack should sit in `reports/` at all is the invariant-5 question BA/PM holds (SA-Q6). This ADR does not decide it.

## Alternatives

- **Let concurrent runs share the book.** Rejected for M0: writes from two runs would interleave in the manifest and the as-of. M2 must revisit this, because an unattended `monitor` run may coincide with an interactive one.
- **Expire open runs by age.** Rejected: the behaviour would depend on the clock (ADR-0002).
- **Overwrite or delete the failed pack.** Rejected: it would destroy the record of what Compliance rejected, and core-stored artifacts are append-only.
- **Mark the failed pack in place** (edit its front matter). Rejected: it rewrites a stored artifact and breaks its body hash.
- **Bound the loop only in the kit prose.** Rejected: a weaker model in role-load mode could loop. The core enforces the bound in both dispatch modes.

## Consequences

- A crashed session leaves a visible open run. The next interactive session clears it explicitly, and the trail stays in the manifest.
- `run status` gives a true "finished, with a passing artifact" signal for the harness checks (design 12.4) and the M0 exit run.
- The default base of the `changes` block (ADR-0010) uses the latest `finished` status run, so a failed or abandoned status never becomes "last shown".
- Tests needed: `RUN_OPEN`, `RUN_NOT_OPEN`, abandon, each `SUPERSEDES_INVALID` condition, `REVISION_LIMIT` on the fourth submission, `finished` vs `failed` outcomes, and abandoned runs ignored by the `changes` default.

## Rollback

Before M7: change the bound, allow concurrency, or drop `abandon`, then supersede this ADR. Manifests that hold `abandoned` or `supersedes` stay readable, because the fields are additive.
