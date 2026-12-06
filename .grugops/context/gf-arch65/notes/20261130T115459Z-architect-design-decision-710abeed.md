---
id: 20261130T115459Z-architect-design-decision-710abeed
kind: decision
by: architect-design
at: 2026-11-30T11:54:59.612Z
verified_by: 
confidence: high
refs:
  - ADR-0001
  - ADR-0006
  - NFR-15
  - CAP-094
supersedes: 
seal: sha256:1ebb3eb15b62cd3ac1a0c99951bddf927fd01ae3dfea762178b70c799fa9884b
---

Architect/Design gf-arch65: answers CAP-094 QE gaps G1 (HIGH) and G3 (context `cap-094`, note 20261130T112544Z-qe-e2e-decision-633b2ee1). ADR-0001 and ADR-0006 are amended, with lines marked "(gf-arch65)". The rule text that a ticket needs is in ADR-0001 row "YAML parse work (P4)", parts a to f.

## Ruling
Amend P4 ("P4b"), and add one structural change. The weights alone cannot bound the error shapes. yaml builds one error object, of about 1.7 KB, for each bad token or bad line. Most of those errors are invisible to the lexer: an under-indented line or an implicit key with no value looks like ordinary tokens. Charging every token that could raise an error would cut the writer's cash limit far below 258835 rows. The amendment has two halves.
- **f. The first-error parse (within the rules).** `parseBook` drives yaml's `Parser` and `Composer` itself, with the same fixed options. It keeps only the first error and the first warning, as a code and an offset, and stops at the first error. It drops top-level `error` tokens without passing them to the composer. A second `document` token is `MULTIPLE_DOCS` at its offset. Errors raised after the first document while a directive is pending are held, as yaml holds them. The line comes from `LineCounter.linePos`. `prettyErrors` is not used. Measured: 0 differences in code and line from `parseDocument`'s `errors[0] ?? warnings[0]` over 110000 random texts, and identical `toJS` and range for the 7307 accepted line-alphabet texts.
- **Weights.** All other weights stay as at 8333e22.
  - a. An alias token (`*`) weighs 40 in block mode and 110 in flow mode, not ws. This is within the rules: aliases are always refused.
  - b. A block-mode `[` or `{` weighs 55 (was 30). Owner decision pending.
  - c. line, 22: each `\n` inside a SCALAR-marker body or a quoted token. Owner decision pending.
  - d. A double-quoted token longer than 128 (JS length, quotes included) adds 4 × (length − 128). Owner decision pending.
  - e. bare, 65: for each node token at depth 0 on a line that has no `-`, `?` or `:` at depth 0. Node tokens are a SCALAR marker other than a block-scalar body, a quoted token, an alias, a `|`/`>` header, and `[`/`{` opened at depth 0. The line ends at a `\n` or `\r\n` token at depth 0, or at the end of the text. Owner decision pending.
  - The largest weight per byte stays 110. So 64 KiB files stay at 70.4 units or less, and 1 MiB inputs at 1126.4 units or less.

## Within the owner's P4 approval?
- **a and f: yes.** No file that `parseBook` accepts changes outcome, and no reason or line changes.
- **b to e: no. This is an owner decision.** They refuse some hand-placed files that parse today and are not on option A's list:
  - (b) `- [a]` lists of about 586094 to 652394 items;
  - (c) a block or plain scalar with more than about 6.5M line breaks, for example a blank-line block scalar from 6553600 bytes up to where it now aborts (it completes at 12 MiB);
  - (d) a file near the budget with double-quoted values longer than 128 characters;
  - (e) a file near the budget in `key:` / `  value` style, or with `[]` on its own lines.
- **Core-written files: none affected.** No file the core writes moves.
- **Recommendation:** approve b to e. If the owner declines, a and f ship alone, and the Known gap stays open for blank-line block scalars and for lines of nodes with no indicator.

## New calibration figures
- **Largest canonical cash-only version: unchanged at 258835 rows**, 15272191 bytes. It counts 144178931 under P4b (was 144178841, +25 b and +65 e for `"positions":\n  []`). 258836 rows count 144179488. Checked with the real `serializeVersion` (8333e22 dist) and with src `parseWork` (old count 144178841, equal).
- **Pins that change:**
  - `[` × 1310719 = 144179115, accepted; × 1310720 = 144179225, refused (was 144179135, accepted).
  - `- [a\n- b\n` = 382 (was 357).
- **Master figures:** the master (205676 entries) and the CAP-010 JSON-flow figure (109226 entries) are `UNKNOWN - verify` under P4b.
- **At the budget, through the prototype** (child at 1536 MiB, 10 s kill timer; accepted shapes also ran visit passes and `toJS`): every shape completed. The maximum was 1400 MiB RSS, for `- [a]`. The figures for each shape are in the ADR-0001 P4 row.
- **The current path at 1 MiB:** a 1048560-byte input of 80-column `]` lines aborts on heap through `parseDocument`, so through `parseBook` at 8333e22. Through f it completes at 54 MiB RSS in 1 ms. At 64 KiB the worst error shape reaches 229 MiB without f and 53 MiB with it.
- **f alone is not enough:** under P4b weights without f, `k: "` + `x\n` × 1567163 aborts (SIGABRT), and `]\n` × 6865675 aborts on heap.

