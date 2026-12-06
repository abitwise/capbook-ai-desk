---
id: 20261201T094340Z-architect-design-decision-b983e99a
kind: decision
by: architect-design
at: 2026-12-01T09:43:40.006Z
verified_by: 
confidence: high
refs:
  - CAP-103
  - NFR-15
  - ADR-0001
  - ADR-0004
  - CAP-115
  - CAP-116
supersedes: 
seal: sha256:1596ca72c2164f12506492c6a2f87cbfdc0e91dc3f1b6ccd8fe4a57cbeed1705
---

Architect/Design gf-arch80. Part A rules the CAP-103 QE re-check 3 gaps G7 to G10 (context `cap-103`, note 20261201T092948Z-qe-e2e-decision-699c03b3) under the gf-arch75 stopping rule. Part B makes two wording corrections in ADR-0004: CAP-115 Security/NFR S2 (note 731261a1) and CAP-116 Tech Lead TL-1 (note 981f0441). Every ADR line I changed is marked "(gf-arch80)". I edited no ticket, board, NFR file or code.

## Verdict
- Nothing blocks CAP-103. No shape aborts under 1536 MiB, so the blocking branch of the stopping rule did not fire. QE's tests (14e80a6, already on the CAP-103 branch) are the calibration addition, and no further dev round is needed.
- There is no owner approval item. The owner should be told three things: the NFR-15 figures correction (G9), the reduced 1280 MiB margin (G8), and the comment-line follow-up (G10).

