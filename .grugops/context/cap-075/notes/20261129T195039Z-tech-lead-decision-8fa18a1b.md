---
id: 20261129T195039Z-tech-lead-decision-8fa18a1b
kind: decision
by: tech-lead
at: 2026-11-29T19:50:39.323Z
verified_by: 
confidence: high
refs:
  - CAP-075
  - ADR-0001
supersedes: 
seal: sha256:f7f3987c1ffc0d576d2732066446f0a857938a3b65797bce78f99f117585c3f1
---

# CAP-075 Tech Lead plan amendment (cap-075-tl2): keep a narrow catch around toJS

Amends plan 38d5c3a4 after QE note cba2f3dd (gap 1, HIGH). Branch `grugops/ticket-to-pr-CAP-075` at 0da8e12. yaml 2.9.1, Node 26.12.1, Linux. Rule: ADR-0001 row "YAML aliases (gf-arch42)". This amendment makes no structural decision.

## Correction to 38d5c3a4
My ruling "`toJS` cannot throw without an alias" was wrong. When a map key is itself a map, `toJS` turns the key into text through yaml's `stringifyKey`. That path uses more stack per nesting level than compose does. So there is a band of depths where compose succeeds (its own overflow guard, `compose/compose-node.js:36-42`, is not hit) and `toJS` throws `RangeError: Maximum call stack size exceeded`. I measured only nested values, not nested keys. I re-measured the stage that fails first, depths 10 to 1200 in steps of 5, using yaml directly:

| shape | `--jitless --stack-size=300` | `--stack-size=300` | default |
| --- | --- | --- | --- |
| `? {a: {a: …}}` (map as key) | toJS throws at 180-235, compose refuses from 240 | toJS throws at 315-475, compose from 480 | toJS throws from 970 |
| `{? {? …} : 1}` (key inside key) | toJS throws at 180-240 | toJS throws at 285-525 | not run |
| `? [[…]]` (list as key), nested map or list values | compose refuses first | compose refuses first | ok to 1200 |

- `visit` never failed before compose in any shape or engine setting. `toJS` failed only when a map was used as a key.
- At head, through `parseBook` with `--jitless` in a cold process and no warm-up, depths 600 to 800 throw. At 810 and deeper, compose refuses. Running it twice gave the same result.

## 1. The fix (T6, `src/core/model/yaml.ts`)
Replace `return { ok: true, value: doc.toJS() };` with:

```ts
  try {
    return { ok: true, value: doc.toJS() };
  } catch (err) {
    // Building values can overflow the stack where compose did not: a deeply
    // nested map used as a key is turned into text by yaml (stringifyKey).
    if (!(err instanceof RangeError)) throw err;
    return { ok: false, reason: "the file is not valid YAML" };
  }
```

- Add one sentence to the doc comment: a stack overflow while building values is refused like one while composing.
- **The reason is `the file is not valid YAML`, with no `line`.** The library maps its own nesting overflow to `RESOURCE_EXHAUSTION`. That code is not in `REASONS`, so `parseBook` already returns this text for it (yaml.ts:85, the default branch), with the line of the collection where compose stopped. So a file nested too deep gets one reason, whichever stage overflows. Only the `line` differs: compose knows where it stopped, but `toJS` does not, and the fix must not invent a line. `ParseBookResult.line` is optional, and every caller already handles its absence: config `fileFault(message, undefined)` omits `line`; readHeads and parseVersion never pass one. Do not use the old alias label or the alias reason.
- **Catch only `RangeError`, and re-throw everything else.**
  - NFR-10 asks for a refusal on bad input. A `RangeError` from `toJS` on a text that compose accepted is a resource limit reached by the input. That covers stack depth, and in theory string or array length. All of these are input faults, and refusing them is right.
  - Any other error (a `TypeError`, or a `ReferenceError` that would mean an alias got past the alias pass) is a bug in our code or in the library. Catching it would hide the bug. On `state.yaml` it would also tell the owner that the book was modified (FILE_MODIFIED) when the fault is ours.
  - Do not match on the message text: it belongs to the engine.
  - This is not the "generic catch-all" that 38d5c3a4 dropped. That stays dropped.