## Calibration shapes to add (n solved to the budget or the 16 MiB bound; run through `parseBook`)
QE's shapes:
- `"k: |\n" + "\n".repeat(n) + "  x\n"`
- `"[" + "*a,".repeat(n) + "]\n"`
- `'k: "' + "x\n".repeat(n) + '"\n'`
- `("]".repeat(79) + "\n").repeat(n)`
- `"]".repeat(n) + "\n"`
- `"[" + "!a a,".repeat(n) + "]\n"`
- `"- !a a\n".repeat(n)`
- `"- [a]\n".repeat(n)`
- `"- [a\n".repeat(n)`

Added:
- `"k: v\n" + "x\n".repeat(n)`
- `"k: v\n" + '"x"\n'.repeat(n)`
- `"k: v\n" + "[]\n".repeat(n)`
- `"- *a\n".repeat(n)`
- `"k: v\n" + "*a\n".repeat(n)`
- `"[" + "&a a,".repeat(n) + "]\n"`
- `"- &a a\n".repeat(n)`
- `"&a ".repeat(n) + "x\n"`
- `"k: |\n" + "  \n".repeat(n) + "  x\n"`
- `"k: |\n" + "  x\n".repeat(n)` and the same with `>`
- `"k: a\n" + "\n".repeat(n) + "  a\n"`
- `"[".repeat(n) + "]".repeat(n) + "\n"`
- `"[" + "[],".repeat(n) + "]\n"`
- `"-\n".repeat(n)`
- `"?\n".repeat(n)`
- `"a: b: c\n".repeat(n)`
- `"a:\n" + "  b: 1\n c: 2\n".repeat(n)`
- `"---\n".repeat(n)`
- `'k: "' + "x".repeat(n) + '"\n'`
- `'k: "' + "\\n".repeat(n) + '"\n'`
- `'a: "' + "x".repeat(8e6) + '"\nb: [' + "*a,".repeat(n) + "]\n"`
- `"a: |\n" + "\n".repeat(3e6) + "  x\nb:\n" + "- [a]\n".repeat(n)`
- `"- |\n x\n".repeat(n)`
- `"- x\n".repeat(n)`
- `"x:\n".repeat(n)`
- block cash-like rows
- the writer's cash builder

## Tickets (BA/PM words them; no ticket edited here)
- **CAP-094** merges as built: its code matches the gf-arch50 rule.
- **BA/PM fixes CAP-094's text (G3):** criterion 4 ("gf-arch57: 258846 rows, 15272147 bytes" becomes 258835 rows, 15272191 bytes) and criterion 6 ("about 258846 rows" becomes 258835). Its "NFRs touched" line should read: NFR-15 narrowed, not closed (gf-arch65).
- **New P4b ticket** on `src/core/model/yaml.ts`, after CAP-094:
  - Scope: a and f now, b to e after the owner rules.
  - Merges before CAP-010, CAP-011 and CAP-020 read 1 MiB inputs, and before the P3 deadline.
  - Tests: the calibration shapes above; a differential property test of f against `parseDocument` (code and line; `toJS` and range for accepted texts); and the re-based CAP-094 pins, each a declared assertion change.
- **Risk:** f uses yaml's `Composer.onError`, which yaml's types mark private. The fallback is a worker thread with `resourceLimits`.

## NFR-15 text for the Orchestrator (NFR-15.md is not edited by this subtask)
- **Target line, positions bullet:** "For cash rows only, that is about 14.56 MiB (258846 rows);" becomes "For cash rows only, that is about 14.56 MiB (~~258846~~ (gf-arch65) 258835 rows, 15272191 bytes; unchanged under P4b);"
- **Known gap bullet, append:** "(gf-arch65) **Narrowed by CAP-094, not closed.** At CAP-094's merge this bullet does not become "Closed by P4". CAP-094 refuses files over the budget, including the three files named above. Hand-placed shapes under the budget still abort on heap (CAP-094 QE note 633b2ee1; gf-arch65): a block scalar of blank lines (16 MiB, 174 points), a flow list of aliases (4.3 MB), a double-quoted scalar with under-indented lines (2.67 MB), and 80-column lines of `]` at 1048560 bytes, which is a 1 MiB input. The bullet becomes "Closed by P4 and P4b (owner-approved <date>)" when the P4 amendment (ADR-0001 row "YAML parse work (P4)", parts a to f) merges with the owner's ruling on parts b to e. If the owner declines b to e, parts a and f still ship, and the bullet stays open for the shapes that b to e bound, rated as P3 rated them. Part f merges before the first command that reads a 1 MiB input file (CAP-010, CAP-011, CAP-020). Unmeasured shapes, Node 24.11 and macOS stay `UNKNOWN - verify` until the calibration test runs on the CI matrix."

## Evidence
- Probes, not committed: scratchpad `arch65/`.
  - `pw.mjs`: a copy of the 8333e22 count.
  - `pw2.mjs`: P4b.
  - `sink.mjs`: f.
  - `fuzz.mjs` and `fuzz2.mjs`: the differential runs.
  - `cal.mjs`, `child.mjs` and `shapes.mjs`: the budget runs.
  - `rows2.mjs`: the cash figure.
  - `maxb.mjs`: the per-byte maximum.
- Every heavy parse ran in a child at 1536 MiB with a 10 s SIGKILL, one at a time, under `timeout`. No `Node.toString()` was called.
