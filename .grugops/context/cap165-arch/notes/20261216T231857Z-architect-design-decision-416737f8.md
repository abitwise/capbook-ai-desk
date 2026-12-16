---
id: 20261216T231857Z-architect-design-decision-416737f8
kind: decision
by: architect-design
at: 2026-12-16T23:18:57.731Z
verified_by: 
confidence: high
refs:
  - CAP-165
  - OQ-165-1
  - ADR-0002
  - CAP-026
  - CAP-055
  - CAP-030
  - CAP-058
  - NFR-01
  - NFR-14
  - NFR-15
  - 20261128T221523Z-security-nfr-decision-d9a5fd7f
  - 20261216T172822Z-security-nfr-decision-386fd2cb
supersedes: 20261216T231846Z-architect-design-decision-2c50cb1d
seal: sha256:384bd07a7d394430a1a842e9288000612baf798047ca266707f52b97c7084e63
---

# CAP-165 options for OQ-165-1: which characters the output escape set covers

**Status: PROPOSED. Nothing here is decided.** The owner picks an option. No ADR, ticket, board row or code was changed. Security/NFR has not yet commented on these options (CAP-165 Scope).

Characters are written as U+XXXX. "Today" is main at a9436a11. Figures come from scratch probes on Node 26.14.0 (Unicode 17.0), Linux, on a copy of `src/` with only `ESCAPE_SET` changed. No vitest was run.

## Facts that hold for every option
- **One list drives everything.** `ESCAPE_SET` in `src/core/model/escape.ts` is used by `canonicalJson` (`--json`, ledger, hashed JSON), `stringifyBook` (every YAML file the core writes), the two text escapes, `mdInline` and `mdFence`. An option therefore changes all of these together.
- **Values never change, only how they are written.** JSON and YAML parse back to the same string.
- **Files stored as received keep their raw bytes in every option:** `imports/`, submitted artifacts under `reports/`, `strategy.md` (ADR-0002 rule 4). An agent that opens one directly, not through capdesk, still sees raw characters.
- **Some ordinary text is already escaped today.** The joiners U+200C and U+200D are in the set, so a Persian name with U+200C and a family emoji joined with U+200D already show `\u{200c}` and `\u{200d}`. No option changes that.
- **No option touches** plain Latin, accented, Chinese, Japanese or Korean text, an emoji without a selector, or a flag emoji.
- **Stability.** Each option is a fixed list of code points, never a Unicode property class, so the bytes do not depend on the Node or Unicode version (NFR-01).
- **No option stops** plain-language instructions in a name, look-alike letters, stacked combining marks, private-use characters, or web links.

## Are characters missing from the ticket's table? (criterion 2) Yes
Unicode marks some characters "default ignorable": software should show nothing for them. I compared that property with today's set, over all code points. 4017 are outside the set.
- The ticket's table holds 271 of them. Its 272nd character, U+2800 (blank Braille), is not default ignorable but looks blank.
- **3746 are in neither list:** U+180B to U+180D and U+180F (Mongolian selectors, 4); U+1BCA0 to U+1BCA3 (shorthand controls, 4); and 3738 reserved, unassigned ones: U+2065, U+FFF0 to U+FFF8, U+E0080 to U+E00FF, U+E01F0 to U+E0FFF.
- Not default ignorable, and left out of all options: 16 non-ASCII spaces (see "Spaces"); 29 format characters that Unicode does not class as ignorable (U+0600 to U+0605, U+06DD, U+070F, U+0890, U+0891, U+08E2, U+110BD, U+110CD, U+13430 to U+1343F). Single symbols with a blank glyph, such as U+1D159, may exist: UNKNOWN - verify.

## Option 1. Keep the 195
- **Adds:** nothing.
- **Still misleading:** everything in the ticket's table and the 3746 above. A name can carry a hidden message of any length to an agent, and two names can look the same. Whether a given model decodes such a message is UNKNOWN - verify.
- **Ordinary text changed:** none. **Outputs, files, tests:** none. **Cost:** none.
- **Needs:** the owner accepts the LOW risk by name (criterion 4).

## Option 2. Add the ticket's table: 272 characters, 467 in all
- **Adds:** U+034F, U+115F, U+1160, U+17B4, U+17B5, U+2800, U+3164, U+FE00 to U+FE0F, U+FFA0, U+1D173 to U+1D17A, U+E0100 to U+E01EF.
- **Still misleading:** the 3746 above. The same hidden-message trick works with the reserved characters wherever the display shows nothing for them.
- **Ordinary text changed:** as option 3, except Mongolian selectors and shorthand controls, which stay raw.
- **Outputs, files, tests, cost:** as option 3, with 467 code points.

