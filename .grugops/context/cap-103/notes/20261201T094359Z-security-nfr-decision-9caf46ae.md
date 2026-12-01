---
id: 20261201T094359Z-security-nfr-decision-9caf46ae
kind: decision
by: security-nfr
at: 2026-12-01T09:43:59.648Z
verified_by: 
confidence: high
refs:
  - CAP-103
  - NFR-15
  - ADR-0001
supersedes: 
seal: sha256:8d9f831714a36da1521a29d807b55306460b0bc32a81b3bb4d61a5fa5ba97772
---

Security/NFR cap-103-sec on CAP-103 (P4b, parts a to h). Branch grugops/ticket-to-pr-CAP-103, head 14e80a6: 5b671b9 is the last src commit, and 14e80a6 adds QE tests only. Base 8333e22. I reviewed `git diff 8333e22 14e80a6` read-only. I read:
- the ticket (criteria, B-1 to B-3, the part g and h approvals, Board notes);
- ADR-0001 rows "YAML parse work (P4)" and "Heavy-child test harness", and the gf-arch75 stopping rule;
- NFR-15 (the current path-A text);
- QE notes dbaecaa6, 16da8efd and 699c03b3, and engineer note 153ff06b;
- owner notes 510b0d69 and d281df06;
- my role's earlier notes 4948babd (CAP-094: C3, C4) and b7971303 (CAP-010: M1).
I compiled yaml.ts and escape.ts at 14e80a6 with tsc into the scratchpad (yaml 2.9.1, Node 26.12.1, Linux).

Probe rules:
- Every parent ran at 4096 MiB under `timeout 300`.
- Every at-budget or 1 MiB parse ran alone in a child, at a cap of at most 1536 MiB, with a 120 s SIGKILL timer.
- n was solved with the branch's parseWork: the largest n within PARSE_WORK_MAX and 16777216 bytes, or the largest n within 1048576 bytes.
- No Node.toString() call was made. No background process was started.

I edited no board, ticket, ADR or NFR-15.

## Result: PASS_WITH_RISKS
- No CRITICAL or HIGH finding (block_on high), and no required fix.
- CAP-103 may move to Ready for UAT.
- P4b with parts a to h closes the NFR-15 Known gap as measured. Nothing measured at the budget aborts under 1536 MiB, and nothing measured at 1 MiB comes near the cap.
- The residuals are LOW. They are G7, G8, G10, G9, S1 and G2 (CPU), and each has an owner below.

## 1. Does P4b close the heap-abort DoS? Yes, as measured
**The original G1 shapes, re-run at 14e80a6 at the budget under 1536 MiB.** Each child exits normally:
- blank-line block scalar (6553600 bytes): ok, 956 MiB;
- flow alias list: alias refusal at line 1, 1337 MiB;
- under-indented double-quoted scalar: not valid YAML at line 1, 744 MiB;
- 80-column `]` lines at 16777200 bytes: not valid YAML at line 1, 78 MiB.

**C3's 1 MiB evidence (criterion 6), re-run at 14e80a6:**
- `]`x79 lines: 0.26 s, 63 MiB;
- one `]` line: 0.18 s, 62 MiB;
- `]\n` lines: 0.30 s, 64 MiB.
Each is refused as not valid YAML at line 1. The CAP-010 one-line tag list at 1 MiB is refused in 1.3 s at 370 MiB.

**G10 (comment lines), new shapes outside QE's 152.** At the budget under 1536 MiB, every one completes or is refused with its reason:
- pure comment runs (`#\n`, `#\r\n`, after `k: a`, between `k:` and its value, indented under `k:`, inside a flow `[`): 486 to 1061 MiB;
- 8 comment lines before each `- a`: 910 MiB;
- `- a\n#`: 1117 MiB.

