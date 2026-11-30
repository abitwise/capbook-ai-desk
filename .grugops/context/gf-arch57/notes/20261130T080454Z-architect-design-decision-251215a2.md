---
id: 20261130T080454Z-architect-design-decision-251215a2
kind: decision
by: architect-design
at: 2026-11-30T08:04:54.661Z
verified_by: 
confidence: high
refs:
  - ADR-0001
  - ADR-0006
  - ADR-0026
  - NFR-15
  - K1
  - K2
  - R2
  - P4
  - CAP-075
  - CAP-010
  - CAP-011
supersedes: 
seal: sha256:af13fec1fafbf4db9691ab7b1c5007b3f4bfe8aad39e44def61ae337afbcc8a6
---

Architect/Design, subtask gf-arch57. The rule text for the owner's 2026-11-30 rulings (owner-decisions note 20261130T074539Z-orchestrator-decision-020fae18: R1 A, R2 yes, P4 A), written as one parseBook pass order.

Inputs:
- CAP-075 Security note 43a36607 (R1, R2, gap 3);
- gf-arch50 note 58e2b2b1 (P4);
- ADR-0001, ADR-0006, ADR-0026 and NFR-15;
- `src/core/model/yaml.ts` at main ba6a8ac and on the CAP-075 branch 8bf6b59. Local main moved to aba623a during this subtask; yaml.ts, store.ts and package-lock.json are unchanged there;
- the CAP-010 branch dddab88 (policy-heap test, master reader);
- the CAP-010, CAP-011 and CAP-075 ticket files.

Nothing was committed, and no ticket, board or queue was edited. The Orchestrator's 03f0c65 picked up the NFR-15 edit; the three ADR edits are uncommitted in the main checkout.

## Result
DONE. Edited:
- ADR-0001: Status, the YAML row, the aliases row (gf-arch47 key-anchor exception superseded by K1), four new rows ("YAML pass order", "YAML duplicate keys (R2)", "YAML map keys (K1, K2)" and "YAML parse work (P4)"), Alternatives, Consequences and Rollback.
- ADR-0006: Status, "The write cap" (P4 sub-bullet), the gf-arch41 NFR-15 line, the gf-arch44 sub-bullet, the instruments.yaml bound (the CAP-011 write check), a new item 4 bullet "The parse-work budget (P4)", Consequences and Rollback.
- ADR-0026: Status, the VERSION_TOO_LARGE row, section and case table (second message), the FILE_MODIFIED row, the gf-arch10 config line, the policy check YAML_MALFORMED and instruments rows, R1, Consequences and Rollback.
- NFR-15: the position, instruments and writers lines, "Verified by", and "Known gap", which is closed only when the P4 ticket merges.

The K1, R2 and K2 lines are marked "(gf-arch57, owner-approved 2026-11-30)". The P4 lines are marked "(gf-arch50, owner-approved 2026-11-30)". `node tools/grugops/state-check.js .`: No findings.

## The pass order (ADR-0001 row "YAML pass order")
Before parseBook runs, the caller applies its size bound and decodes the bytes (fatal UTF-8).
1. P4: the weighted Lexer count, before `parseDocument`.
2. `parseDocument` with schema core, version 1.2, `uniqueKeys: false` and `merge: false`.
3. The first parser error or warning.
4. R2: the linear duplicate-key pass.
5. Tags and merge keys.
6. Unpaired surrogates.
7. Aliases.
8. K1: a list or map key.
9. K2: keys that read as the same JS key.
10. `toJS`.

The gf-arch47 RangeError-only guard wraps steps 1 to 10.

One change from the order I was given: K2 is a separate pass (9), after K1, not part of the duplicate pass. Why:
- Measured on 30000 random small maps (yaml 2.9.1, Node 26.12.1): with K2 in the duplicate walk, an earlier K2 clash pre-empted a later duplicate. That changed the reason or line of 875 files that are refused today. As a separate pass it changed 0.
- After steps 7 and 8 every key is a scalar, so K2 needs only yaml's rule for scalar keys.

