---
id: 20261130T222702Z-architect-design-decision-4a1f7d75
kind: decision
by: architect-design
at: 2026-11-30T22:27:02.379Z
verified_by: 
confidence: high
refs:
  - CAP-103
  - NFR-15
  - ADR-0001
  - ADR-0006
supersedes: 
seal: sha256:cd2744877108c1955bb4282e491a1e5e70cd5a685e4713e33afe8d6e5ec214a0
---

Architect/Design gf-arch75. Answers the CAP-103 QE re-check (context `cap-103`, note 20261130T210148Z-qe-e2e-decision-16da8efd): G5-QE MEDIUM, G6-QE LOW, the G3 residuals, and the stale "owner sign-off pending" text. ADR-0001 and ADR-0006 are amended; every new line is marked "(gf-arch75)". NFR-15 is not edited; both drafts are below.

Method and safety:
- CAP-103 e363577 in a detached scratch worktree (scratchpad `arch75/`, removed after). yaml 2.9.1, Node 26.12.1, Linux.
- Part h was prototyped in scratch src only, with its two weights read from an environment variable so one build could be swept. That device is scratch only; it must not reach src.
- Every heavy parse ran alone in a child: at most 1536 MiB heap, 120 s SIGKILL, one child at a time. Every batch ran under `timeout 300`; the parents ran at `--max-old-space-size=4096`. No `Node.toString()` call was made.

## 1. The general rule: part h
The per-shape loop stops here. This is the third class found after a weight fix (gf-arch65, then gf-arch73 part g, now G5/G6), so part h is a structural bound for block nesting, not one more weight.

**What costs.** Each level of block nesting builds a CST collection with its first item and a composed collection, and for `?` also a Pair and an empty value scalar. The table pays for an item through its indicator plus the node token inside it. A collection that is the whole content of an item, key or value has no node token of its own. It paid only its indicator and a space: 80 points for `- `, 85 for `? `. A `k:` staircase pays a key, a colon and a line end: 132 points a level.

**The rule (ADR-0001 row "YAML parse work (P4)", part h; owner decision pending).** In block mode the count keeps two more things:
- the column of each token, in UTF-16 code units since the last line break (zero-width markers add none);
- at most one pending indicator: a `-`, `?` or `:` that stays pending while only spaces, line ends, comments, anchors and tags follow it. Its column is its own, except for a `:` that ends an implicit key; then it is the column of the key's first token. Any other token clears it, and a flow-mode token never sets it.

