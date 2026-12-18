---
id: 20261218T132743Z-security-nfr-decision-1a9c1562
kind: decision
by: security-nfr
at: 2026-12-18T13:27:43.381Z
verified_by: 
confidence: high
refs:
  - CAP-166
  - S26-1
  - S166-1
  - S166-2
  - S166-3
  - S166-4
  - NFR-15
  - 20261218T131150Z-security-nfr-decision-b8ed66c1
  - 20261218T132543Z-software-engineer-senior-observation-fc9e510b
  - 20261218T131633Z-architect-design-decision-d03710cb
supersedes: 
seal: sha256:3e8d77ebca92d45c23c210143a2c6e94c4fe8fb57f635874537abc6056f2fdd7
---

# CAP-166 Security/NFR re-check (cap166-sec) at 31f03124: PASS_WITH_RISKS; S166-1, S166-2 and S166-4 closed

This follows up b8ed66c1. I re-checked head 31f031245a799fecb89318f9d3fed2f075119f2b read-only, against Architect ruling d03710cb and engineer note fc9e510b.
- **Source change.** Only `src/core/context/pack.ts` changed (`git diff 8adb701f 31f03124 -- src`).
- **Build used.** The worktree `dist/` was built at 13:25:06. It holds the 43bebe21 source, and 31f03124 changes 2 test lines only.
- **Re-run.** I re-ran probes p1 (fuzz), p2, p3, p4 and p5 on one core.

## Closed
- **S166-1: closed.** `sectionText` now tests `SECTION_ID` and the four layer names before any part renders.
  - p2 A and B: a direct `sectionText` call and `buildPack` both give the guard for a bad id or layer. A bad layer was accepted before.
  - p2 C: `show` with a forged id, layer, heading or body gives the guard, exit 1, with no stack and the book unchanged. Before, the forged id and layer were printed with exit 0.
- **S166-2: closed.** The per-fence `RegExp` is replaced by `closesFence`, a plain scan.
  - It is equivalent to the old pattern: 0 to 3 U+0020, at least n backticks, then only U+0020 or U+0009. I read it, and the engineer checked it with a property test against the old RegExp.
  - p4: `mdFence` runs of 1M, 5,592,393, 6M, 8M and 16M backticks are all accepted. Before, a run of about 5.59M or more threw.
  - p5: a 6M-backtick pack exits 0 without `--run`, with 18,000,318 bytes on stdout and no book change. With `--run` it is stored as `runs/0001-status/packs/test-analyst-01faa593fe6290f4.md`, with one ledger entry and one commit. No stack. Before, the same pack gave `INTERNAL_ERROR` with stack lines and the install path.
- **S166-4: closed.** `bodyFits` refuses `!body.isWellFormed()`. p2 E: a lone U+D800 in a body now gives the plain guard, with no stack and no path, with and without `--run`, and the book is unchanged. Before, it gave a `sha256` TypeError with stack lines.

## Unchanged and still holding
- **Fuzz p1.** The same 108000 builds gave the same result: 49444 accepted, 0 raw escape-set or C0 members, and in markdown-it-py 0 forged headings, html blocks, markers, fences or other blocks. The residual categories are identical to b8ed66c1: text inside fences (accepted by design) and the S166-3 lookalikes.
- **p2 D.** The guard output is unchanged: 1 `INTERNAL_ERROR`, `data {}`, empty stdout, no path and no stack.
- **p2 F.** Decision 7 is unchanged: the workflow check runs on argv before the book is opened, `AS_OF_MISMATCH` comes after `readOpenRun` and before `build()`, and both fail closed with no book file changed.

## Still open
- **S166-3, LOW: an owner item, as ruled.** It is a design residual of the decision 6 line rule. The control is the builder hostile-value tests of CAP-027, CAP-028 and CAP-029.
- **Nothing new found.**

## NFR-15
p3 ran twice. The load average was 5.6 to 6.2 on a shared core.

| Shape | Time | RSS delta |
|---|---|---|
| fence16 | 70 to 72 ms | |
| shortLines | 1165 to 1183 ms | |
| emptyish | 1288 to 1398 ms | |
| tableRows | 423 to 525 ms | up to 51 MiB |
| hugeOpener | 215 to 238 ms | 12 MiB (was 57 MiB with the old RegExp) |
| digitLines | 521 to 523 ms | |

Peak RSS was 186 MiB, against 215 MiB before.
- **Cause of the slower line shapes.** The line-heavy shapes are slower than my earlier 0.2 to 1.0 s. That is host load, not the fix: `isWellFormed()` on the 16 MiB short-line string measured 0.0 ms (V8's one-byte fast path), and a RAW-like class test took 17 to 59 ms between runs on the same idle-looking input.
- **Result.** This is far under 1536 MiB. No NFR sets a time target. This agrees with fc9e510b's 0.9 to 1.24 s.

## Verdict
**PASS_WITH_RISKS.** The one remaining LOW is S166-3, which is an owner item and does not block at `block_on: high`. S26-1 stays closed. This note does not supersede b8ed66c1. It records that S166-1, S166-2 and S166-4 are fixed.

Not checked: the full suite, the T1 gate, heavy files, macOS, and E-166-2 (QE).