So every file refused today, with CAP-075's alias pass, keeps its reason and line, with two exceptions. Both are files that are refused either way:
- (i) a file over the P4 budget is refused at step 1;
- (ii) another parser error or warning anywhere in the file now beats a duplicate key. Measured: `a: 1\na: 2\nb: [\n` was the duplicate at line 2 and is now `the file is not valid YAML` at line 4. No test on main, CAP-075 or CAP-010 pins such a pair (git grep "appears twice": only the CAP-072 surrogate case, which stays green because step 4 runs before step 6, and the CAP-010 single-fault case).

## (a) CAP-075: K1 replaces criterion 8
Scope:
- The fourth pass becomes K1: a `Pair` visitor; if `isCollection(pair.key)`, return `{ok: false, reason: "a map key is a list or map", line}`. The line is that of the key node's `range[0]`, which is where the list or map starts, after an anchor or tag on an earlier line.
- First in document order; the visit reaches an outer pair before the pairs inside its key.
- The `ANCHOR_NAME_REJECTED` regex, the code-unit control test and the reason `an anchor name in a map key holds whitespace or a control character` are removed. They never merge.
- The RangeError guard (criterion 7) stays.

New criterion 8 (K1), Given/When/Then:
- **Given** a file with no tag, merge key, surrogate, alias or duplicate key, in which a map key is a list or map, **when** parseBook reads it, **then** it returns exactly `{ok: false, reason: "a map key is a list or map", line}` and does not throw.
- Shapes, with the line each must give (measured, gf-arch57):

  | shape | line |
  |---|---|
  | `? [a]\n: 1\n` | 1 |
  | `{[a]: 1}\n` | 1 |
  | `? {}\n: 1\n` | 1 |
  | `? []\n: 1\n` | 1 |
  | `x: 1\n? - a\n: 1\n` | 2 |
  | `x: 1\n? a: 1\n: 2\n` | 2 |
  | `[[a]: 1]\n` | 1 |
  | `{{z: 1}: 1}\n` | 1 |
  | `? {? [a] : 1} : 2\n` (outer key first) | 1 |
  | `a: 1\nb:\n  c: 2\n  ? [x]\n  : 3\n` | 4 |
  | `x: 1\n?\n  [a]\n: 1\n` | 3 |
  | `x: 1\n? &k\n  [a]\n: 1\n` | 3 |

- The R1 denial-of-service shapes are refused at line 1, each well inside a declared timeout:
  - owner flow `"{? ".repeat(515) + "z : 1" + "} : 1".repeat(514) + "}\n"`: 4122 bytes, 27 ms;
  - block `"? ".repeat(800) + "x\n: 1\n"`: 4 ms;
  - implicit `"{".repeat(600) + "z: 1" + "}: 1".repeat(599) + "}\n"`: 6 ms.