## Option 3. Add every default-ignorable character, and U+2800: 4018 more, 4213 in all. RECOMMENDED
- **Full list, 19 ranges:** U+007F-009F, U+00AD, U+034F, U+061C, U+115F-1160, U+17B4-17B5, U+180B-180F, U+200B-200F, U+2028-202E, U+2060-206F, U+2800, U+3164, U+FE00-FE0F, U+FEFF, U+FFA0, U+FFF0-FFFB, U+1BCA0-1BCA3, U+1D173-1D17A, U+E0000-E0FFF.
- **Checked:** it holds every default-ignorable code point of Unicode 17.0. All 4213 members parse back exactly from JSON and YAML, and none comes out raw in JSON, YAML, `mdInline` or `mdFence`.
- **Still misleading:** only the general list under "No option stops", the non-ASCII spaces, and the 29 format characters.
- **Ordinary text changed** (text mode / JSON / YAML):

| Text | Today | Option 3 |
|---|---|---|
| Heart emoji, U+2764 U+FE0F | selector raw | heart, then `\u{fe0f}` / `\ufe0f` / `\ufe0f` |
| Keycap emoji, 1 U+FE0F U+20E3 | selector raw | `\u{fe0f}` inside it |
| Japanese name with a glyph selector, U+845B U+E0100 | selector raw | `\u{e0100}` / `\udb40\udd00` / `\U000e0100` after the letter |
| Modern Korean name | unchanged | unchanged |
| Korean filler U+3164, or old Korean with U+115F | raw, looks blank | `\u{3164}`, `\u{115f}` |
| Braille words separated by U+2800 | raw | `\u{2800}` between the words |
| Mongolian with U+180B | raw | `\u{180b}` |
| U+00A0 (non-breaking space), U+3000 | raw | unchanged |

- **What changes now:** `--json`, text, rendered blocks, packs, and newly written YAML and ledger lines, only where a value holds an added character. `instruments=`, `prices=` and `unknowns=` refs change in the same case, because they hash canonical JSON.
- **Code:** one list in `escape.ts` (11 ranges become 19) and one sentence in `docs/commands.md` ("195 code points").
- **Tests that must change (read, not run):** six files hold their own copy of the list: `test/core/model/escape`, `canonical-escape`, `yaml-escape`, `escape-source`, `test/cli/escape-qe`, `merge-escape-book-qe4`. `escape-source` also names range bounds that move. The CAP-058 guard `test/build/invisible-chars.test.ts` (196 characters) should be widened to match.
- **Golden files:** none found that would change. No tracked file under `src`, `test`, `docs`, `kit` or `examples` holds an added character raw. The new ticket confirms this with a full run.
- **Cost (NFR-15).**
  - Memory: one text escape of 4 MiB of stored YAML peaked at 165 MiB for U+FE0F and 157 MiB for U+E0100, against 259 MiB for LF and 360 MiB for `|`, which are escaped today. So the added characters are not a new worst case. The full 1536 MiB command test was not run.
  - Size: an added character takes 6 bytes in YAML instead of 3, or 10 instead of 4. DEL already goes from 1 to 6.
  - Time, 2 million characters in text mode: plain ASCII unchanged (about 11 ms); Latin with some accents 108 to 173 ms; all-Chinese 693 to 1209 ms. JSON stays at about 1 to 4 ms.

## Option 4. Option 3 without U+FE0E and U+FE0F: 4211 in all
- **Adds:** option 3's list with U+FE00 to U+FE0D in place of U+FE00 to U+FE0F.
- **Gain:** emoji such as the heart and the keycap stay as they are today.
- **Still misleading:** a long run of these two characters is invisible and can spell any message, one bit per character. The main risk stays open.
- **Other text, outputs, tests and cost:** as option 3.

## Spaces: considered, not offered
U+00A0, U+1680, U+2000 to U+200A, U+202F, U+205F and U+3000 look like a space, so two names can look the same. They leave a visible gap, and they are ordinary in broker files (U+00A0 in numbers and names) and in Japanese names (U+3000). Escaping them would clutter honest text. They stay raw in every option.

