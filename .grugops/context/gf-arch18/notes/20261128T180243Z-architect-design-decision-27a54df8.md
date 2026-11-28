---
id: 20261128T180243Z-architect-design-decision-27a54df8
kind: decision
by: architect-design
at: 2026-11-28T18:02:43.948Z
verified_by: 
confidence: high
refs:
  - CAP-055
  - CAP-011
  - CAP-010
  - CAP-017
  - CAP-018
  - CAP-019
  - CAP-015
  - CAP-020
  - CAP-024
  - CAP-025
  - CAP-033
  - CAP-045
  - CAP-026
  - CAP-030
  - CAP-027
  - CAP-028
  - CAP-029
  - CAP-046
  - ADR-0002
  - ADR-0007
  - ADR-0026
  - NFR-14
  - NFR-10
  - NFR-01
supersedes: 
seal: sha256:61de3acda2cf78a6d605a850d6c30fc2a786bab7024d293f77eb371f5f40f5ee
---

Architect/Design, gf-arch18: acceptance criteria for BA/PM to word into tickets (ADR-0002 rule 4 gf-arch18; ADR-0007 Output gf-arch18). The Architect edits no ticket. "Set" means the ADR-0002 output escape set. "Parsed back" means parsed with the ADR-0001 options (YAML 1.2 core schema, unique keys, no custom tags, no merge keys).

WARNING for whoever words these: the tool layer of this session decodes a backslash followed by u and 4 hex digits into the raw character, in tool parameters (measured in gf-arch18 with a shell heredoc: U+202E and U+200B were decoded, U+009B was not). Write escape examples as "U+202E", or as \u{202e}, or build the backslash in a script. See the observation note of this context.

A. CAP-055 (YAML half of the escape ticket)
A1. Given the 8 rows of the ADR-0002 rule 4 (gf-arch18) stringifyBook vector table, held verbatim in the test, when stringifyBook({ v: input }) runs for each (the key row as stringifyBook({ [key]: 1 })), then its first line equals the row's output byte for byte, and the document ends with exactly one LF.
A2. Given a property test with a fixed seed and at least 1000 cases, whose keys and string values are drawn from the whole set, C0 controls, lone surrogates, astral code points, the YAML indicator characters and the words NO, yes, on, null, ~, 1.0, 2026-11-27 and 1:20, when each object is written by stringifyBook and parsed back, then the result deep-equals the object, and the output holds no raw member of the set and no C0 control other than LF.
A3. Given any object, when stringifyBook writes it, then every string scalar, keys included, is in double quotes; numbers, booleans and null are plain; no block scalar indicator (|, |-, >, >-) is written.
A4. src/core/model/yaml.ts takes the set from src/core/model/escape.ts; no other file under src defines the set's ranges (extends CAP-055 criterion 4). CAP-005's stringifyBook tests keep their intent (no anchor or alias, caller key order, one trailing LF, no CR, a throw for a value with no YAML form), with expected strings moved to the quoted form.
Dependencies: CAP-055 now merges before CAP-011 as well as CAP-017.

B. CAP-011 (instruments set)
B1. (escaping) Given an instruments file whose new entry has a name holding U+202E, U+200B and U+0085, the symbol NO, and an exposures.country map with the key NO and a key holding U+200B, when capdesk instruments set <file> --approval "<text>" runs, then it exits 0, instruments.yaml parsed back gives exactly those strings and keys, the file holds none of the three code points raw, and NO is written in double quotes, as key and as value. Needs CAP-055 merged.
B2. (cap) Given an instruments file of 300 new entries, each valid except type: x, when capdesk instruments set <file> --dry-run --json runs, then it exits 2, errors[] holds exactly 200 errors, data.errors_total is 300, the book is unchanged, and a second run gives byte-identical stdout; and in text mode the output ends with one line saying 200 of 300 errors are shown. Given 1 such entry, data.errors_total is 1. Given a passing dry run, data has no errors_total.
B3. (cap, merged check) Given a valid policy and that 300-entry file, when capdesk policy validate <policy> --instruments <file> --json runs, then it exits 2, errors[] holds at most 200 errors, and data.errors_total is greater than 200.
B4. (reader, confirmation) Given a policy path that does not exist and an --instruments argument that is a folder, when capdesk policy validate <missing> --instruments <folder> --json runs, then errors[] holds exactly INPUT_FILE_UNREADABLE (policy argument) then INPUT_FILE_NOT_REGULAR (--instruments argument), as criterion 8 already says for policy set.
Dependencies: add CAP-055. The question 3 dependency is resolved (ADR-0002 rule 4, gf-arch18).

C. CAP-010 (policy validate and policy set)
C1. (cap) Given a policy file whose sleeves list holds 250 entries with unique ids, each with target: 2, when capdesk policy validate <file> --json runs, and again with capdesk policy set <file> --dry-run --json, then each exits 2, errors[] holds exactly 200 errors in the order the Tech Lead plan names, data.errors_total equals the number of faults the check found and is at least 250, the book is unchanged, and a second run gives byte-identical stdout; in text mode one line says 200 of N errors are shown. Given a policy with 1 fault, data.errors_total is 1. Given a valid policy, data has no errors_total.
C2. (escaping) Given a policy with a sleeve id NO, and, if the schema accepts it, a sleeve id holding U+202E, when policy set --approval "<text>" stores it, then the stored version parsed back gives those ids exactly, holds no raw U+202E, and writes NO in double quotes. Needs CAP-055 merged; otherwise golden YAML is regenerated by whichever of CAP-010 and CAP-055 merges second.
Test note to replace: the "Open, not decided here" sentence is answered (ADR-0007 gf-arch18).