Three cases add nest:
- (1) a `-`, `?` or `:` while an indicator is pending, at a greater column; or a `-` at the same column under a pending `:` (a list as a map value at its key's indent);
- (2) the `:` that ends an implicit key whose first token came while a `:` or `?` was pending, at a greater column (a map as a map value, or as an explicit key);
- (3) a `[` or `{` while a `?` is pending, at a greater column (a flow collection as an explicit key).

Nest is 30, and 50 when the pending indicator is `?`. A collection under a pending `?` is an explicit key that is a list or a map. K1 refuses it anyway, so the 50 changes only the reason of a file over the budget.

These add nothing:
- an implicit key under a pending `-` (a map in a list item, the way the core writes rows; its colon pays for it);
- a sibling at the same column (`-\n-\n`, `? a\n: b\n`);
- `k: [a]` and `[a]: b`.

**Cost in code.** Two integers and three booleans in `parseWork`, with no stack, still one Lexer pass. The scratch prototype is about 45 lines (`arch75-h-prototype.diff`).

**Per byte.** A charged indicator needs its own space or line end, so 2 bytes carry at most 90 + 15 + 30. A charged key or flow key needs at least 3 bytes. The largest weight per byte stays 110 (a flow open). So:
- no 64 KiB file and no 1 MiB input can reach the budget;
- B2, B-3 (110 × bytes + 25) and criterion 5 hold unchanged.

I checked this by running the light count tests with h at N=30: 111 of 111 passed. A control at N=100000 failed exactly the two per-byte properties, so the variable was live.

## 2. Measurements
**Instrument.** The smallest heap cap, in 8 MiB steps, under which `parseBook` completes at a quarter of the at-budget n, times 4. Call it "MiB-equiv".
- `- [a]`, the calibrated worst, gives 1248.
- It reproduces the QE outcomes: `? `×64 1568 (aborts at 1536), `? ? a` 1344 (completes at 1536, aborts at 1280), `- `×64 1504 (completes at 1536).
- Resolution is about ±32. A live-heap-after-gc proxy was tried first and rejected: it ranked `- [a]` above shapes that abort.

**Before h vs with h, in MiB-equiv.** Notes on the table:
- "–" means not measured on this instrument; the at-budget runs below cover that shape.
- "N=30" means h without the key weight. Every count with the final weights is at least that, so the heap is at most that.

| shape | before | with h |
|---|---|---|
| `? `×2 | 1344 | 1088 |
| `? `×8 | 1568 | 1216 (N=30) |
| `? `×16, ×256 | 1568 | – |
| `? `×64 | 1568 | 1184 (N=30) |
| `- `×2 | 1216 | – |
| `- `×8 | 1440 | – |
| `- `×64 | 1504 | – |
| `- `×256 | 1505 | 1120 |
| `- `×256, empty end | 1537 | 1120 |
| `- ? `×32 | 1504 | 1120 (N=30) |
| `-\n  -` staircase, d=8 | 1344 | – |
| `k:` staircase, d=8 | 1312 | 1088 |
| step-1 `k:` staircase, d=16 | 1344 | 1120 |
| `- k:` staircase, d=16 | 1376 | 1216 |
| `k:` with `[a]` leaves | 1312 | 1120 |
| `? [a]` | 1344 | 1120 |
| `? k:` alternation | 1312 at N=30 | 1216 |
| `k:` then `?` alternation | 1312 at N=30 | 1248 |
| `? k:` staircase | 1280 at N=30 | 1216 |
| `- [a]` (reference) | 1248 | 1248 (h adds nothing) |

At the base, step-1 `-` and `?` staircases of 16 measured 1376 and 1440. With h, they pass the 320 MiB screen below.

**Why 30 and 50.**
- At N=20 (measured): `- k:` staircases 1280, over the reference. Other values at 20: `- `×256 1216, `k:` 1152, `-\n  -` 1184.
- 50 is the smallest multiple of 10 for the explicit-key families. At 40, `k:` then `?` is estimated at about 1268; that is interpolated, not run.

**The systematic sweep: 542 shapes from a grammar.** The generator is `arch75-shapes.mjs`. The grammar:
- elements `- `, `? `, `k: `, `? a` then `: `, and `: `;
- chains of 1, 2, 4, 8, 16, 64 and 256 of one element;
- joins: on one line, by a line end with an indent of 2 or 1, or alternately;
- every ordered pair of elements at 8 and 64;
- anchors, tags or comments at every level;
- an indent of 4;
- 24 seeded random chains;
- leaves `a`, empty, `[a]`, `{a: b}`, `"a"` and `|`;
- plus the QE G5/G6 shapes and the references.

Each shape ran at a quarter of its at-budget n under a 320 MiB cap (`- [a]` needs 312):
- under h (final weights): 542 of 542 complete or are refused with their reason;
- under N=30 alone, 540 passed; the 2 failures were `? k:` alternations (`QKcs-a-8`, `KQs-a-8`), which led to the key weight of 50;
- outcomes: 152 accepted, 161 duplicate key, 98 K1, 123 not valid YAML, 6 tag;
- with a first draft of h that charged indicators only, the `k:` staircases and `? [a]` failed; that led to cases (2) and (3).

**At the budget, full `parseBook`, 1536 MiB cap** (maxRSS MiB / wall s; every run completed or was refused with its reason):
- G5 `? `×d (K1 at line 1): d=2 1213 / 9.4; d=4 1123; d=8 1134; d=16 1125; d=32 1122; d=64 1120 / 11.5; d=128 1119; d=256 1117. QE saw a heap abort at d=16 and at 64 or more.
- `- ? `×32: 1147. `? &a `×64: 1036.
- G6 `- `×d (ok): d=4 1187; d=8 1356; d=16 1388; d=32 1406; d=64 1447; d=128 1450; d=256 1440; d=512 1402 / 21.3. QE saw 1589 to 1652.
- d=256 variants: empty end 1333 / 20.5; CRLF 1449; `[]` end 1450.
- Sweep worst:
  - `k:` then `?` 1363;
  - `? k:` 1334;
  - `? k:` staircase 1322;
  - `- k:` staircase d=16 1376 / 22.9 (the highest block nest);
  - `-\n  -` d=8 1361;
  - `k:` d=8 1242;
  - step-1 `k:` d=16 1252;
  - `? [a]` 1237;
  - `? ` empty end ×64 1114;
  - `- `×8 with `|` leaf 1333;
  - `- `×256 with `{a: b}` leaf 1397.
- Same session: `- [a]` 1440, `- [:]` 1494, QE's `- &a [`×32 1453.

**Margin: 1280 MiB cap at the budget, 21 of 21 complete:**
- `- `×16 1291, ×64 1367, ×128 1290, ×256 1312, ×512 1302;
- ×256 CRLF 1308, ×256 `[]` end 1309;
- `? ? a` 1146, `? `×64 1118;
- `k:` then `?` 1349, `? k:` 1331, `? k:` staircase 1322;
- `-\n  -` 1276, `- k:` staircase 1342, `k:` 1251;
- `- `×8 with `|` 1269, ×256 with `{a: b}` 1310;
- `? [a]` 1232;
- QE anchored flow nest 1273;
- `- [a]` 1361, `- [:]` 1369.

**Worst maxRSS of a block nest with h:** 1376 MiB under 1536 (`- k:` staircases), below `- [a]` (1440) and `- [:]` (1494) in the same session. maxRSS varies by up to about 75 MiB between runs (gf-arch73), so the 1280 cap runs are the margin evidence.

**CPU.** The slowest at-budget child was 22.9 s, far from the 120 s kill. G6 `- `×512 took 21.3 s under 1536 and 9.3 s under 1280.

## 3. What h newly refuses (hand-placed files near the budget only; never a file the core writes)
At-budget n before and after h:
- `- - a` lists: 771011 → 664420 items;
- `- `×8: 216160 → 164400;
- `-\n  -` staircases of 8: 186760 → 146821;
- `k:` staircases of 8: 134999 → 112816;
- `- k:` staircases of 16: 78872 → 70745;
- `- - [a]`: 442267 → 404997;
- `- `×256: 7030 → 5120.

Collections used as explicit keys change reason only, from K1 to the parse-work reason: `? ? a` 731874 → 583721, and `? [a]` 574419 → 479000. Lists of empty items (`- \n`, 1802239) and flat maps do not move.

## 4. Writer and master pins
- **Cash.** Measured with CAP-103's own builder test under h: the cash limit stays 258835 rows (246064 head rows plus 12771 ZZMARK rows) and 15272191 canonical bytes (15336125 for ZZMARK). The count moves 144178931 → 144179021, and 258836 rows count 144179488 → 144179578.
  - The `origin` map and the `accounts` and `cash` lists each add 30. A version with positions adds 30 more, so at most 120 a version.
  - Position rows are flat, so they add nothing.
- **JSON-flow master.** Unchanged at 105240 entries: it holds no block indicator.
- **Canonical block master.** Keeps 205676 entries unless it holds more than 10 nested block containers (headroom 309). Its exact count is `UNKNOWN - verify` until the dev re-measures B5.
- **Policy.** A policy version gains 30 per nested block container. Its effect on CAP-010 criterion 26 is `UNKNOWN - verify` until CAP-010's merge-forward re-run, which solves its fixtures at test time.
- **Tests that pass unedited under h** (measured): the CAP-094 calibration (4/4; it solves n and its `- - -` and `- ? ""` shapes are charged), `parse-work-write.test.ts` (4/4), `positions-diff-heap.test.ts` (1/1), `parse-work-p4b-children.test.ts` (8/8) and `parse-work-p4b-qe.test.ts` (8/8).
- **Not run under h:** CAP-103's `parse-work-calibration-p4b.test.ts`. h only raises counts, so every shape's n can only shrink, and its expected results pin lines 1 to 3, which do not depend on n. `write-cap`, `cap074-qe`, `parse-work-read` and `parse-work-diff-qe` were not run either; each version gains at most 120. The dev round runs them all.

## 5. Recommendation: A, fix in place, with a stopping rule
CAP-103 gets one more dev round, size M:
- part h, red first;
- the calibration additions;
- the two G3 guard lines;
- the `yaml.ts:65` comment fix;
- its own five writer-pin literals.

Then QE re-check and Security/NFR. Reasons:
1. **The owner acts once, with no signed lines.** A needs one ruling, on h. No merged test line moves, and no owner-signed line moves (B-1, B-2, B-3 and the three part-g lines all stay). B needs the owner twice: the C4 re-confirmation now, and h in P4c.
2. **h is measured on this head.** It covers the whole grammar sweep, and every CAP-103 test file that meets it passes unedited, except five of its own literals.
3. **h is monotone: it only adds weight.** A fault in it can refuse more, which the writer pins, the per-byte properties and the calibration file catch. Or it can leave a class open, which is today's state. It cannot accept a file that today refuses. That bounds the review risk of a stateful rule in the shared reader.
4. **CAP-010's condition holds either way.** QE: the G5 shapes at 1 MiB complete at 602 to 636 MiB. CAP-010 waits one round, and its merge-forward re-probe (Security note b7971303) is due anyway because CAP-103's head moved.
5. **The NFR-15 text the owner approved becomes true again.** The Value line holds for every measured class.

**Stopping rule (ADR-0001 Consequences, gf-arch75).** It ends the loop in CAP-103:
- A shape at the budget that completes under 1536 but not under 1280 is added to the calibration file. It is not a defect.
- A shape that aborts under 1536 and that h should bound means h is wrong. It goes to the Architect and blocks.
- A shape outside the classes a to h does not block or re-open CAP-103. It is rated under the NFR-15 MEDIUM acceptance, the owner re-confirms C4 for it, and a follow-up ticket fixes it under the C3 deadline.

**When to take B instead.** Take B if the owner wants CAP-010 first or declines h for now:
- CAP-103 merges at e363577 (parts a to g) plus the one-line comment fix. It is a strict improvement: G5 aborts and G6 is thin at 8333e22 too, which admits a larger n.
- The owner re-confirms C4 MEDIUM by name for block nests.
- NFR-15 takes the path-B text.
- P4c carries h, the two G3 lines and the calibration additions, with the C3 deadline: merged before the first ticket that runs a book-reading command unattended is pulled.

## 6. Owner items
Path A:
1. Rule part h (nest 30; 50 under a pending `?`). It refuses the hand-placed ranges in §3. The Architect recommends approval.
2. Approve the NFR-15 path-A text below. It replaces the gf-arch73 path-A text approved on 2026-11-30, which G5 refuted.
3. No test line needs a name. Merged lines that move: none. CAP-103's own lines that move (no owner name), in `test/core/positions/parse-work-write-p4b.test.ts`:
   - :75, the title: "258835 rows count 144178931 (15272191 bytes in the canonical version); 258836 rows count 144179488" becomes "... count 144179021 ...; 258836 rows count 144179578";
   - :110 `expect(built.countK).toBe(144178931)` → 144179021;
   - :111 `expect(built.countK1).toBe(144179488)` → 144179578;
   - :115 `canonicalCount` 144178931 → 144179021;
   - :116 `canonicalCount1` 144179488 → 144179578.
   - :107, :109, :112-114 stay.

Path B:
1. Re-confirm the C4 MEDIUM acceptance by name for block collections nested as the whole content of a block item, key or value (G5, G6), "until P4c merges".
2. Approve the NFR-15 path-B text.
3. Later, in P4c: rule h.

## 7. G3 residuals (ruled per the ADR-0002 gf-arch68 stopping rule)
- (a) `--max-heap-size=N` is a direct heap-cap name that Node honours. It joins the spellings the guard reads: one regex alternative in CAP-103's own `heavy-files(-qe).test.ts`.
- (c) A `test/fixtures/**/*.test.ts` file joins the files the helper line reads. vitest does not run it, so it can act only as a helper. Same line.
- Both are CAP-103's own files, not merged lines. They go in the dev round under A, or in P4c under B.
- (b) A flag name split across a concatenation is an evasion shape. It is accepted at LOW with a review grep on every new spawn site: `git grep -nE "max[-_]?(old[-_]?space|heap)|space_size|heap_size|resourceLimits" -- test/`. It gets no ticket.

## 8. The stale "owner sign-off pending" text
- Fix `src/core/model/yaml.ts:65`'s comment ("g (gf-arch73, owner sign-off pending)" → owner-approved 2026-11-30, note 510b0d69) in the dev round. It is comment only and within the rules. Under B, make the same fix as a one-line commit before the merge.
- Leave ec8124b's subject as it is. Rewording it rewrites a reviewed commit and voids the QE re-check's SHAs. Note 510b0d69 and the merge message record the approval.

## 9. NFR-15 drafts (the Orchestrator applies one; file now 8190 of 8192 bytes)
Both drafts replace the Known-gap span from "(gf-arch65) **Narrowed by CAP-094, not closed.**" up to, but not including, "(gf-arch57) K1 closes". Both also apply gf-arch73's instruments-bullet replacement: "...at most 6225883 bytes." becomes "...at most 6225883 bytes (5998681, 105240 entries, under P4b part g; gf-arch73)." Part g merges in either path. The replaced history goes to `memory-bank/plans/archive/nfr/NFR-15-history.md`. Measured whole-file sizes, with `<date>` unfilled (+4 bytes once filled): path A 7578 bytes, path B 7674 bytes.

**Path A:**
"(gf-arch75) **Closed by P4 and P4b (owner-approved <date>)** when CAP-103 merges parts a to h (ADR-0001 row "YAML parse work (P4)"). Every shape measured at the budget completes under 1536 MiB, at most 1513 MiB RSS: the CAP-094 and CAP-103 QE shapes (notes 633b2ee1, dbaecaa6, 16da8efd) and 542 block-nesting shapes from a grammar (gf-arch75). The worst block nests also complete under 1280 MiB, as `- [a]` does. Unmeasured shapes, Node 24.11 and macOS stay `UNKNOWN - verify` until the calibration test runs on the CI matrix. A shape found to abort later is a new class: it is rated under this MEDIUM acceptance and fixed in a follow-up ticket (ADR-0001 Consequences, gf-arch75). "

**Path B:**
"(gf-arch75) **Narrowed by CAP-094 and CAP-103, not closed.** CAP-103 merges parts a to g. Every shape measured at the budget completes, except block collections nested as the whole content of a block item, key or value (CAP-103 QE note 16da8efd: `? ` nests of 16, 64 or more levels abort; `- ` nests complete with less margin than `- [a]`). They are pre-existing on main, and no input of 1 MiB or less reaches them. The owner re-confirmed the MEDIUM acceptance for this class on <date> (C4). The bullet becomes "Closed by P4 and P4b" when part h (ADR-0001 P4 row, ticket P4c) merges, before the first ticket that runs a book-reading command unattended is pulled. Unmeasured shapes, Node 24.11 and macOS stay `UNKNOWN - verify` until the calibration test runs on the CI matrix. "

The 1513 MiB is QE's figure for `- &a [`×32 (note 16da8efd).

## 10. For the dev round (path A; the Tech Lead plans it)
- **Red first:** a unit table in `parse-work-p4b.test.ts` (CAP-103's own file) covering:
  - cases (1) to (3), each with nest 30 and with 50 under `?`;
  - the no-charge cases: siblings, `- k: v`, `k: [a]`, `[a]: b`, `k:\nj: v`;
  - a `-` at its key's column under `:`;
  - anchors, tags and comments between levels;
  - columns after CRLF, a BOM, a tab, a multi-line plain or quoted scalar, a block scalar body, and a flow collection closed at depth 0;
  - the flow-error-end token;
  - a document marker clearing the pending indicator.
- **Constants** go in `PARSE_WEIGHTS`, as `nest: [30, 50]` or two named fields; the shape is the Tech Lead's call. No environment variable.
- **Calibration additions**, solved at test time, each with its result pinned:
  - `? `×2, ×16, ×64;
  - `- `×8, ×64, ×256;
  - `k:` then `?` alternation; `? k:` alternation;
  - `- k:` staircase of 16; `-\n  -` staircase of 8; `k:` staircase of 8;
  - `? [a]`.
- **Optional, recorded only:** the 542-shape sweep (`arch75-screen2.mjs`) at 1/4 scale under 320 MiB, and the 1280 runs.
- **B5:** re-measure the canonical block master count.

## ADR places changed
- ADR-0001:
  - a new amendment paragraph after the gf-arch73 one;
  - the P4 row: part g marked owner-approved, and part h appended;
  - the "Heavy-child test harness" row: the G3 residual ruling;
  - Alternatives: 5 entries;
  - Consequences: delivery A, the stopping rule, fallback B, test lines, CPU;
  - Rollback: the part h paragraph.
- ADR-0006:
  - a new amendment paragraph;
  - the "Effect" line (count 144179021 under h);
  - the gf-arch50 "Closed by P4" line ("Not closed by parts a to g alone");
  - "Effective limits": a new sub-bullet.

## Evidence (scratchpad, not committed)
- Scripts: `arch75-shapes.mjs` (the grammar), `arch75-screen2.mjs` (the sweep), `arch75-mincap.mjs`, `arch75-book.mjs` and `arch75-bookchild.mjs`, `arch75-h-prototype.diff`, `arch75-nfr15-A.md` and `arch75-nfr15-B.md`.
- Logs:
  - `arch75-mc1.log` to `arch75-mc9-n20.log`;
  - `arch75-v2-1.log` to `-5.log` (the sweep);
  - `arch75-full-a.log` to `-d.log` (1536);
  - `arch75-m1280-a.log` to `-d.log`.