## Cost of changing later (criterion 3)
- **Before the first real book:** code, tests and docs as above. No stored data moves.
- **After it:** the ledger stores the owner's approval text exactly as typed (ADR-0012), and the chain check requires each line to equal today's canonical form (`src/core/book/chain.ts`, rule c). **Probe:** a ledger line whose approval text holds U+2714 U+FE0F, written with today's set, fails the chain check under option 3 at line 1. capdesk then reports `CHAIN_BROKEN` and refuses writes to that book. One check-mark emoji in an approval is enough. So a later change needs a ledger migration ADR first.
- Option 4 passes that same probe, because it leaves U+FE0F alone. It would fail on any character it adds.
- Stored YAML still parses. A block in a stored artifact that shows an added character, or whose refs cover one, would be reported stale by a later `verify`.

## CAP-026: no need to settle this first
- `mdInline` and `mdFence` keep their names and signatures. CAP-026 takes the new list with no code change.
- A stored pack is named by the hash of its own bytes and never rewritten (ADR-0032 decision 4b). Its file, id and manifest entry stay valid after a later change.
- Two small effects, only where an added character is present: building the same pack again gives a new id, so a second file; and `capdesk show` for a section an older pack left out answers `REF_NOT_FOUND` and says to build the pack again. Both are normal when a book changes.
- Read in the ADR and ticket; CAP-026's unfinished code was not reviewed.
- Advice: its tests should import `ESCAPE_SET`, not copy the list. Land the change after CAP-025 and CAP-026 merge, since CAP-026 also edits `docs/commands.md`.
- **The real deadline is the first real book, and M0 exit at the latest.**

## Recommendation: option 3
It closes the hidden-text route by one clear rule, "Unicode says show nothing", at the cost of visible codes after some emoji and some rare spellings. Option 2 costs the same work and leaves the same trick open with other characters. Option 4 keeps emoji tidy but leaves the main risk.

Rejected: escaping U+FE0F only when it does not follow an emoji. It needs emoji tables or a context rule in place of a fixed list, and still lets one through per emoji.

## Draft ADR-0002 text for option 3 (for the owner to sign; not applied)

> **Status line.** Amended <date> (Architect/Design, CAP-165; owner-signed <date>, OQ-165-1). Rule 4: the output escape set grows from 195 to 4213 code points. The edited text is marked "(cap165)".
>
> **Rule 4, the output escape set** (cap165; replaces the gf-arch15 list). 4213 code points, enumerated as 19 ranges:
> U+007F to U+009F; U+00AD; U+034F; U+061C; U+115F to U+1160; U+17B4 to U+17B5; U+180B to U+180F; U+200B to U+200F; U+2028 to U+202E; U+2060 to U+206F; U+2800; U+3164; U+FE00 to U+FE0F; U+FEFF; U+FFA0; U+FFF0 to U+FFFB; U+1BCA0 to U+1BCA3; U+1D173 to U+1D17A; U+E0000 to U+E0FFF.
> - These are DEL and the C1 controls, the line and paragraph separators, the interlinear annotation characters, U+2800 (blank Braille), and every code point that Unicode 17.0 marks Default_Ignorable_Code_Point, reserved ones included.
> - The property is the reason for the list, not its definition. The code holds the ranges and no property class. A later Unicode version changes nothing until this list is amended.
> - Left out on purpose: U+00A0, U+3000 and the other non-ASCII spaces, which honest broker files and names use.
> - Accepted effect: an emoji, a Japanese name with a glyph selector, Braille and Mongolian text can show a visible escape. Parsed values do not change.
> - The path fold set (gf-arch28) does not change.
>
> **Alternatives** (cap165). Keep 195: hidden text can reach an agent. Add only the 272 characters of CAP-165's table: the reserved ignorable characters still hide text. Leave U+FE0E and U+FE0F raw: a run of the two can spell a hidden message. Escape the non-ASCII spaces: clutters honest text.
>
> **Consequences** (cap165). A new ticket changes `ESCAPE_SET`, the tests that copy the list, the CAP-058 source guard and `docs/commands.md`. It merges before the first real book and before M0 exit.
>
> **Rollback** (cap165). Before the first real book: restore the 195-point list and its tests. After it, any change to the set needs a ledger migration ADR first, because the chain check compares stored lines with the canonical form.

## If the owner keeps option 1
Record: "The owner accepts by name that the 4018 characters outside the set, which show nothing or look blank, are written raw, rated LOW (d9a5fd7f R4, 386fd2cb R2). A change after the first real book needs a ledger migration."

## Next
1. Security/NFR comments on the options.
2. The owner answers OQ-165-1, and the Orchestrator records it.
3. On options 2 to 4: the Architect amends ADR-0002, and BA/PM cuts the ticket.