## Evidence I produced (gf-arch80)
- I built a scratch dist of CAP-103 14e80a6 (`git archive` into scratchpad `arch80-build`, the main checkout's node_modules, yaml 2.9.1, Node 26.12.1). Its src equals 5b671b9.
- I ran QE's own scripts (`qe103r3-run.mjs` and `-child.mjs`) with the same n. Each was a full `parseBook` in a child, one at a time, with a 120 s SIGKILL, and each batch ran under timeout 300.
- Two G8 shapes that QE ran only at 1536 and 1280 (log `arch80-mincap.log`):
  - `- `×64 with comment lines (G6-d-64~cmtline, n 20401): ok at 1472 (1514 RSS), at 1408 (1515) and at 1344 (1448).
  - The `- [a]:` staircase of 8 (FB-dk-8, n 47583): K1 at line 1 at 1472 (1420 RSS), at 1408 (1433) and at 1344 (1399).
  - So both complete under 1344 MiB.
- 24 QE shapes that reached 1400 MiB RSS or more under 1536 and had no lower-cap run (logs `arch80-1408-a/b/c.log`):
  - The shapes: G6c-d-16/32/128/256, G6c2-d-64, FBdk-2/4/16/32, FBdk-s3-8, FBdk-c2-8, FBdk-c-4, FBdk-ab-8, FBdk-anc-8, FBdk-c-8-b, FBdk-colon0-8, FBdk-colon-4, FBdk-colon-2, FBdk-colon-crlf-8, FBdk-colon-c2-8, FBdk-colon-ind-8, C-flowcolon, C-d8-long and G6-d-64~anchor.
  - Every one completes, or is refused by K1 with its reason, under 1408 MiB (1385 to 1513 RSS).
  - QE's sweep had already put its five worst between 1344 (abort) and 1408 (ok).
  - Every other QE shape completed under a 1280 cap, or peaked below 1400 RSS under 1536.
  - **So every shape measured at the budget completes under 1408 MiB, which leaves 128 MiB to spare under 1536.**
- Peak maxRSS: 1575 MiB under the 1536 MiB heap cap (FBdk-colon-8, QE). RSS also counts memory outside the V8 heap, which NFR-15 "Not in the target" excludes.
- Errno names: `util.getSystemErrorName` on Node 26.12.1, Linux. 116, 122, 123, 124, 126, 128 and 129 have no name; 95 (ENOTSUP), 6 (ENXIO) and 121 (EREMOTEIO) are named. This confirms S2.
- `stringifyBook` (`src/core/model/yaml.ts` at 14e80a6) stringifies plain values, which carry no comments. So no file the core writes holds a comment line. It was not run on a full book; the follow-up's writer pins verify it.

## A. Rulings

### G7 (U1 `?\n- a`; U2 `? a\n :\n ? b`): no wording change, no P4c, no owner item
- Both forms are in h's class (a block collection that is the whole content of an indicator), and h leaves them uncharged. Both are measured inside the calibration:
  - U1 is refused by K1 at 1371 to 1385 RSS under 1536, and also under 1280.
  - U2 completes at 1061 to 1273 RSS.
- Under the stopping rule they are neither a defect (no abort under 1536) nor a calibration addition (they complete under 1280).
- Extending h is not chosen (ADR-0001 Alternatives, gf-arch80):
  - U1 would be one clause, but every U1 file holds a list as an explicit key, which K1 refuses. Charging it changes only the reason of a file near the budget.
  - U2 needs the column of the map that owns the pending `:`. That is a second column, the start of the indent stack gf-arch75 rejected.
  - Charging U2 would refuse accepted hand-placed files, so it would be an owner item, and there is no measured gain.
- h stays a heap bound, not an exact model of yaml's nesting. QE's fuzz shows over-charges (1.6%, the safe direction) and under-charges (0.2%, all U2).
- Guard: QE's at-budget children in 14e80a6 pin that U1 and U2 complete. If a U1 or U2 shape ever aborts under 1536, it is a shape h should bound, and the stopping rule's blocking branch applies to it.
- Part h's text in the P4 row now records both forms.

### G8: QE's pinned tests are enough; nothing needs adding before merge
- These are calibration additions under the stopping rule:
  - the `- [a]:` staircase of 8;
  - `- `×64 with comment lines;
  - the `- [:]:` and `- [a]:` staircases of 8 and 16 with comment lines.
- "The calibration file" in the rule includes `test/core/model/parse-work-p4b-qe.test.ts` (14e80a6, on the CAP-103 branch).
  - It is in `HEAVY_TEST_FILES`. It runs three of these shapes as at-budget children at 1536 MiB, with the 120 s kill, the exact boundary (n + 1 over) and literal results, on every CI leg.
  - Copying them into `parse-work-calibration-p4b.test.ts` would add three duplicate heavy children (6 to 22 s each) and no guard. It is not required, and it is optional for the dev.
- "The calibration test" that a yaml or Node upgrade re-runs means every at-budget child in `HEAVY_TEST_FILES`. The full suite runs them all.
- The stopping rule also requires "the note": QE note 699c03b3 and this note record the shapes.

### G9: NFR-15 figures. The Orchestrator places the correction and tells the owner; it is not an owner approval item
Why it is not an owner approval item:
- The target (1536 MiB) is unchanged.
- The status ("Closed by P4 and P4b") is unchanged.
- The claim that every measured shape completes under 1536 MiB is unchanged, and "a shape found to abort later" does not trigger.
- Only the evidence figures change.
- The owner approved path A together with the stopping rule (note d281df06), and that rule already says what a shape that completes under 1536 but not under 1280 is.
- There is a precedent: gf-arch65 corrected 258846 to 258835 inside owner-approved NFR-15 text without a new approval.

The owner must be told that the 1280 MiB margin no longer holds for every shape: the worst need up to 1408 MiB, which still leaves 128 MiB under the limit.

Exact edits to `memory-bank/plans/nfr/NFR-15.md`. Each `old` string occurs exactly once (checked):
1. Source line:
   - old: `(owner-approved 2026-11-29); the title was "at the book read bounds". Amended`
   - new: `(owner-approved 2026-11-29). Amended`
2. Source line:
   - old: `Amended 2026-12-01 (gf-arch75 path A; gf-arch76 U1)._`
   - new: `Amended 2026-12-01 (gf-arch75 path A; gf-arch76 U1; gf-arch80)._`
3. Target, first sub-bullet:
   - old: `(~~258846~~ (gf-arch65) 258835 rows`
   - new: `(258835 rows`
4. Known gap:
   - old: `at most 1513 MiB RSS: the CAP-094 and CAP-103 QE shapes (notes 633b2ee1, dbaecaa6, 16da8efd) and 542 block-nesting shapes from a grammar (gf-arch75). The worst block nests also complete under 1280 MiB, as `- [a]` does.`
   - new: `at most 1575 MiB RSS: the CAP-094 and CAP-103 QE shapes (notes 633b2ee1, dbaecaa6, 16da8efd, 699c03b3) and 542 block-nesting shapes from a grammar (gf-arch75). (gf-arch80) Each also completes under 1408 MiB, and block nests without flow keys or comment lines under 1280 MiB, as `- [a]` does.`

So the corrected sentences read: "Every shape measured at the budget completes under 1536 MiB, at most 1575 MiB RSS: the CAP-094 and CAP-103 QE shapes (notes 633b2ee1, dbaecaa6, 16da8efd, 699c03b3) and 542 block-nesting shapes from a grammar (gf-arch75). (gf-arch80) Each also completes under 1408 MiB, and block nests without flow keys or comment lines under 1280 MiB, as `- [a]` does."

Size:
- Edit 4 alone gives 8241 bytes, over the 8192 budget.
- With all four edits the file is 8188 bytes, within the budget. Edits 1 and 3 are the archive moves.
- Scratch copy with all four edits: `arch80-NFR-15.proposed.md`. Script: `arch80-nfr.mjs`.

Append to `memory-bank/plans/archive/nfr/NFR-15-history.md` (verbatim):

```
## Replaced 2026-12-01 (gf-arch80 figures, CAP-103 QE note 699c03b3; applied by the Orchestrator)

Known-gap sentences replaced:

> Every shape measured at the budget completes under 1536 MiB, at most 1513 MiB RSS: the CAP-094 and CAP-103 QE shapes (notes 633b2ee1, dbaecaa6, 16da8efd) and 542 block-nesting shapes from a grammar (gf-arch75). The worst block nests also complete under 1280 MiB, as `- [a]` does.

Moved for the byte budget. Source line, removed phrase: "; the title was "at the book read bounds"". Target bullet, struck figure removed before "258835 rows": "~~258846~~ (gf-arch65)".
```

### G10: comment lines, a class outside a to h. It goes to a follow-up with no deadline; there is no C4 re-confirmation, and the owner is told
- The stopping rule's third sentence is read as ADR-0001 now records:
  - C4 (CAP-094 Security note 4948babd) is the owner's acceptance of a heap-abort risk. So the C4 re-confirmation by name and the C3 deadline apply to a class with a shape that aborts under 1536 MiB.
  - Every comment shape measured completes under 1536. G10 lowers the margin only, so it is LOW under the NFR-15 MEDIUM acceptance.
  - If a comment shape aborts under 1536 on any leg (including Node 24.11 or macOS), C4 by name and C3 apply to it.

Follow-up scope for BA/PM. It comes in two steps, the way gf-arch75 handled h.

**(1) Architect design subtask** "P4c comment-line weight":
- **Problem.** A comment line pays ws 15 for the comment token and 15 for its line end, plus 15 for an indent run. yaml keeps each comment as a CST token and as `commentBefore` or `comment` text on the next node. Measured at the budget under 1536:
  - `- `×8 rises from 1343-1359 to 1372-1534 RSS with a comment line after each item;
  - a flat `k: a\n# c` map: 1508;
  - comments on the same line as the item add nothing (`a # c`: 1371).
  - With comment lines, `- `×64 needs a cap between 1280 and 1344, and the flow-key staircases between 1344 and 1408.
- **Weight candidates.** Measure each and pick the smallest that meets the bar:
  - W1: a comment token in block mode that is the first non-space token of its line adds a comment-line weight instead of ws. Try 30, 45, 60 and 90.
  - W2: every comment token adds that weight. This needs less state, but it charges same-line comments, which measured no excess.
  - W3: a length term, as in part d, only if the excess grows with the comment length. Test lengths 1, 8 and 80.
  - W4: comments inside multi-line flow collections. Measure them; ws is 20 in flow mode.
- **Measurement.**
  - Use the gf-arch75 instrument: the smallest cap, in 8 MiB steps, at a quarter of the at-budget n, times 4. Add at-budget runs at 1536 and 1280.
  - Run in a child, one at a time, with a 120 s kill, and never call `Node.toString()`.
  - Families:
    - G6 `- `×d (d = 4 to 512);
    - the `-\n  -`, `k:` and `- k:` staircases;
    - `k:` then `?`, and `? k:`;
    - `- [a]` and `- [:]`;
    - the `- [a]:` and `- [:]:` staircases (d = 2 to 16);
    - flat maps;
    - cash rows.
  - Comment placements:
    - one comment line after each item;
    - between levels;
    - 1 to 4 comment lines per item;
    - at indent 0 and at the item's indent;
    - CRLF;
    - blank lines between;
    - 80-character comments;
    - in a multi-line flow collection;
    - same-line comments as the control.
- **Bar.**
  - With the weight, every shape completes, or is refused with its reason, under a 1280 MiB cap at the budget. That is h's bar: `- [a]` completes under 1280, and the quarter-n instrument gives 1248 or less.
  - The G8 shapes then complete under 1280, so the NFR-15 sentence can drop "or comment lines".
- **Invariants.**
  - The largest weight per byte stays 110. A comment line needs at least `#` and a line end, so the weight plus 15 must be at most 220.
  - B2, B-3, criterion 5 and the 8420-text per-byte property hold unedited.
  - The five writer pins and the B5 counts do not move, because the core writes no comment line (to verify).
- **Output.** A P4 row part i, with a list of the hand-placed files it refuses that parse today.

**(2) Owner ruling, then the BA/PM ticket "P4c"** on `src/core/model/yaml.ts` `parseWork`:
- Red first, with a unit table for each comment placement.
- Add calibration children for the comment families.
- Size S, P3, depends on CAP-103 merged.
- No deadline unless a comment shape aborts under 1536. In that case: C3, and the owner re-confirms C4 by name.
- The weight is an owner item when it is built, because it refuses hand-placed commented files near the budget that parse today (as b to e, g and h did).

## B. ADR-0004 wording corrections (no rule change)
- **S2.** The gf-arch78 header bullet's "No Linux result changes." and its Consequences "Owner" line ("Linux names every open errno these readers meet") are struck out and corrected:
  - Node cannot name ESTALE, EDQUOT, ENOMEDIUM, EMEDIUMTYPE, ENOKEY, EKEYREVOKED or EKEYREJECTED, so the branch is reachable on Linux.
  - The result moves only if a swap puts a non-regular entry in place before the second `lstat`. Only the message moves, from "cannot be read (UNKNOWN)" to "is not a regular file". The code, the blocking and the refusal stay.
  - So the change is message-only and race-only. Outside a race, no Linux result changes.
  - AR2 (Security/NFR) is answered.
- **TL-1.** The appended entry comes after the repository, global and system config, every include, `GIT_CONFIG_COUNT` and every inherited entry. `commitBook`'s fallback identity pairs (`-c user.name`, `-c user.email`) come after it in the commit and its hooks. They set only `user.*`, so the rule holds as written. I corrected:
  - the gf-arch79 header "Ruling" ("git reads that entry last of all config", struck out);
  - the "Old git" rule's hook sentence (one sentence added);
  - the CAP-061 bullet ("as the last one in `GIT_CONFIG_PARAMETERS`", struck out). It now reads: after every inherited entry; only argv `-c` pairs that capdesk passes itself may follow, and none may set `core.useReplaceRefs`.
  - the docs line for sentence W: W stays verbatim, because "added last" names capdesk's own append;
  - the new-test line: the hook clause holds with a configured identity, as TL-1 sets it.
- CAP-116 is not affected: its text W, its criteria and its tests stay.

## ADR places changed
- `memory-bank/50-decisions/ADR-0001-toolchain.md`:
  - the gf-arch80 amendment paragraph after the gf-arch78 one;
  - P4 row part h: a sentence after "Nothing else adds nest." (U1, U2);
  - Alternatives: two entries after gf-arch75's "One nest weight of 50";
  - Consequences: six sub-bullets under the gf-arch75 "Stopping rule".
- `memory-bank/50-decisions/ADR-0004-ledger-and-guarded-writer.md`:
  - the gf-arch78 header's last bullet;
  - the gf-arch79 header's "Ruling" bullet;
  - a new gf-arch80 amendment paragraph before "## Context";
  - "Old git", the hook sentence in "The rule";
  - "Old git", the CAP-061 bullet;
  - Consequences, the gf-arch78 "Owner" line;
  - Consequences, gf-arch79 Docs sentence W;
  - Consequences, gf-arch79 New tests, the first item.

## Open
- `UNKNOWN - verify`: margins on Node 24.11 and macOS. The calibration children on the CI matrix answer this.
- `UNKNOWN - verify`: that no core writer emits a comment. The P4c writer pins answer this.
