---
id: 20261216T232430Z-security-nfr-observation-29656753
kind: observation
by: security-nfr
at: 2026-12-16T23:24:30.177Z
verified_by: 
confidence: high
refs:
  - CAP-165
  - OQ-165-1
  - ADR-0002
  - ADR-0012
  - CAP-026
  - CAP-043
  - NFR-01
  - NFR-14
  - NFR-15
  - 20261216T231857Z-architect-design-decision-416737f8
  - 20261128T221523Z-security-nfr-decision-d9a5fd7f
  - 20261216T172822Z-security-nfr-decision-386fd2cb
supersedes: 
seal: sha256:b5425eff1102066e81533df4a4dcd3047fb78cf491bcacf6fb67510b2cadf548
---

# CAP-165 Security/NFR comments on the options in note 416737f8

**Comments only. The owner decides OQ-165-1.** No ADR, ticket, board row or code was changed. Security/NFR would choose **option 3**, with the corrections below.

How checked: probes on Node 26.14.0 with a scratch build of `src/` at bcc5cd0f, one build per option with only `ESCAPE_SET` changed, synthetic books, and the Unicode data files for 13.0, 15.1, 16.0, 17.0 and 18.0. No vitest was run. Characters are written as U+XXXX.

## Result per option

| Option | Remaining risk | Comment |
|---|---|---|
| 1. Keep 195 | LOW now. Rate again, probably MEDIUM, when agents start from packs (CAP-026) | Not recommended. Exposure is wider than 386fd2cb R2 says (see "Severity") |
| 2. Ticket's table, 467 | LOW | Not recommended. Same cost as option 3, and the same trick works with the reserved characters: a 42-byte message in U+E0200 and up came out raw |
| 3. All default-ignorable and U+2800, 4213 | LOW, the smallest | **Recommended.** It leaves a weaker route through spaces, which the note does not state |
| 4. Option 3 without U+FE0E and U+FE0F, 4211 | LOW, same kind as option 1 | Not recommended. The 42-byte message came out raw as 336 characters of the two, with zero width and at any place in a name |

## Character lists: correct and stable
- The counts 195, 467, 4213 and 4211 are right. Option 2 is a subset of option 3. Option 2 misses 3746 default-ignorable characters, as the note says.
- Option 3 holds every default-ignorable character of all five Unicode versions read. The property has the same 4174 members in 15.1, 16.0, 17.0 and 18.0 (13.0 lacked one, U+180F). So the list is also complete for 18.0, which is newer than the note's check.
- The three installed Node versions (26.12.1, 26.13.0, 26.14.0) all carry Unicode 17.0. The code uses fixed ranges, so its bytes do not follow Node's tables.
- In options 2, 3 and 4 every member parses back exactly from JSON and YAML, and none comes out raw in JSON, YAML, `mdInline` or `mdFence`.
- No tracked file under `src`, `test`, `docs`, `kit` or `examples` holds an added character raw (552 files). This confirms the note.

## What every option misses
1. **Spaces can carry hidden text.** The note lists them only as a look-alike problem that "leaves a visible gap". At the end of a value there is no visible gap. The same 42-byte message came out raw under option 3 as 336 trailing U+0020 and U+00A0, and as 112 trailing U+2000 to U+2007. This is weaker than options 1, 2 and 4: it works only at the end of a value or as a wide gap, not between letters. Rated LOW.
   - Escaping the rare spaces (U+1680, U+2000 to U+200A, U+205F) would not close it, because U+0020 with U+00A0 is enough. Escaping U+00A0 would harm honest broker text. So I agree that spaces stay raw, but the owner should accept this by name.
2. **Characters that may draw nothing but are not default ignorable:** U+1D159, U+13441, U+13442 and U+16FE4. How fonts draw them, and private-use and unassigned characters: UNKNOWN - verify. LOW.
3. **Files already stored keep raw characters.** Not only `imports/`: YAML written under today's set stays raw until it is next written. This does not matter if the change lands before the first real book.