- **Within the rules, so no Architect line is needed.** The ADR-0001 aliases row says: "Whether the value-building step keeps a guard is the Tech Lead's call, and no test asserts the old reason". The reason is `parseBook`'s existing generic parse-failure text. ADR-0001 does not list that text, and each caller maps any `ok: false` to the code it already has. No caller code, message or `ParseBookResult` variant changes. A "(gf-arch43, correction)"-style placement note is not needed. If the Architect wants a record of it, the sentence is optional housekeeping and does not block this ticket.
- Scope: guard `toJS` only. The three `visit` passes were never the first to overflow in any measured case (coding rule 8). What is left: an overflow in `visit` in an engine state nobody has measured would still throw, as at a5ee32c.
- No other production edit. Callers are unchanged.

## 2. Is a key that is a collection the real root? PROPOSAL for the Orchestrator (not part of this fix)
A map or list used as a key is the common cause of gaps 1 and 2, and of the collection cases of gap 3. Refusing such keys refuses files that parse today. That is a rule change, so the owner decides it, and the Architect writes the ADR-0001 line. The fix in §1 stands on its own and stays even if the proposal is approved, because NFR-10 needs a guard whatever the key rule is.

What I measured (yaml 2.9.1):
- Gap 1: only a map used as a key overflows in `toJS`. With collection keys refused in a `visit` pass before `toJS`, `stringifyKey` never sees a collection.
- Gap 2: yaml prints the stderr warning (`process.emitWarning`) only when it stringifies a collection key.
- Gap 3 is only partly about collection keys. `[a]: 1` with `[a]: 2` is a collection case. `1: a` with `"1": b`, and `~: a` with `""`: b, are scalar keys that only become equal once `toJS` turns them into text (number 1 and string "1" both become "1"; null becomes "").

So refusing only non-scalar keys closes gaps 1 and 2 and the collection part of gap 3, but not the scalar collisions. The options for the owner:
- **K1:** a `visit` pass that refuses any map key that is a map or a list. Fixed reason, for example `a map key is a list or map`, at the key's line. Closes gaps 1 and 2 at the source, and gap 3 for collections.
- **K2 (recommended):** K1, plus refusing two keys in one map that are equal once turned into text, with the existing reason `a key appears twice in one map` at the second key's line. Closes gaps 1 to 3. The values of accepted files do not change.
- **K3 (not recommended):** turn on yaml's `stringKeys: true` option. It refuses collection keys (`NON_STRING_KEY`) and catches `1` against `"1"`. But it changes the value of files that parse today: `~:` becomes `"~"` instead of `""`, `null:` becomes `"null"`, and `0x10` and `1e2` keep their text. It also accepts `1.0: a` with `1: b`, which is refused today as a duplicate key.
- Who is affected: only hand-made files. The core writes every key as a double-quoted string (`defaultStringType: QUOTE_DOUBLE`), so no file the core wrote is refused under K1 or K2.
- Pass order, for the Architect: the key pass goes after the alias pass, so every reason ruled today keeps its order.
- Route: Orchestrator to the Architect (an ADR-0001 line) and the owner. K2 then becomes a separate hardening ticket, next to the ticket that already carries gap 2.