- Timing-free proof that `toJS` never turned a key into text: spy on `process.emitWarning` (yaml's "Keys with collection values will be stringified" warning) and assert 0 calls.
- No key text: with a key `? [ZZMARK]\n: 1\n`, `ZZMARK` is absent from `JSON.stringify(result)`, and nothing is written to stderr.
- Order (E4 kept, plus one case):
  - a tag, a surrogate or an alias in the same file is reported first;
  - a duplicate key inside a collection key is reported first: `? {a: 1, a: 2}\n: x\n` gives the duplicate reason at line 1.
- Still accepted:
  - anchors on scalar keys or values, including rejected names: `a: &a\u00a0b x\n` and `&a\u00a0b k: 1\n`;
  - a scalar key whose text looks like a collection: `"[a]": 1\n"{b: 1}": 2\n"? x": 3\n`;
  - collection values: `a: [1, {b: 2}]\n`;
  - core-written files: `stringifyBook({"[a]": 1, "{b: 1}": 2, "? x": 3})` and a 5-deep policy-shaped value round-trip ok.
- Callers keep their codes:
  - `config.yaml`: exactly 1 `CONFIG_INVALID`, `file: .capdesk/config.yaml`, the key's `line`, `message: the config file is not valid YAML: a map key is a list or map`;
  - `state.yaml`: exactly 1 `FILE_MODIFIED`, `the heads file is not valid YAML`, no `line`;
  - a stored position version: exactly 1 `FILE_MODIFIED` naming its path, `the stored version is not a valid position version`, no `line`, and `storeScopedVersion` on that head returns the same one error and writes nothing.

Which existing CAP-075 cases flip or change (declared assertion changes; each needs the human test-integrity ack under checkpoints.test_integrity):
- E3, ok to refused:
  - `? &a\u00a0b [x]\n: 1\n` (an anchor on the key node itself) becomes K1 at line 1;
  - `? [&a x]\n: 1\n` (a valid name inside a collection key) becomes K1 at line 1.
  - E3's other two cases (anchors outside any collection key) stay ok.
- E1 and E2: the reason becomes K1's, and the line becomes the key node's line, not the anchored node's. E2's multi-line key (line 4 today) must be recomputed by the Tech Lead from the key node.
- E5 (the mirror of yaml's `anchorIsValid`): deleted, because there is nothing left to mirror. This is a test removal, declared in the PR.
- E6 and `test/core/positions/key-anchor-version-qe.test.ts`: re-pointed to K1 fixtures. The caller messages are unchanged.
- Criterion 7:
  - A, B and C (toJS mocks), F1, F2 and F3 are unchanged.
  - D (`yaml-tojs-overflow.test.ts:60`) and the QE caller scan (`yaml-tojs-overflow-qe.test.ts:34`) both use `"? " + "{a: ".repeat(d) + "z" + "}".repeat(d) + "\n: z\n"`, which is a map key. Under K1 every depth whose compose succeeds gives K1's reason at line 1, so D's `toContain("ok")` and `toContain("refused:the file is not valid YAML")` must be re-based. The new expectations: no outcome is ok; K1 where compose passes; the generic reason where compose overflows; nothing thrown. The QE scan's `CONFIG_INVALID@line` and `FILE_MODIFIED` expectations should hold. The Tech Lead re-runs and pins the outcome at each depth.
  - F4's shapes 2 and 3 have collection keys; their outcomes stay ok:false. Shape 1 (`"- ".repeat(n)`) still supplies the generic refusal. The Tech Lead re-runs it.
- NFR lines for BA/PM: NFR-14 (R1 closed: no file of any size hangs `toJS` on a key); NFR-15 (the nesting DoS is closed once this merges; NFR-15 Known gap names it); NFR-10 unchanged. K1 also closes QE gap 2 (the stderr warning), the collection part of gap 3, gap 5's root and the tab-in-anchor case.
- CAP-075 returns to the Tech Lead to re-plan (owner routing). It needs a Security/NFR re-review before UAT.

## (b) The hardening ticket (R2 fix and K2), one ticket on `src/core/model/yaml.ts`
Behaviour (ADR-0001 rows "YAML duplicate keys (R2)" and "YAML map keys (K1, K2)"):
- **R2.** `uniqueKeys: false` in `BOOK_PARSE_OPTIONS`, plus step 4, the duplicate pass. It copies yaml 2.9.1's `mapIncludes` exactly:
  - two keys of one map are equal when both are scalars and their `.value`s are `===`;
  - NaN is never equal; non-scalar keys equal nothing;
  - only keys of the same map are compared.
  - The first in document order (the clashing key with the smallest offset) is refused with the existing reason `a key appears twice in one map`, at the line of that key node's `range[0]`. The DUPLICATE_KEY entry of REASONS moves to this pass.
  - The pass is linear and holds the keys of at most one map at a time. A map with fewer than 2 pairs needs no set. The pass adds no heap that lives as long as the document, which matters for the P4 calibration.
- **K2.** Step 9, after K1: two keys of one map clash when `v === null ? "" : String(v)` is equal (yaml's `stringifyKey` for a scalar). The reason is `two keys in one map read as the same key`, at the line of the later key node. Same first-in-document-order and heap rule.
- If K1 is not yet on main when this branches, the ticket must wait: K2 relies on step 8. That is why the merge order is CAP-075 first.

Test shapes. Exact `toEqual` of `{ok: false, reason, line}` unless "ok" is shown. All measured against raw yaml 2.9.1 in gf-arch57.
- H1, duplicates unchanged (reason `a key appears twice in one map`):

  | text | line |
  |---|---|
  | `a: 1\na: 2\n` | 2 |
  | `a: 1\n"a": 2\n` | 2 |
  | `true: a\nTrue: b\n` | 2 |
  | `~: a\nnull: b\n` | 2 |
  | `-0: a\n0: b\n` | 2 |
  | `0x10: a\n16: b\n` | 2 |
  | `1.0: a\n1: b\n` | 2 |
  | `9007199254740993: a\n9007199254740992: b\n` | 2 |
  | `1e400: a\n.inf: b\n` | 2 |
  | `"a\u0000": 1\n"a\x00": 2\n` (escapes as source text) | 2 |
  | `a:\n  x: 1\n  x: 2\nb: 1\nb: 2\n` | 3 |
  | `b: 1\nb: 2\na:\n  x: 1\n  x: 2\n` | 2 |
  | `? # c\n  a\n: 1\n? # c\n  a\n: 2\n` | 5 |
  | `{a: 1,\n &q\n a: 2}\n` | 3 |
  | `- a: 1\n  a: 2\n` | 2 |
  | `? a\n? a\n` | 2 |
  | `? {a: 1, a: 2}\n: x\n` | 1 |

  Not duplicates: `[a: 1, a: 2]\n` is ok; `&a k: 1\n*a : 2\n` gives the alias reason at line 2. The CAP-072 QE case "a duplicate key after an earlier surrogate" is unedited and stays green.
- H2, the declared precedence change: `a: 1\na: 2\nb: [\n` gives `{ok: false, reason: "the file is not valid YAML", line: 4}`.
- H3, differential property test (fast-check, fixed seed, at least 2000 runs): small block and flow maps from a key pool. The pool is `a`, `"a"`, `'a'`, `1`, `"1"`, `1.0`, `0x1`, `0o1`, `+1`, `-0`, `0`, `"0"`, `true`, `True`, `"true"`, `false`, `"false"`, `~`, `null`, `Null`, `""`, `''`, `"null"`, `.nan`, `.NaN`, `"NaN"`, `.inf`, `"Infinity"`, `-.inf`, `1e3`, `"1000"`, anchored keys, and `?` explicit keys, with nested flow-map values. The assertions:
  - whenever raw `parseDocument(text, {..., uniqueKeys: true})` reports DUPLICATE_KEY as its first error and the uniqueKeys:false parse has no error, parseBook gives the duplicate reason at the same line;
  - whenever parseBook returns ok, the `toJS` value holds one key per pair. My scratch run of the same check: 0 differences over 30000 files.
- H4, linear, timing-free. The primary guard:
  - (i) The duplicate pass is a function over a composed document (an internal export; how it is exposed is the Tech Lead's call). Build a 4096-key flat map with `uniqueKeys: false` and replace each key node's `value` with a counting getter (`Object.defineProperty`). Run the pass and assert at most 2 x 4096 reads. Measured: exactly 1 read per key. A quadratic `some` check makes about 8.4 million.
  - (ii) Assert that yaml's `parseDocument` is called with `uniqueKeys: false` (`vi.mock("yaml", ...)` wrapping `parseDocument`, as F1 mocks the parser).
  - (iii) Evidence, not the guard: 65536 distinct keys (644250 bytes) parse ok under a declared 60 s timeout, with the wall time recorded and never asserted. Measured: 1.6 s compose and 0.15 s pass, against 23 s with yaml's own check (Security R2).
- H5, K2 refusals (reason `two keys in one map read as the same key`, line 2 unless shown):
  - `1: a\n"1": b\n`
  - `true: a\n"true": b\n`
  - `~: a\n"": b\n`
  - `: a\n"": b\n`
  - `.nan: a\n.NaN: b\n`
  - `.nan: a\n"NaN": b\n`
  - `-0: a\n"0": b\n`
  - `0o10: a\n"8": b\n`
  - `"1": a\n1.0: b\n`
  - `1e3: a\n"1000": b\n`
  - `.inf: a\n"Infinity": b\n`
  - `-.inf: a\n"-Infinity": b\n`
  - nested: `a:\n  1: x\n  "1": y\n` at line 3.
- H5, accepted:
  - `~: a\n"null": b\n` gives `{ok: true, value: {"": "a", "null": "b"}}`;
  - `~: a\n"~": b\n` is ok.
- H6, precedence:
  - a duplicate beats an earlier K2 clash: `"1": a\n1: b\n"1": c\n` gives the duplicate reason at line 3;
  - a tag beats K2: `!!str 1: a\n1: b\n` gives the tag reason at line 1;
  - a surrogate beats K2: `1: a\n"1": b\n"x": "\uD800"\n` (escape as source text) gives the surrogate reason at line 3;
  - K1 beats K2: `1: a\n"1": b\n? [c]\n: d\n` gives K1 at line 3.
- H7, callers:
  - `config.yaml` holding `1: x` and `"1": y` (appended after its valid keys) gives exactly 1 `CONFIG_INVALID` at that line, with `message: the config file is not valid YAML: two keys in one map read as the same key`;
  - `state.yaml` `policy: null\npositions: null\n1: x\n"1": y\n` gives exactly 1 `FILE_MODIFIED` `the heads file is not valid YAML`, no `field` and no `line`. Today it gives one extra-key problem with `field: "1"`;
  - a stored position version with a K2 pair gives 1 `FILE_MODIFIED` naming its path.
- H8, core-written files still parse:
  - `stringifyBook({"1": 1, "true": 2, "": 3, "null": 4, "NaN": 5})` round-trips ok;
  - the files `init` writes and a `storeScopedVersion` version parse ok.
- Test integrity: no existing assertion changes, except where a test pins a duplicate together with another parse error (none found). The test-side option copies in `yaml-escape.test.ts:45` (and on the CAP-075 branch `yaml-key-anchor.test.ts:103` and `key-anchor-version-qe.test.ts:60`) are independent oracles over raw yaml and stay as they are.
- NFR lines: NFR-14 (no quadratic parse on untrusted input; a silent key drop is refused); NFR-10 (1 refusal, the caller's code, book unchanged). Size XS to S. A Security/NFR review is needed: it changes the parse contract.
- Deadline (owner): merged before the first command that reads a 1 MiB input file (CAP-010, CAP-011, CAP-020).

## (c) The P4 ticket(s)
One core ticket. ADR-0001 row "YAML parse work (P4)"; ADR-0006 "The parse-work budget (P4)" and "The write cap" P4 sub-bullet; ADR-0026 VERSION_TOO_LARGE second message.

Scope:
- A pure counting function plus `PARSE_WORK_MAX = 144179200` in `src/core/model/yaml.ts`, run as step 1.
- The reason `the file needs more parse work than the limit allows`, with no line, and a way for a caller to tell this refusal apart (the Tech Lead's choice).
- Caller mappings on main:
  - a stored position version gives 1 `FILE_MODIFIED` naming its path, `message: the stored version needs more parse work than the limit allows`, no `field` and no `line`;
  - `state.yaml` and `config.yaml` map it as every parse failure (unreachable).
- The `storeScopedVersion` write check (`src/core/positions/store.ts`, right after the CAP-074 byte comparison, before the self-parse): `VERSION_TOO_LARGE` with the second message `the new version would need more parse work than the read limit allows` and the same hint.
- `docs/commands.md` gains the second message.

Test shapes:
- P1, counter unit table:
  - each token class in block and in flow;
  - a SCALAR marker and its body count once; a quoted token is one scalar;
  - the depth never goes below 0; `\x18` resets it;
  - the count stops at the first token over the budget.
- P2, calibration, never skipped. A child `node --max-old-space-size=1536` runs the full parseBook, every pass included, on the 4 tightest shapes, each built at the largest size under the budget: `[[:],…]`, `[[""],…]`, `- ? ""` and `- - -` (gf-arch50 measured 2392794, 3000737, 5254004 and 3600894 bytes). Each child exits normally. maxRSS is recorded and never asserted. This also guards the heap of the R2 and K2 passes on many small maps.
- P3, writer:
  - cash rows only (one-character accounts, three-letter currencies, `amount: "1"`, distinct rows) at the largest row count under the budget is stored, exit 0;
  - one more row gives exactly 1 `VERSION_TOO_LARGE` with the second message, no `file`, `line`, `field` or `data`, on the apply and the dry run, with the book byte-identical (file hashes, ledger count, git HEAD).
  - The test computes the count with the exported function and does not hard-code it. gf-arch57 measured 258846 rows and 15272147 bytes with a re-implementation; gf-arch50 gives 258840.
  - The version over both limits gives the byte message.
- P4, reader: a hand-placed canonical cash-only version of about 16 MiB (1546.8 units; built with the core serializer, named by its own hash, set as the positions head):
  - `readVersion` then `parseVersion` give exactly 1 `FILE_MODIFIED` naming its path, with the P4 message;
  - `storeScopedVersion` on that head returns the same error and writes nothing;
  - `parseDocument` is never called (spy or mock; timing-free proof of "before parsing").
- P5, unreachable inputs, on the counter: 1048576 bytes of `[` count 1126.4 units and 65536 bytes about 70, both under 144179200. 1126.4 is the most per byte (110), so no input of 1 MiB or less and no 64 KiB file can reach the budget. Correction to the gf-arch50 note, which named `[:,:,…]` (1075.2) as the densest.
- P6, no file text in any P4 message (fixed text).
- Deadline (P3): merged before the first ticket that runs a book-reading command unattended is pulled.

Writers affected, and where each goes:
- `storeScopedVersion` (CAP-015 and CAP-074, on main; reached by CAP-017 `positions import` and CAP-020 `positions add`): in the P4 ticket. CAP-017 and CAP-020 inherit it through the build step and need no own code. Their NFR-15 fixture becomes cash rows only at the writer's largest accepted size, once P4 is on main.
- CAP-010 `policy set`: whichever of CAP-010 and P4 merges second calls the same function right after its byte check, before the built-id16 lookup and `NO_CHANGE`. It cannot be reached from an input of at most 1 MiB (a policy version of 6 MiB counts about 719 units), so its test is the Tech Lead's call (for example one shared helper with the byte check, tested once). The same ticket maps the policy-version read (`FILE_MODIFIED`, the stored-version P4 message) and the master read (`FILE_MODIFIED`, `file: instruments.yaml`, `the instrument master needs more parse work than the limit allows`, `data.errors_total: 1` in the policy check), with one test each.
- CAP-011 `instruments set`: in CAP-011 (see d).
- No other writer of a stored version or the master exists at aba623a.

## (d) CAP-010 criterion 26 and CAP-011
CAP-010 criterion 26:
- Replace "an `instruments.yaml` of at least 16777088 bytes" with: "an `instruments.yaml` in the JSON-flow row shape of `test/cli/policy-heap.test.ts` (`instrumentsNearBound`), holding the most entries whose P4 count is at most `PARSE_WORK_MAX`. The test computes the count with the exported function, asserts that it is at most the budget, and asserts that one more entry is over it."
- Verified (gf-arch57, a re-implementation of the count that reproduces gf-arch50's cash figure to 0.1 unit):
  - 109226 entries, 6225883 bytes (5.94 MiB), 1408.0 units;
  - 109227 entries are over; 6226966 bytes is over (as gf-arch50 found);
  - the 16 MiB master (294337 entries) is over.
- The rest of criterion 26 is unchanged: the policy version is at most 6291456 bytes and counts about 719 units, and state and config at 65536 bytes are tiny. The test name "on a 16 MiB head version and a 16 MiB master" also needs rewording.
- This applies once P4 is on main. If CAP-010 merges first, criterion 26 stays as written, and the P4 ticket re-bases the fixture in the same change that makes it red.
- Option for BA/PM: a canonical block master of minimal 4-field entries is the more conservative NFR-15 stand-in. Measured: 205676 entries and 13780292 bytes (13.14 MiB) at the budget. The owner's words name the JSON-flow master, so that is the default.

CAP-011:
- New criterion: **given** a book whose `instruments.yaml` is valid and an `instruments set` input whose merged master, written through `stringifyBook`, is at most 16777216 bytes but over the P4 budget, **when** the dry run and the apply run, **then** each exits 2 with exactly 1 error. Its code is the same as the criterion 15 byte check's (`UNKNOWN - verify`, named by CAP-011's Tech Lead plan; a new code needs an ADR-0026 line first). Its message is `the new instrument master would need more parse work than the read limit allows`, with no `field` or `line`, no instrument id or name in stdout or stderr, and the book byte-identical.
  - The check runs right after the byte check, before any self-parse or write.
  - It is reachable: the canonical master tops out at about 13.14 MiB, and a 1 MiB input escapes up to about 6 times.
- Its NFR-15 measurement uses the real CAP-011 master shape at the writer's largest accepted size, and becomes the instruments evidence of record (NFR-15 instruments line).
- Also a reader case for CAP-011, if CAP-010 does not carry it: a hand-placed `instruments.yaml` over the budget gives 1 `FILE_MODIFIED`, `file: instruments.yaml`, with the master P4 message.

## (e) Dependencies and merge order
1. CAP-075 with K1 (Blocked, going back to the Tech Lead). Hard prerequisite for CAP-017, CAP-020 and CAP-011, and CAP-010 waits for it.
2. The hardening ticket (R2 fix and K2): branches after CAP-075 merges, because it edits the same `parseBookPasses` and K2 relies on K1's step 8. Owner deadline: before CAP-010, CAP-011 and CAP-020 merge.
3. P4: after the hardening ticket. It edits parseBook (step 1), and its calibration must run every pass. Parallel development is possible; whichever merges second resolves the one-line conflict in parseBook and re-runs the calibration.
4. CAP-010: after CAP-075 and the hardening ticket (hard). P4 is not a hard prerequisite: if P4 is on main first, CAP-010's pending rework round carries the policy half and the criterion 26 fixture; otherwise the P4 ticket does. Recommended: P4 first, because CAP-010's rework round touches the same test file anyway.
5. CAP-011: after CAP-075, the hardening ticket, CAP-010 (its master reader) and P4 (its write check needs the count function).
6. CAP-017 and CAP-020: after CAP-075 and CAP-074 (as today), and, for CAP-020, the hardening ticket (it reads a 1 MiB batch). P4 is not required, but if P4 is on main their NFR-15 fixture is the post-P4 cash-rows size.
7. CAP-062 (merged in batch 15) needs no change. It inherits every pass through parseBook. If its NFR-15 measurement is re-run after P4, use the post-P4 cash-rows size.

## (f) UNKNOWN - verify
- The P4 weights and budget on Node 24.11 (the floor) and on macOS. The calibration test on the CI matrix answers this. Unmeasured shapes may cover worse than 1.06.
- The exact P4 boundary figures (258846 rows, 109226 entries, 205676 entries) come from my re-implementation of the gf-arch50 count, which matches its cash figure (1546.8 against 1546.7 units, 258846 against 258840 rows) and its 1 MiB figure (1075.2) exactly. The P4 ticket's own function is the reference; tests compute sizes with it and never hard-code them.
- The heap added by the R2 and K2 passes on files of many small maps is not measured. ADR-0001 binds them to hold at most one map's keys at a time, and the P4 calibration (P2) is the guard.
- CAP-075 criterion 7 D and the QE caller scan: the outcome at each depth under K1 is for the Tech Lead to measure. My probe never ran `toJS`.
- CAP-011's code for its byte and P4 write checks.
- Which ticket first runs a book-reading command unattended, the P3 and P4 deadline: the Orchestrator's call.
- Books in the wild: none exist, so no stored file is known to be refused by P4.

## Measurements (scratch, not ticket evidence)
Setup and bounds:
- yaml 2.9.1, copied from the main checkout's node_modules into the scratchpad;
- Node 26.12.1, Linux;
- every probe ran under `timeout` (60 to 200 s) with `--max-old-space-size=4096`;
- inputs were stepped and small, except the counter runs, which only lex;
- `toJS` and `Node.toString()` were never called on a collection key;
- no scratch worktree was created, no file under the repo was written by a probe, and no background process was started.

Probes:
- dup.cjs: 43 hand cases;
- diff.cjs and diff2.cjs: 30000 random maps, for the visit-order variant and the per-map-local, smallest-offset variant, both with 0 mismatches;
- lin.cjs: 4096, 65536 and 131072 keys;
- p4.cjs, maxin.cjs and master2.cjs: the counter;
- k1.cjs and k1b.cjs: K1 lines.