D. CAP-017 (positions import)
D1. (POSIX quoting) Given an import file at a path holding a space and a single quote, and an unmapped row whose symbol cell is a'b $(id);~x followed by U+202E, run with --account "A 1", when capdesk positions import <file> --account "A 1" --dry-run --json runs, then:
 - in data.retry_command, data.unmapped[0].add_command and data.unmapped[0].map_command, every argument follows ADR-0007 (gf-arch18): bare when non-empty and every character is in A-Za-z0-9_./:@%+,-, otherwise in single quotes with each ' written as '\'' ;
 - retry_command holds the account as 'A 1', and map_command holds the --map value as one single-quoted argument in which the symbol's ' is written '\'' ;
 - when each of the three strings is run by /bin/sh -c with capdesk defined as a shell function that prints its arguments separated by NUL, the printed arguments equal one for one the arguments the core meant (the test builds that list from the command's own arguments and the row's cells);
 - a second run gives byte-identical stdout.
 And given the quoting function alone, the ADR-0007 vectors hold: ETF-WORLD -> ETF-WORLD; A 1 -> 'A 1'; a'b -> 'a'\''b'; $(id) -> '$(id)'; ~x -> '~x'; e-acute -> quoted; the empty argument -> ''; isin:IE00B4L5Y983=ETF-WORLD -> 'isin:IE00B4L5Y983=ETF-WORLD'.
 And in text mode the same three commands are printed with the value escape, the U+202E shown as \u{202e}.
D2. (escaping, position version) Given a fully mappable import for account NO (and, if account ids accept it, for an account id holding U+202E), when it is applied, then the stored position version parsed back gives the account id exactly, holds no raw member of the set, and writes NO in double quotes. Needs CAP-055 merged (already a dependency).
D3. (instrument_draft) Given an unmapped row whose symbol cell is NO, when the dry run runs, then data.unmapped[0].instrument_draft, written to .capdesk/scratch/instruments-add.yaml (as is if it is YAML text, through stringifyBook if it is an object) and given id, name, type and sleeve, is accepted by capdesk instruments set <that file> --dry-run with symbol equal to the string NO. If instrument_draft is YAML text, it is stringifyBook output.
Dependencies: the question 3 dependency is resolved (ADR-0002 rule 4, gf-arch18). Test note to replace: the POSIX quoting sentence is answered by D1.

E. CAP-018 (saved mappings)
E1. Given an import from source broker-a whose rows resolve through --map with symbol values NO and one holding U+202E, when it is applied, then imports/mappings/broker-a.yaml parsed back gives those values exactly, holds no raw U+202E, and writes NO in double quotes. Add CAP-055 as a dependency (CSV-sourced text into a book file).

F. CAP-019 (generic JSON import)
F1. (reader) Given a JSON import file of 1048577 bytes, when capdesk positions import <file> --account A --dry-run --json runs, then it exits 2 with exactly 1 error, INPUT_FILE_TOO_LARGE with file, no JSON parse error, data.errors_total 1, and the book is unchanged. The FIFO, /dev/zero, folder, missing-path and exactly-1048576-bytes cases of CAP-017 criteria 16 to 18 run against the JSON form too.
F2. (cap) Given a JSON array of 250 position rows for account A, each with an ISIN not in the master, when the dry run runs with --json, then it exits 2, errors[] holds exactly 200 ROW_UNMAPPED errors for array elements 0 to 199 in array order, data.errors_total is 250, data.unmapped[] holds 200 entries in the same order, data.retry_command is present, and the book is unchanged; in text mode one line says 200 of 250 errors are shown.
Open for CAP-019 analysis: whether a JSON row error carries line or a field path (UNKNOWN - verify).

G. Other YAML writers, one criterion each, needs CAP-055 merged: "Given <field> holding U+202E, U+200B and U+0085, and a value NO, when the command writes its file, then the file parsed back gives exactly those strings, holds none of the three raw, and writes NO in double quotes." Fields: CAP-015 (an account id through the version writer), CAP-020 (a batch entry's account id), CAP-024 and CAP-025 (manifest text from argv or outcomes, for example --harness or an outcome reason), CAP-033 (a verdict reason copied into the manifest), CAP-045 (--reason).

H. Markdown, for CAP-030 or CAP-026 (whichever starts first creates mdInline and mdFence in escape.ts), then CAP-027, CAP-028, CAP-029 and CAP-046
H1. Given mdInline on the string made of a, backslash, b, pipe, c, backtick, d, ampersand, e, less-than, f, left bracket, g, LF, "## H" and U+202E, then it returns exactly a\\b\|c\`d\&e\<f\[g\x0a## H\u{202e} . Given ETF_WORLD.X-1, 12.50, 2026-11-27 or a sha256: id, it returns the input unchanged.
H2. Given an instrument whose name holds a pipe and an LF, when a block or pack table holding it is rendered, then each table row has as many unescaped cell pipes as the header row, and the body has exactly one line per row.
H3. Given an embedded artifact holding a line "## Omitted", a line "<!-- capdesk:section id=x layer=task -->", a line of four backticks and U+202E, when the pack is built, then the artifact sits in a fence of five backticks, the pack has exactly one "## Omitted" heading and only the builder's own section markers outside fences, and U+202E appears as \u{202e}.
H4. A pack's front matter is stringifyBook output (its strings in double quotes).