## 3. Red-first test (T7, new file `test/core/model/yaml-tojs-overflow.test.ts`; no existing test edited)
I ran a prototype in a scratch copy of 0da8e12 (`tl75/head` in the scratchpad). At head, the three red cases fail and the guard passes. With the §1 fix they are green, and `test/core/model` plus the book alias and versions tests pass, 492 of 493. The one failure was my own prototype's exact match on readHeads: it left out the error's `hint`. Use the per-field assertions shown below.
Use `vi.spyOn(Document.prototype, "toJS")`, with `Document` imported from `"yaml"`. It is the same module instance that `yaml.ts` uses, and this was checked. Call `vi.restoreAllMocks()` in `afterEach`.
- **A (red):** Given toJS is mocked to throw `new RangeError("Maximum call stack size exceeded")`, When `parseBook("a: 1\n")`, Then the result `toEqual({ok: false, reason: "the file is not valid YAML"})` (no `line` key), and the spy was called once.
- **B (guard, green at head; it pins "do not hide bugs"):** Given toJS is mocked to throw `new TypeError("boom")`, When `parseBook("a: 1\n")`, Then it throws a `TypeError`. Declare in the PR that B is not a red test.
- **C (red, caller):** Given a book made by `makeBook()` and a byte `snapshot`, and then (after `makeBook`) toJS mocked to throw a RangeError, When `readHeads(root)`, Then `ok` is false with exactly 1 error: `code` `FILE_MODIFIED`, `file` `.capdesk/state.yaml`, `message` `the heads file is not valid YAML`, and no `field` and no `line` (use `Object.hasOwn`, the per-field style of `test/core/book/alias-refusal.test.ts:71`). After restoring the mocks, the snapshot is unchanged.
- **D (red, real input, no mocks; recommended):** `spawnSync(process.execPath, ["--jitless", "--stack-size=300", "--no-warnings", "--input-type=module", "-e", script])`. The script imports `dist/core/model/yaml.js`, which `test/helpers/build-dist.ts` builds before every run, as `test/cli/contract.test.ts` relies on. For each depth d from 100 to 400 in steps of 5, it parses `"? " + "{a: ".repeat(d) + "z" + "}".repeat(d) + "\n: z\n"` (no `&` or `*`). It records `ok`, `refused:<reason>` or `threw:<name>`, and prints JSON. Then: exit status 0; the list contains `ok` and `refused:the file is not valid YAML` (proof that the scan crossed the compose limit); and the `threw:` entries `toEqual([])`. At head, 12 depths threw (on this host the band is about 180 to 235). `--jitless` removes the JIT dependence, and the explicit stack size removes the dependence on the platform default. Give the test a 30 s timeout (the QE gate ran at a load average of about 19). On another Node version the band may move, and the 100-400 scan absorbs that. If a Node version has no band at all, D passes at head too, and A and C still give the red first.
- Order: commit T7 failing (A, C and D red; B green), then T6. T5 gate as in 38d5c3a4, with the skip count unchanged at 0.

## 4. Changes to the criteria (for BA/PM, through the Orchestrator)
- Add **C7 (no throw on nesting):** "`parseBook` returns a result and does not throw when a file nests too deep, whether the overflow happens while composing or while building values. Building values gives `{ok: false, reason: "the file is not valid YAML"}` with no `line`. Each caller maps it to its existing code: `CONFIG_INVALID` for config.yaml (no `line`), one `FILE_MODIFIED` for state.yaml, and one `FILE_MODIFIED` for a stored version. Any other error from building values is not caught." Red first: A, C and D.
- Do not write "never throws on any text input" as a criterion. Nobody can verify it for every input, and it would require the catch-all this plan rejects.
- Replace the "Dead code" scope bullet (line 50) and the ticket's `## Tech Lead plan` ruling. The condition "unless the Tech Lead shows that `toJS` can still throw without an alias" is now met. The catch stays, narrowed to `RangeError`, with the reason above. No test asserts the old alias label.
- Add to NFR-10 (ticket line 117): a file nested too deep gives exactly 1 refusal, not an exception.

## Re-score (the whole ticket, with T6 and T7)
- F1 = 2: 6 files (`yaml.ts`, `yaml.test.ts`, the 3 dev test files from 38d5c3a4, and the new `yaml-tojs-overflow.test.ts`). It was 1.
- F2 = 0: exact change, reason and G/W/T are given above.
- F3 = 2: unchanged. Security (NFR-10, NFR-14), test integrity, and the shared parse contract.
- F4 = 0: the spy and child-process patterns already exist (`test/cli/contract.test.ts`, the writer tests).
- F5 = 1: new unit tests in one layer.
- F6 = 2: unchanged. The shared `parseBook` contract.
- **Sum 7 (it was 6). Level: mid.** Unchanged by rules 5 and 7. Adapter: `grugops-software-engineer-mid`. Work on the same branch, on top of 0da8e12. The QE's two test files stay unedited.

## Security/NFR review addendum
The reviewer also confirms three things:
- the catch covers only `toJS` and only `RangeError`;
- its reason is fixed text with no `line` and no file text;
- B pins that other errors propagate.
