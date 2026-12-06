---
id: 20261130T113522Z-security-nfr-decision-4948babd
kind: decision
by: security-nfr
at: 2026-11-30T11:35:22.627Z
verified_by: 
confidence: high
refs:
  - CAP-094
  - NFR-15
  - NFR-14
supersedes: 
seal: sha256:315721f7f2bfd92c257a4798ed851894fb6f16403d7e46afeb489a23d8dc94df
---

Security/NFR cap-094-sec on CAP-094 (P4 parse-work count), branch grugops/ticket-to-pr-CAP-094 at 8333e22 (stacked on CAP-093 702e4d8; QE trial merge into local main 9990a2e clean). I reviewed `git diff 702e4d8..8333e22` read-only. I read the ticket, ADR-0001 rows "YAML pass order" and "YAML parse work (P4)", NFR-15 (target and Known gap), NFR-14, the Tech Lead note cce71516, the engineer note 03d3a955 and the QE note 633b2ee1. I ran the probes in two detached worktrees (8333e22 and 9990a2e, both built with tsc, yaml 2.9.1, Node 26.12.1, linux, machine load 17 to 30), now removed. I edited no ADR, board or ticket.

## Result: PASS_WITH_RISKS
CAP-094 may merge as a narrowing step. It is a strict improvement over main: it refuses a file over the budget before parseDocument, and it changes nothing for a file under the budget except one extra lex. G1 is pre-existing on main and behaves identically there. Holding CAP-094 back would not reduce G1 at all. Merging it needs four conditions, C1 to C4 below. None of them is a code change in this PR.

## (1) Strict improvement over main
- Code: `parseWork` is one pass over yaml's `Lexer` (no CST, no nodes), step 1 of `parseBookPasses` inside the gf-arch47 RangeError guard. The table and the constant occur once in src. `parseVersion` maps the refusal by an exact compare with `PARSE_WORK_REASON`, and no other parseBook reason equals it. `storeScopedVersion` counts after the byte check and before nextNumber, the self-parse and any write. QE's spy test kills the mutation that moves the check.
- New refusals of legitimate books: none possible today. On main and on 8333e22, `storeScopedVersion` has no CLI caller (`git grep` in src: only store.ts). CAP-017 and CAP-020 are in backlog, and memory-bank/plans/releases is empty. So no core-written position version exists anywhere that P4 now refuses. The writer's largest cash-only version falls from 284342 rows (16 MiB) to 258835 rows (15272191 bytes), about 9 per cent fewer rows. That is far beyond any personal book. Rated INFO.
- Error messages: fixed ASCII, no number, no file text. The read gives one FILE_MODIFIED with hint "restore the file from git; ...". That is correct for a hand-placed file, and no core-written over-budget file can exist. The store gives VERSION_TOO_LARGE with the existing hint. A version over both limits gets the byte message.
- Early-stop cost:
  - A refusal returns early, about 219 ms on 16 MiB of `[` (QE).
  - A file under the budget pays a full lex: 0.85 to 1.94 s at 16 MiB (ADR, QE), and about 2 x that for `positions diff` on two near-cap versions. The heap delta is 29 MiB or less, and the lex is collectable before parseDocument.
  - The store path decodes the built bytes once more, a transient string of 15 MiB or less.
  - No NFR sets a latency target (factory nfr perf n/a). Rated LOW, recorded.
- Margin (observation, LOW): the criterion 4 store child at 258835 rows peaked at maxRSS 1553 MiB (engineer note) under the 1536 MiB heap cap and completed. RSS is not heap and the target holds, but the store path has the least headroom.
- Not made worse: every text under the budget reaches the same parseDocument call with the same options as on main. Every text over the budget used to be parsed, and could abort on heap. It is now refused.

## (2) G1: confirmed, and pre-existing on main
Every heavy run was one child at a time, with `--max-old-space-size=1536` (or the 768 proxy where marked), a 10 s SIGKILL timer, and VmHWM polled from /proc. `oom` means V8 printed "heap out of memory".
- Block scalar of blank lines, `k: |\n` + `\n` x 16777207 + `  x\n`, 16777216 bytes, count 174 points (0.0 units):
  - 8333e22: SIGABRT, oom, 6.1 s.
  - 9990a2e: SIGABRT, oom, 5.3 s, VmHWM 1750 MiB. The first run on main was timer-killed with the OOM message already printed, and the second was timer-killed with no message.