**G10 combined with G7 and G8, also new:**
- U1 `?\n#\n- a`: refused by K1, 1265 MiB;
- U2 staircase of 8 with comment lines: ok, 999 MiB;
- `- k:` staircase of 16 with comment lines: 1380 MiB;
- `- `x64 with 2 comment lines: 1494 MiB;
- `- [:]:` staircase of 8 with 2 comment lines: refused by K1, 1508 MiB; with comments between the levels, 1376 MiB;
- `- [a]:` staircase of 16 with 2 comment lines: refused by K1, 1517 MiB.

**A cap sweep on my two worst shapes.** Both complete under a 1408 MiB cap and both abort on heap under 1344 MiB. QE found the same band, so they belong to G8 and G10, not to a new class.

**Inputs of 1 MiB or less, the densest heap per byte I know of,** under 1536 MiB:
- nested flow in block items (`- [[[[[[[[a]]]]]]]]`): 788 MiB;
- `- `x64 with comment lines: 678 MiB;
- `- `x256: 639 MiB;
- `- [:]`: 531 MiB;
- `- [a]`: 503 MiB;
- `- [:]:` staircase with comments: 401 MiB;
- U1: 418 MiB;
- `-\n`: 414 MiB;
- `- k:` staircase of 16: 227 MiB.

So no 1 MiB input comes within about 700 MiB of the cap, and CAP-010's M1 condition holds at this head.

Residual ratings:
- **G10-QE, comment lines cost more heap than they are charged: LOW.** No file within the budget aborts under 1536 MiB in QE's runs or mine. At 1 MiB it is far from the cap. The worst measured shapes need a heap cap between 1344 and 1408 MiB, so about 128 to 192 MiB of headroom stays (8 to 12 per cent). A follow-up ticket is recommended (Architect gf-arch80). It is not a C3-deadline item, because nothing aborts.
- **G7-QE, two nest forms h does not charge: LOW.** U1 is refused by K1 after compose. Both U1 and U2 complete under 1280 MiB (QE), and with comment lines at 1265 and 999 MiB. Fixing it is a wording change for the Architect.
- **G8-QE, shapes that complete under 1536 MiB but not under 1280 MiB: LOW.** Under the gf-arch75 stopping rule they are calibration additions, not defects. The margin is thin, so cross-platform behaviour carries the risk. Node 24.11 and macOS are `UNKNOWN - verify` until the heavy files run on the CI matrix. QE's file pins three of these shapes, so CI checks them.

**C4: met.** The owner approved the NFR-15 path-A text by name (d281df06). It keeps the owner-accepted MEDIUM as the umbrella for any shape found to abort later. The C4 fallback was not needed (board, 2026-11-30). No shape aborts under 1536 MiB, so the stopping rule's by-name re-confirmation is not triggered. It becomes due if any CI leg shows a heap abort on a G8 or G10 shape. That abort would also stop the ticket for the Architect under the criterion 7 CI rule.

**C3: met by this merge.**
- CAP-010 is in Ready for UAT and not merged, and its merge is gated on CAP-103 (M1).
- CAP-011 is in Ready, and CAP-017 and CAP-020 are in Backlog.
- The board shows no unattended book-reading ticket.
- C3's 10 s per-shape timer is superseded by gf-arch72's 120 s safety net (the heap cap carries the claim). I confirm that here, as the board asked. The C3 1 MiB shapes take 0.3 s or less anyway.
- Carried from b7971303 M1: CAP-103's head moved after ce32f65, so CAP-010's merge-forward must re-run the five-entry-point stray-`]` probe (sec010r-probe.mjs) on the merged result.

