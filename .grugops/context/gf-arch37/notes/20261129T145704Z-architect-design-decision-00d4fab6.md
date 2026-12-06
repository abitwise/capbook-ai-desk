---
id: 20261129T145704Z-architect-design-decision-00d4fab6
kind: decision
by: architect-design
at: 2026-11-29T14:57:04.746Z
verified_by: 
confidence: high
refs:
  - ADR-0006
  - ADR-0007
  - CAP-012
  - CAP-066
supersedes: 
seal: sha256:7ac13982b7b261be2f5c6d91d95d5d5b3b7965fe51dc74c4c2a060f0702d2d66
---

Architect/Design, subtask gf-arch37. Two low-priority rulings. Item 1 resolves a contradiction in ADR-0006 and is recorded there. Item 2 is a rule change, so it is a proposal for the owner and no ADR was edited for it.

Sources read: AGENTS.md; the architect-design role; ADR-0006 (whole); ADR-0007 Output section (gf-arch15, gf-arch32, gf-arch33); ADR-0002 rule 4; ADR-0011, ADR-0012, ADR-0013, ADR-0018, ADR-0023 where they name artifact paths or YAML parsing; the design §9 tree; CAP-033, CAP-037, CAP-067, FEAT-002, FEAT-006; the CAP-012 Tech Lead note 20261129T143135Z-tech-lead-decision-b4a04cb1; the CAP-066 Security/NFR note 20261129T145156Z-security-nfr-decision-7e1df2f6, section 4. Code read with git show only: main (63dfea3) src/core/model/escape.ts, src/core/model/yaml.ts, src/core/book/config.ts, src/core/book/ledger.ts, test/core/model/escape.test.ts; and c0aa96d test/helpers/ledger-replay.ts.

## 1. Where the digest and the profile are stored (ADR-0006). Ruled; ADR-0006 edited.

Ruling: a `strategy-digest` or `profile` artifact is stored at `reports/<kind>/<as-of>-<NNNN>.md`, so `reports/strategy-digest/…` and `reports/profile/…`. Only `strategy` is a root file (`strategy.md`). There is no root `strategy-digest.md` or `profile.md`.

Why this reading:
- The Artifacts paragraph (old line 162) is the storage rule the writer builds to. The tree lines (old 36-37) were a leftover from the design's §9 tree, and §9 says "File names are the builder's to refine".
- Every downstream text already follows `reports/<kind>/`: CAP-033 (the writer: "other kinds under `reports/<kind>/<as-of>-<NNNN>.md`"), CAP-037 criterion 2 (`reports/strategy-digest/`, `reports/profile/`), FEAT-002 step 9, and FEAT-006. Picking the root would change all of them. Picking `reports/` changes no ticket.
- Under `reports/`, a revision and the artifact it supersedes (ADR-0013) keep separate paths.

So this only resolves the contradiction. ADR-0006 edits, each marked "(gf-arch37)":
- a Status paragraph;
- the layout tree: the two root lines removed, and the `reports/` line now names the digest and the profile;
- the gf-arch21 "Not written by `init`" list: the first bullet now names only `strategy.md` and points to the `reports/` bullet;
- the Artifacts paragraph: one sentence giving the two paths.

No other ADR names the root paths. ADR-0011's "the named root files" still holds, with two fewer names. The design file is not edited; it leaves names to the builder.