## Severity
- **Option 1 at LOW is fair today.** The core computes the figures, writes to the policy, master and positions need the owner's approval, and whether a model acts on such text is UNKNOWN - verify.
- **But the exposure is wider than 386fd2cb R2 says.** That note says the text comes from owner-approved files. A refused `positions import --dry-run` prints cells of the broker file before any approval: a hidden message in the `symbol` cell came out raw 3 times, in text and in `--json`. Under option 3 it came out 0 times.
- **Trigger to rate again:** CAP-026 packs, which are the input an agent starts from. If the owner picks option 1 or 4, the acceptance should name this trigger.
- **The two characters option 4 leaves out:** the same rating as option 1. They carry one bit per character instead of eight, which makes the message longer and still invisible.

## Ledger and other stored data
**The note's main claim is right.** A book was written with today's set and an approval holding U+2714 U+FE0F:
- Options 2 and 3: `doctor` gives `CHAIN_BROKEN` at that line and writes are refused. Reads still work: `compute` exits 0 with the warning `OUT_OF_BAND_PENDING`.
- Option 4: no fault.
- The reverse fails too. A ledger written under option 3 is `CHAIN_BROKEN` for today's build. So a rollback, or a second machine with an older capdesk, is also affected.
- In the probe ledger only the approval text held non-ASCII characters. Fields that CAP-025 may add: UNKNOWN - verify.

**Other stored files and hashes** (book with the added characters in names, plain approval):
- No stored file becomes invalid: `doctor` is clean under every option. Policy and position ids are hashes of the stored bytes and stay valid.
- `policy set` with the same file no longer answers `NO_CHANGE` under options 2 and 3. It stores a second version and a new ledger entry. `instruments set` with the same entry rewrites the master (options 2, 3 and 4) and reports no change in its lists. Both are confusing, not harmful.
- `instruments=` changes. **`prices=` cannot change:** every field in it is limited to ASCII by its schema.
- `unknowns=` did not change. The entries capdesk writes today are ASCII, so it can change only for a hand-made entry.

**"Migration" needs care.** Rewriting the old line is not a real way out. Its hash changes, so every later line changes, and the check against git HEAD (rule f in `chain.ts`) then refuses the file. A later change should instead let the check accept the old form for old lines. That is possible, but it makes the integrity check more complex and needs its own ADR.

**Deadline: "before the first real book" is right.** The exact trigger is the first approval with an affected character in a book that is kept, and no one will notice that moment. I would also land it before the CAP-043 acceptance run, so that M0 is accepted on the final set.

## Harm to honest text
- No value is changed or lost. Plain Korean, Chinese and Japanese text is untouched. Emoji with U+FE0F, Japanese glyph selectors, Braille and Mongolian text show visible codes. This is a readability cost, not a security risk.
- **One effect the note omits:** in text mode a printed command shows the code, not the character. The `map:` line for a symbol with U+FE0F prints `\u{fe0f}`, so a copied command names a different symbol. `--json` is exact. `--map` is not built yet (`FLAG_UNKNOWN`), and U+200D already has this effect today. LOW. The ticket that builds `--map` should make a wrong symbol fail, not match something else.
- Memory and the note's timings were not repeated. My own timings were too noisy to use, because the core was shared.

## Corrections to note 416737f8
1. "Still misleading" under option 3, and "Spaces": add that trailing spaces can carry hidden text. Option 4 is still worse, but option 3 does not close the route completely.
2. Remove `prices=` from the refs that change. For `unknowns=`, say only hand-made entries.
3. Option 2 breaks the ledger on U+FE0F exactly as option 3 does. The note shows the probe only for options 3 and 4.
4. "Needs a ledger migration": say that old lines cannot be rewritten, and that older capdesk builds refuse a newer ledger.
5. Draft ADR text: add the spaces route to the accepted effects.

## Found on the way, outside CAP-165
An approval made only of invisible characters counts as an approval. `--approval` with only U+FE0F, U+3164, U+200B or U+00A0 was accepted by `policy set` (exit 0). ADR-0012 fixes a short list of blank characters on purpose. No option here changes this. LOW; BA/PM may want a ticket.

## Suggested acceptance text for option 3
"The owner accepts by name, rated LOW: spaces at the end of a value can still carry hidden text, as can plain-language instructions and look-alike letters. Escape codes will show in some emoji, Japanese, Braille and Mongolian text."
