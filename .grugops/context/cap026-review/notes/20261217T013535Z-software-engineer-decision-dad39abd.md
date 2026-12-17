---
id: 20261217T013535Z-software-engineer-decision-dad39abd
kind: decision
by: software-engineer
at: 2026-12-17T01:35:35.195Z
verified_by: 
confidence: high
refs:
  - CAP-026
  - cap026-review
  - 7fdcced1
  - ADR-0032
  - ADR-0002
  - ADR-0026
  - ADR-0007
supersedes: 
seal: sha256:90c12cf3449851e3f17447fc7acffee5835d42e2a8a9c5bac87ed6933067b38b
---

Review: pass

Commit: 7fdcced1
Ticket CAP-026, task cap026-review. Diff fdc9d3db..7fdcced1, read in full against pr-review-checklist.md, in a context separate from the author's. Findings formed before the author's notes were read. No HIGH or MEDIUM finding; nothing blocks.

Findings (all non-blocking):
- L1 LOW, spec conflict, src/core/context/pack.ts, buildPack's fill loop. A non-required section that shows only "Not available: ..." is still skipped and listed under `## Omitted` when its bytes do not fit the remaining budget. Probed on dist: budget 2048, no positions head, required section near the limit: `omitted: ["pos"]`. ADR-0026 gf-arch8 and the ticket scope say such a section is "not omitted" and "never listed". ADR-0032 decision 3 and NFR-07 require skip-and-list when a section does not fit. The code follows the later rule, which is the safe one. Fix: an Architect pointer line in ADR-0026; no code change.
- L2 LOW, unruled, src/core/run/commands.ts, storePack. `--workflow` and `--as-of` are not compared with the run's own. Probed: a `status` pack stores in run `0001-setup`, exit 0. I found no ADR or criterion that asks for a check. Route to the Architect before CAP-027.
- L3 LOW, lean `reuse`, src/core/run/manifest.ts, packFile. It repeats `slice(7, 23)`; `id16` is exported at src/core/context/pack.ts:45. Advisory.
- I1 INFO, src/core/context/builders.ts, PackInput. It has no run id, so the Compliance builder cannot give `PROPOSAL_NOT_IN_RUN` (ADR-0025) without widening it. CAP-027 work.
- I2 INFO, memory-bank/30-architecture.md:33 says src/core/context is not started and has no line for src/core/packs. Planning update at landing.

Answers:
1. src/core/packs is consistent with ADR-0002 rule 2 (gf-arch40), which says `context --run` is put together in tier (a) and passes data or a lookup into data-only code. Disk access still goes through src/core/book. ADR-0008's role builders still fit in src/core/context/roles. No ruling needed.
2. A, B, A: correct, and it is the ADR-0032 decision 4b wording ("unless a file with exactly the built bytes is already at its path"). Probed on dist: file damaged gives FILE_MODIFIED, file deleted gives FILE_MISSING, both exit 2 at step 2a; the damaged file was left as it was. The same refusal for a damaged latest pack. A ledgered file with other bytes gives FILE_IMMUTABLE (read in the tests, not re-run). The plan's roles[] rule would skip the writer's check when an entry exists but the bytes differ.
3. Pinned profile: not a defect of this ticket. No criterion asks for it, no code on this tree enforces it, and `run start` is itself denied under readonly, so the core only writes `interactive` manifests today. It belongs in the shared profile check, for every `--run` writer, before M2 `monitor`. Architect note 212468c5 left it "with CAP-025 and CAP-026"; CAP-026's criteria do not carry it and a grep of CAP-025 found no mention, so it needs a BA/PM ticket.
4. E-4: enough. READS is 14 (13 plus `show`; `context` is not in it, its `mutates` is a function). Hosted macOS at 13 reads, runs 49901709439 and 49920037692: clean-book case 4726 and 3272 ms; edited case 8922 and 9176 ms. Scaled to 14: about 5.1 s and 9.8 s; twice, rounded up to 5000: 15000 and 20000. Declared 20_000 and 25_000. Only two hosted legs with CAP-030 were read.
5. Lean: only L3. The extra guard cases (undeclared kind, refused argument) stop records that `show` could not resolve.

Not checked: no test, lint or typecheck was run here (the author's T1 is relied on); T2; macOS at 7fdcced1; the merge with CAP-025; heavy files; the author's mutation claims; security and QE depth.