**The CAP-012 helper (test/helpers/ledger-replay.ts at c0aa96d): a small change is needed, but it is not a correctness defect.**
- Its `ARTIFACT` pattern accepts `strategy.md`, the two root names, and `reports/(strategy|strategy-digest|profile)/[^/]+`. Every real gated artifact path matches it, so the check is correct today. The extra alternatives can never match a real write: no writer creates `strategy-digest.md`, `profile.md` or `reports/strategy/…`.
- What must change: the comment `// UNKNOWN - verify (Architect gf-arch37) … Both readings are matched here.` is now stale, and AGENTS.md forbids leaving an unverified marker once it is settled. Narrow the pattern to `/^(strategy\.md|reports\/(strategy-digest|profile)\/[^/]+)$/` and replace the comment with a pointer to ADR-0006 (gf-arch37). Add or keep a test that `reports/strategy-digest/<as-of>-<NNNN>.md` and `reports/profile/<as-of>-<NNNN>.md` need an approval, and that a root `profile.md` is not treated as gated.
- Placement is the Tech Lead's or BA/PM's call: in CAP-012 before merge (it is In Review), or as a one-line cleanup later. It does not block CAP-012 QE: no CAP-012 criterion depends on it (the Tech Lead's own finding).

Open question I did not rule (`UNKNOWN - verify`): which stored digest and which profile a context pack embeds as the "standing" digest and profile (ADR-0008 Standing order; CAP-026, CAP-027) when `reports/strategy-digest/` holds more than one file, for example after a revision chain. That was already open under the Artifacts paragraph before this edit. The Tech Lead of the first pack ticket that embeds them raises it with the Architect. I expect the answer is the head of the latest chain, but I have not ruled it.

## 2. R-066-1, an unpaired surrogate in `field`. PROPOSAL FOR THE OWNER. No ADR edited.

### What is wrong in ADR-0007
ADR-0007 Output, "(gf-arch15) Echoed input text in `field` is capped", says: "A code point is never split. Decoded input holds no lone surrogate (ADR-0026, CAP-016)." That is true of the fatal UTF-8 decode (CSV, the YAML text before parsing). It is false for parsed YAML: a double-quoted escape makes one after the decode.

I measured this with the repository's own `yaml` 2.9.1 on Node v26.12.1, under the ADR-0001 parse options (core schema, 1.2, unique keys, no merge). It ran from a scratch script, with no repository change. Each of these parses with 0 errors and 0 warnings, and the result is not well-formed (`String.prototype.isWellFormed()` is false):
- `? "kk\uD83D"` as a key;
- `"x\uDC00y"` (a lone low surrogate);
- `"\uDE00\uD83D"` (a reversed pair);
- `"\U0000D83D"` (an 8-digit escape of a surrogate).

A correct pair `"😀"` and `"\U0001F600"` both give U+1F600, which is well-formed. A single-quoted `'\uD83D'` is the literal 6 characters, not an escape.

Every caller YAML input goes through `parseBook`: today `.capdesk/config.yaml`; later `state.yaml`, stored versions, `policy set`, `instruments set` and the `positions add` batch (ADR-0018 `YAML_MALFORMED`). So the gap covers every string read from YAML, not only config keys. This agrees with Security/NFR.

### Options weighed
- **(a) parseBook refuses an unpaired surrogate. RECOMMENDED.**
  - After the existing tag and merge-key checks, `parseBook` visits every scalar, keys included. When a scalar's value is a string that is not well-formed, it returns `{ok: false, reason, line}`. The reason is the fixed text `a string holds an unpaired surrogate escape`, and the line is the scalar's line.
  - Each caller already maps a parse failure to its own code, so there is no new code:
    - config gives `CONFIG_INVALID` with the message `the config file is not valid YAML: a string holds an unpaired surrogate escape`, `file: .capdesk/config.yaml`, the line, and no `field`;
    - a batch gives `YAML_MALFORMED`;
    - a stored version or `state.yaml` gives `FILE_MODIFIED` (ADR-0006 gf-arch25).
  - This makes the gf-arch15 premise true for every string capdesk reads from YAML. `--json` then never carries `\udxxx` from a book or input file, which closes the trigger in the owner's deadline. Text mode and `--json` agree again.
  - Nothing else changes: the escape set, `escapeValue` and its test, canonical JSON, the hashing rules and library parity.
  - A lone surrogate is not a Unicode character, and the file is UTF-8, so no real owner text needs one. YAML 1.2 is defined over Unicode characters, so this narrows only a leniency of the `yaml` library. `hash.ts` already refuses such a string ("not well-formed (lone surrogate)"), so the core already treats one as not text.
  - No stored data can hold one: the core writes stored YAML only from parsed input, and this refuses that input. No real book exists, so there is no migration.
- **(b) The value escape writes U+D800 to U+DFFF as `\u{d83d}` in text mode, and canonical JSON keeps `\ud83d`.** Rejected as the fix. It changes the ADR-0007 text escape set and the CAP-055 test that pins "a lone surrogate unchanged". It also leaves the deadline's trigger open: a strict JSON parser still gets `\ud83d`. It would fix display only.
- **(c) Canonical JSON writes U+FFFD for a lone surrogate.** Rejected. It changes the value, which breaks library parity (ADR-0007). Canonical JSON is also hashed into the ledger: two distinct strings would get one hash, which the CAP-055 test "distinct strings keep distinct hashes" forbids. And it changes the ADR-0002 rule 4 JSON contract.
- **(d) Escape it another way in JSON.** Not possible: `\udxxx` is JSON's only way to write a lone surrogate (RFC 8259 §7).

### Why (a) needs the owner
It adds nothing to the escape set or the JSON contract. It does change an existing accept rule, though: input that parses today is refused. For example, a config with that key now gives `CONFIG_INVALID` instead of `CONFIG_KEY_UNKNOWN` with a `field`, and a policy, instruments or batch file with such a string is refused. It also amends ADR-0001's parse contract and corrects ADR-0007's premise. Under this subtask's rule, that is a change, not an addition, so I did not edit ADR-0007 or ADR-0001.

### Second route, smaller, in the same proposal
`JSON.parse` of a book file can also make a lone surrogate: `.capdesk/ledger.jsonl` (`parseLedger`), `.capdesk/lock`, and later `.capdesk/install.json`. capdesk writes these only through canonical JSON, which writes `\udxxx` only for a string that already held one, and (a) stops those strings entering. So only a hand edit or a hostile pull can put one there.
- Proposal: `parseLedger` treats a line holding a string that is not well-formed as "not an entry", under its existing handling. The doctor ticket (CAP-008/CAP-009) does the same for its ledger and `install.json` reads.
- The lock read decides only staleness, and `host` is compared, never echoed, so it needs nothing.
- If the owner prefers the smallest change, this route can be left out, and the gf-arch15 premise is then worded "from YAML" only. I recommend including the `parseLedger` check, which is one test.

### Exact ADR text if the owner says yes (the Architect applies it then, marked "(gf-arch37, owner-approved <date>)")
- ADR-0007 Output, gf-arch15 field-cap bullet. Replace "Decoded input holds no lone surrogate (ADR-0026, CAP-016)." with: "Decoded input holds no lone surrogate (ADR-0026, CAP-016). (gf-arch37) Neither does parsed input: `parseBook` refuses a string, key or value, that holds an unpaired surrogate escape, and the ledger read treats such a line as not an entry (ADR-0001, gf-arch37). So no string capdesk reads from a file holds one, and `--json` never writes `\udxxx` for file text. Canonical JSON keeps its rule for a lone surrogate (ADR-0002 rule 4), which now applies only to strings built in code."
- ADR-0001, the parse options: add one line saying that `parseBook` also refuses any string scalar that is not well-formed UTF-16 (an unpaired surrogate escape such as `"\uD83D"`), with the fixed reason above and the scalar's line, and that each caller maps it to its existing parse-failure code.
- ADR-0002 rule 4: no change.

### Home of the fix
A **new follow-up ticket**, which BA/PM cuts and numbers. Not CAP-067, because:
- CAP-067 is the read bounds in `read.ts` and `versions.ts`;
- its deadline and hard-prerequisite rule are keyed to the first CLI caller of `readHeads`/`readVersion`, while this deadline is different;
- this fix sits in `src/core/model/yaml.ts`, plus one check in `ledger.ts`.

Size XS to S. It needs the owner's yes on (a) first. The deadline (owner-accepted, verbatim): "Before the first of: the M0 release; or the first kit workflow or agent step that parses capdesk `--json` with a parser that refuses an unpaired surrogate escape." BA/PM records that trigger in the ticket and puts a dependency line on the first kit ticket that parses `--json` in an agent step, if one is known.

### Criteria wording for BA/PM (if the owner approves (a))
1. Given each of these YAML texts, when `parseBook` reads it, then it returns `ok: false` with the reason `a string holds an unpaired surrogate escape` and the 1-based line of the offending scalar:
   - a key `"kk\uD83D"`;
   - a value `"x\uDC00y"`;
   - a value `"\uDE00\uD83D"`;
   - a value `"\U0000D83D"`;
   - each nested in a map inside a list, on line 3.
2. Given a value `"😀"`, a value `"\U0001F600"` and a single-quoted `'\uD83D'`, when `parseBook` reads each, then it returns `ok: true` with U+1F600, U+1F600 and the 6-character text `\uD83D` respectively.
3. Given `.capdesk/config.yaml` holding `? "kk\uD83D"\n: 1` with otherwise valid content, when a command loads the config, then it gives exactly one problem:
   - `CONFIG_INVALID`;
   - `file: .capdesk/config.yaml`;
   - the line;
   - no `field`;
   - the message `the config file is not valid YAML: a string holds an unpaired surrogate escape`.
   The `--json` stdout parses under a strict parser that refuses unpaired surrogate escapes, and contains no `\ud8`-`\udf` escape. (Today, on main 63dfea3, the R-066-1 probe gives `CONFIG_KEY_UNKNOWN` with `field: kk\ud83d`.)
4. Given a `.capdesk/ledger.jsonl` line whose `files[0].path` is the JSON text `"a\ud83d"`, when the ledger is read, then it is refused as "not an entry", exactly as a malformed line is. (Drop this criterion if the owner leaves the second route out.)
5. The CAP-055 tests stay green, unedited: `escapeValue` leaves a lone surrogate unchanged, `canonicalJson` escapes one as `\udxxx`, and the hash refuses one.

### Owner question (one line)
Approve option (a): `parseBook` (and the ledger read) refuse a string holding an unpaired surrogate escape, using each caller's existing parse-failure code. This corrects the ADR-0007 gf-arch15 premise and leaves the escape set and the JSON output contract unchanged. Yes / no / (a) without the ledger route.

## Next
- The Orchestrator puts item 2's owner question to the owner. On a yes, an Architect subtask applies the ADR-0007 and ADR-0001 text above, and BA/PM cuts the follow-up ticket with the criteria above.
- The CAP-012 Tech Lead, or BA/PM, places the helper cleanup.
- I edited only ADR-0006. I did not edit any ticket, the board, the queue, code or ADR-0007, and I committed nothing.