## 2. Fail closed (G2-QE): correct on yaml 2.9.1; one upgrade mode is uncovered (S1, LOW)
**Correct on 2.9.1:**
- Rules (1) and (2) catch every top-level `error` token and every `doc-end` before a document in the token generator, so `composer.next` never pushes one.
- yaml 2.9.1 has two catch blocks that FIRST_ERROR can pass through: compose-node's composeCollection and compose-scalar's tag.resolve. Both call `onError` again, and the callback throws again once `error` is set. directives.js and resolve-flow-scalar wrap only decodeURIComponent, a RegExp and fromCodePoint, never a callback.
- `decorate(doc, true)` merges the composer's own lists into `doc.errors` and `doc.warnings`, and the fail-closed check refuses on those.
- So no parse error becomes an accept on 2.9.1. The committed differential (20000 texts, never skipped), QE's 110000-text and 83000-text runs, and the "callback ignored" simulation all agree.

**S1 (LOW, defence in depth): the check covers only one of the two plausible failure modes of the private `onError` override.** In the second mode, a yaml release calls the user's callback inside try/catch and swallows its throw. Then `error` is recorded but the composer finishes normally, yaml's lists stay empty, and `firstErrorParse` never checks `error` after a normal return.
- Simulated with a `Composer.prototype.onError` setter that wraps the callback: 12 of 14 invalid texts were ACCEPTED, with recovered values. For example, `a: 1\n b: 2\n` gave {a: {"1 b": 2}}, `k: [a\n` gave {k: [a]}, and `\ta: 1\n` gave {a: 1}.
- Not reachable today: the lockfile pins 2.9.1, and package.json says ^2.9.1. On such an upgrade the committed criterion-4 differential would fail in CI, so the gate catches it.
- Hardening, recommended and not required: after `compose(...)` returns, add `if (error !== undefined) return refuse(error);`. Add this simulation to yaml-fail-closed.test.ts.
- Owner: Software Engineer, in a follow-up or at the next yaml upgrade. The Orchestrator places it.

## 3. Heavy-child harness: PASS
- Every CAP-103 parse child uses `--max-old-space-size=1536`, `spawnSync` with `timeout: 120_000` and `killSignal: SIGKILL`, one child at a time within a file (synchronous, no `.concurrent`).
- The declared test timeouts are at least children x 120 s + 60 s (180, 300, 360 and 420 s).
- The builder children use 4096 MiB with SIGKILL at 60 and 240 s.
- The heavy project has groupOrder 1 and maxWorkers 2, and the light project excludes the same exported list.
- The guards read the dash, underscore and `--max-heap-size` spellings, run-time caps, concatenated caps, and helpers and fixtures under test/.
- I ran the ADR's review grep (`git grep -nE "max[-_]?(old[-_]?space|heap)|space_size|heap_size|resourceLimits" -- test/`) at 14e80a6. Every CAP-103 spawn site is capped and on the list, and no uncapped heavy spawn exists.
- No bypass beyond the ADR's accepted LOW residuals: an uncapped child, worker `resourceLimits`, and a split flag name.
- INFO: maxWorkers 2 lets two 4096 MiB builder children run at once. That is a reliability point for small CI runners, not a security one. The CI matrix shows it.

## 4. CPU (G2): LOW, unchanged; no quadratic behaviour
- **parseWork at 1, 4 and 16 MiB on 18 shapes is linear.** The shapes include plain, double-quoted, escaped, single-quoted and block-scalar text, comment runs, unterminated quotes, `- `x256 nests, a 64-deep indent staircase, `%TAG` and `---` lines, and the early-stop `[`. The worst is 1.34 s at 16 MiB (`#\n` lines, `---` lines). Part h's `columnAfter` and `lineBreaks` are linear in the token length.
- **Full parseBook at the read bound or the budget:**
  - the worst measured is 6.9 s (the one-line tag list, 4.5 MB);
  - my comment staircases took up to 9.1 s under 1536 MiB and 9.5 s under 1408 MiB, and QE recorded 25 s under a 1280 MiB cap (GC pressure);
  - a 16 MiB plain line takes 0.1 s, a 16 MiB escaped double-quoted scalar 0.55 s, and `%TAG` lines 3.5 s.