- Flow list of aliases, `[` + `*a,` x 1441791 + `]`, 4325376 bytes, 704 of 1408 units:
  - 8333e22: SIGKILL at 10 s with the OOM message printed, VmHWM 1627 MiB. Under the 768 proxy cap: SIGABRT, oom, 6.3 s, 862 MiB.
  - 9990a2e: SIGABRT, oom, 9.2 s, VmHWM 1631 MiB. Under the 768 proxy cap: SIGABRT, oom, 6.3 s, 863 MiB.
  - At n 2800000 (1367 units, near the budget), both refs were timer-killed at 1640 and 1660 MiB VmHWM.
- So G1 is pre-existing. P4 does not cause it and does not close it. The two refs behave the same within noise, as they must, because P4 only adds a pre-pass. I did not re-run the under-indented double-quoted and stray `]` shapes on main. By the same argument they are identical (inferred).
- 1 MiB inputs, a new data point: `(]x79 + \n) x 13107`, 1048560 bytes, 62.6 units, was timer-killed at 10 s at 1079 MiB and still rising on 8333e22. `]\n x 524288` (1 MiB) completed: 7.9 s, maxRSS 840 MiB, refused as not valid YAML. Whether a 1 MiB input can abort under 1536 MiB is `UNKNOWN - verify`, but it can take more than 10 s and more than 1 GiB.

### Severity of G1: MEDIUM. QE's HIGH is overridden, with the reason and owner below.
- Reason:
  - availability only: one command aborts with no JSON result, and the book is byte-unchanged because every reader parses before it writes;
  - pre-existing and unchanged by this PR;
  - today it is reachable only by someone who can already write the owner's private git-backed book, and that person can do worse;
  - it is the exact class the owner accepted as MEDIUM under NFR-15 P3;
  - the default map puts resource exhaustion at ASVS L2 (V2.4.1), which is medium.
- Owner of the rating: the owner. If the owner prefers HIGH, the verdict on CAP-094 does not change: block_on is high, but blocking CAP-094 would leave G1 exactly as it is on main and would remove the over-budget refusals.
- What changes: the owner's MEDIUM acceptance was conditional. The conditions were "stays open until P4 ships" and "P4 must ship before the first ticket that runs a book-reading command unattended". P4 no longer meets the second condition alone, so the unattended deadline now has to move to the G1 follow-up (C3).

### Who can reach the readers with a hostile file
- Today (main plus CAP-094):
  - `positions show` and `positions diff` (stored versions, bounded at 16 MiB);
  - `state.yaml` and `config.yaml` (64 KiB, out of reach: 7.2M points at most);
  - `storeScopedVersion` (no CLI caller).
  The only actor is someone with write access to the book directory: the owner, a process running as the owner, or a coding agent with file-write tools that has been prompt-injected. A hand-placed version has to be self-named (QE built one), so the name-hash check is no barrier.
- Once CAP-010 (policy set), CAP-011 (instruments.yaml), CAP-017 (positions import) and CAP-020 land, NFR-14's untrusted inputs of 1 MiB or less come into play: imported files and submitted policy. P4 can never fire on them, because the densest 1 MiB counts 1126.4 units. So their whole protection rests on the claim "every shape at the budget completes under 1536 MiB", and G1 refutes that claim for shapes at 2.6 to 4.3 MiB. At 1 MiB it is unproven (the stray `]` result above). This is the more reachable surface, and the follow-up deadline has to cover it.

## (3) G2, CPU: LOW for this PR
- Parse CPU and wall time are unbounded, and NFR-15 covers heap only. Measured: a 1 MiB file of stray `]` takes more than 10 s, and 1 MiB of `]\n` takes 7.9 s. QE: `\n` x 4.8M took more than 10 s, and a single line of `]` is quadratic through yaml's prettifyError.
- It is pre-existing. CAP-094 adds at most one lex: about 2 s at 16 MiB, and milliseconds at 1 MiB.
- It is the same class as R2 (the quadratic duplicate-key check), which the owner accepted as MEDIUM. For hand-placed book files it is LOW. It becomes MEDIUM for 1 MiB untrusted inputs once CAP-010/011/017/020 read them.
- Owner: the Architect (gf-arch65 or the follow-up). Fold it into the G1 follow-up as a stated wall-time expectation, or record it as accepted.