- **At 1 MiB:** 2.5 s at most. The CAP-010 tag-list quadratic (26 s at the base) is gone: 1.3 s.
- G2 stays LOW for hand-placed files. For 1 MiB untrusted inputs it drops from the earlier "MEDIUM later" to LOW, as measured. Owner: Architect.

## 5. NFR-15 path-A text (G9): LOW, for gf-arch80
Two sentences are inaccurate:
- "at most 1513 MiB RSS" is refuted: QE measured 1545 to 1575 maxRSS, and I measured 1517, under the 1536 MiB cap.
- "The worst block nests also complete under 1280 MiB, as `- [a]` does" is refuted by G8: QE's three shapes and my two abort under 1344 or 1280.

The load-bearing claim, that every measured shape completes under 1536 MiB, holds. The text overstates the headroom: it is about 8 to 12 per cent of the cap, not the 17 per cent the 1280 figure implies. Suggested direction, the Architect's to word: maxRSS up to about 1575 MiB under the 1536 MiB cap; the worst measured shapes (G8, G10) need a cap between 1344 and 1408 MiB; `- [a]` completes under 1280. Docs only, so it does not block. I did not edit NFR-15.

## NFR-14 and NFR-10
- **NFR-14: pass.** firstErrorParse keeps only a code and an offset. parseBook maps the code to a fixed reason through `Object.hasOwn(REASONS, …)`, with "not valid YAML" as the default. The fail-closed branch uses `code` and `pos[0]` only. No message, token or file text reaches a result.
- **NFR-10: pass,** per QE criteria 5, 8 and B3 (no reason or line moved; the writer pins hold at 258835 rows).
- Compliance Officer: not needed. `compliance_regime` is empty, the change involves no personal or financial data, and it adds no egress.

## Findings and accepted risks
| id | rating | status | owner |
|---|---|---|---|
| G10-QE comment lines under-charged | LOW | accepted; follow-up ticket recommended | Architect gf-arch80, then BA/PM |
| G7-QE U1 and U2 not charged by h | LOW | accepted; ADR wording | Architect gf-arch80 |
| G8-QE minimum cap 1344 to 1408 MiB on the worst shapes; Node 24.11 and macOS `UNKNOWN - verify` | LOW | accepted; CI matrix on the PR; an abort on any leg stops the ticket (criterion 7) and triggers a by-name C4 re-confirmation | whoever runs CI on the PR; the owner for C4 |
| G9 NFR-15 path-A figures stale | LOW | docs | Architect gf-arch80 |
| S1 fail closed misses a swallowed callback throw (12 of 14 accepted under simulation; unreachable on 2.9.1; the differential catches it in CI) | LOW | recommended one-line hardening | Software Engineer (Orchestrator places it) |
| G2 parse CPU (linear count, at most 1.34 s; full parse at most about 9.1 s at the budget under 1536 MiB, at most 2.5 s at 1 MiB) | LOW | accepted, unchanged | Architect |
| Harness residuals (uncapped child, resourceLimits, split flag) | LOW | accepted in ADR-0001 gf-arch73 and gf-arch75 | QE review grep |
| C3 | met by this merge | CAP-010 merge-forward re-probe carried (b7971303 M1) | Orchestrator |
| C4 | met (d281df06) | re-confirmation by name only if an abort appears | owner |

## Checklist (ASVS L1 filter)
- V1.5.1 (restrictive parser configuration): pass. The four fixed options are spied (criterion 3), with parse work bounded before the parse and a stop at the first error.
- V2.2.1 (validation at the trusted layer): pass.
- V2.4.1 (L2, resource exhaustion): pass for heap at the budget as measured. CPU stays LOW (G2).
- The other L1 items (HTTP, sessions, authentication, database) do not apply.

## Evidence (scratchpad, d3de2b48)
- Scripts: sec103/run.mjs, child.mjs, shapes.mjs, fc.mjs and cpu.mjs.
- Logs: sec103/sec103-{c1..c5,m1,g1,g6,p1,p2,fc,cpu}.log.