## (4) Leakage, NFR-14: PASS
- Each P4 message is a fixed ASCII literal: the parseBook reason, the stored-version message and the store message.
- No count, line or file text reaches a result. `parseWork`'s sum is only compared, never returned to a caller's result.
- ZZMARK is absent from every result in criteria 3, 4 and 6 and in QE's CLI test (JSON and text, empty stderr in JSON mode).
- No `field` or `line` key on any P4 error. `file` is the book-relative path that already appears in every FILE_MODIFIED.
- No new path, write or exec surface.

## Conditions to merge (none is a code change in this PR)
- **C1 (Architect gf-arch65; whoever merges).** The NFR-15 Known gap bullet must not become "Closed by P4" at this merge. Reword it as narrowed: files over 144179200 points are refused before parseDocument, and these shapes under the budget still abort on heap: blank-line block scalar, flow list of aliases, under-indented double-quoted scalar, stray `]`. State that it is pre-existing on main, availability only and owner-accepted MEDIUM.
- **C2 (Architect gf-arch65, then BA/PM for the ticket).** Correct or qualify three texts, and fix the stale 258846 (G3: the measured figure is 258835 rows, 15272191 bytes):
  - the ADR-0001 P4 row and NFR-15 lines that say every shape at the budget completes under 1536 MiB;
  - CAP-094's "NFRs touched" line, which says it "closes the Known gap";
  - the ADR-0001 P4 row, NFR-15 target, and CAP-094 criteria 4 and 6, which use the stale 258846.
- **C3 (Orchestrator to create; owner sets the deadline).** One follow-up ticket for G1, and G2 if the Architect wants it, built on gf-arch65's re-weighting. Deadline: merged before whichever comes first:
  - (a) the first ticket that runs a book-reading command unattended is pulled (this inherits NFR-15's P3 deadline);
  - (b) the first of CAP-010, CAP-011, CAP-017 or CAP-020 merges a reader of an untrusted YAML input of 1 MiB or less.
  Its evidence: a child under 1536 MiB, with a 10 s timer per shape, on each G1 shape at the largest size the new count admits. For 1 MiB inputs, the stray `]` shape at 1 MiB on both kinds of line.
- **C4 (owner).** Re-confirm the NFR-15 MEDIUM acceptance for the remaining G1 shapes, with the deadline in C3, because P4 no longer meets the condition the acceptance was given on.

## Risks
- R-094-1, G1, under-budget shapes abort on heap: MEDIUM (QE HIGH overridden with the reason above). Pre-existing on main. Owner of the risk: the owner. Design: Architect gf-arch65. Deadline: C3.
- R-094-2, G1 at 1 MiB untrusted inputs: `UNKNOWN - verify` for an abort, measured at more than 1 GiB and more than 10 s. MEDIUM once CAP-010/011/017/020 read inputs. Owner: the Architect, gating those tickets' merges under C3(b).
- R-094-3, G2, unbounded parse CPU: LOW now, MEDIUM for 1 MiB untrusted inputs later. Owner: the Architect (follow-up or accept).
- R-094-4, stale 258846 (G3): LOW, docs only. Owners: the Architect (ADR, NFR-15) and BA/PM (ticket).
- R-094-5, store-path headroom (maxRSS 1553 MiB at 258835 rows): LOW observation. Owner: Tech Lead of CAP-017 and CAP-020, who re-measure through their CLI paths.
- R-094-6, calibration on Node 24.11 and macOS: `UNKNOWN - verify` until criterion 2 runs on the CI matrix. A heap abort on any leg stops the ticket for the Architect (ticket floor). Owner: whoever runs CI on the PR.

## Checklist (ASVS L1 filter, relevant items)
- V1.5.1 (restrictive parser configuration): pass. The options are fixed (core schema, no custom tags, merge false), and P4 adds a pre-parse work bound.
- V2.2.1 and V2.2.2 (validation at the trusted layer): pass, in the core before parse.
- V2.4.1 (L2, resource exhaustion): partial (G1 and G2).
- The other L1 items (HTTP, cookies, CORS, authentication, database) do not apply: a local CLI with no network surface in this change.

## Safety
- Every probe ran under `timeout 60` with the parent at `--max-old-space-size=4096`.
- Every parse ran in one child at a time, capped at 1536 MiB (or 768) with a 10 s SIGKILL timer.
- No Node.toString() was called.
- No background process was started, and `ps` shows none.
- Both scratch worktrees have been removed.
