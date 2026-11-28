---
id: 20261128T085659Z-tech-lead-decision-c67c7f67
kind: decision
by: tech-lead
at: 2026-11-28T08:56:59.620Z
verified_by: 
confidence: medium
refs:
  - CAP-005
  - ADR-0002
  - CAP-006
  - CAP-007
  - CAP-017
  - src/core/model/canonical.ts
  - src/core/model/num.ts
  - memory-bank/plans/tickets/CAP-005.md
  - memory-bank/50-decisions/ADR-0002-determinism-enforcement.md
supersedes: 
seal: sha256:7fcac467853b94de04f216ab7c73dd934d4a6bff88c573fe7e7caab8a7f599ff
---

Tech Lead ruling on QE gaps 1-3 of the CAP-005 re-review (subtask cap-005-tl5, 2026-11-28). This answers QE verdict 20261128T085233Z-qe-e2e-observation-ebb41129 (PASS, with gap 1 left for a Tech Lead ruling). No `Move:` line: this is not a step 15 move. The QE PASS stands. CAP-005 is not blocked.

Read: the ticket; the step 2 plan 20261127T223221Z-tech-lead-decision-8625e084; re-plan 20261127T230047Z-tech-lead-decision-73d5457d; escalation 20261127T233540Z-tech-lead-decision-44d484e2; ADR-0002 including the gf-arch15 rule 4 escaping section and its escape-ticket consequence; `src/core/model/canonical.ts` and `num.ts` at 16a2b42.

## Measured (2026-11-28, Node v26.12.1, scratch copy of the 16a2b42 sources outside the repo, nothing in the repo edited)
- With the prototype set to null, canonicalJson gives `"{}"` for Map, Set, WeakMap, WeakSet, WeakRef, Date(5), boxed Number, Boolean, Symbol and BigInt, Promise, ArrayBuffer, SharedArrayBuffer and DataView. A Map with Object.prototype gives the same. QE's list holds, and the class is wider than QE's list. A boxed String with a null prototype throws (its own `length` is non-enumerable), so it is not in the class.
- A null-prototype Uint8Array gives `{"0":1,"1":2}`: the values are kept, but it hashes like that plain object.
- A Map with its normal prototype is still refused ("not a plain object at $").
- `Object.prototype.toString` on a null-prototype Map gives `[object Object]`. On a null-prototype Date it gives `[object Date]`. So a toString-tag check catches only the legacy brands (Date, boxed primitives). It misses Map, Set, the buffers, typed arrays, Promise and Weak*. Closing the class needs a brand check, which is a design choice.
- Gap 2 repro holds: with `Array.prototype[1]="P"`, `canonicalJson([1,,3])` gives `[1,"P",3]`.
- Gap 3 repro holds: a revoked Proxy makes formatAmount throw TypeError "Cannot perform 'IsArray' on a proxy that has been revoked".

## Gap 1 ruling: NOT a block for CAP-005. Owner: the gf-arch15 escape ticket, after an Architect ruling on the mechanism.
Stated plainly: read literally, the floor I wrote ("canonicalJson never silently drops a value") covers this case. None of my three plans carves it out. The re-plan dropped Proxies and getters, and the escalation dropped the array prototype check. A prototype-swapped built-in was named by neither. "Parsed JSON and YAML cannot produce it" is not my reason either: that was true of both earlier gap-1 blocks, and I blocked on them anyway.

The ruling rests on four other facts:
1. **It is a gap in my plan, not a miss by the engineer.** The step 2 plan itself defines the accepted object as "plain objects (prototype `Object.prototype` or `null`)". The code at 16a2b42 does exactly that (`isPlainObject`), and every R1-R6 line is met. The two earlier blocks were different. Each was data in an object's own properties, which `checkOwnKeys` exists to walk. The fix for each was exact. The second one broke an exact spec line ("indices 0..length-1 plus length"). Here the lost data sits in internal slots and is not a property at all.
2. **The fix needs design.** Which brands should be refused? Should the check be `node:util/types` (a `node:` built-in, which the gf-arch15 import boundary allows; whether the model tier may import it is a lint-tier question) or a pure-JS receiver brand check such as `Map.prototype.has.call`? Either way it is a hand-kept deny list: JS has no general test for "has internal slots", so a future built-in needs the list updated. That is a decision on the input domain of ADR-0002 rule 4, so the Architect owns it. A block now would go to a hand-off to the Architect, because both step 15 moves on CAP-005 are spent. A full Architect, engineer, gate and QE cycle would then hold CAP-006, CAP-016 and their rebases, for a defect no caller can reach.
3. **Deferring it costs no migration.** The fix only adds a refusal for objects no legitimate caller builds. The canonical bytes and the hash of every value accepted today stay the same. The gf-arch15 escape set is different: it changes bytes, and so it is ordered before the first real book. This fix needs no such ordering against CAP-007's ledger. For the same reason, the "change it before consumers bind" argument that pulled earlier gaps into CAP-005 does not apply here.
4. **The floor is not cut. It moves to a named owner with a deadline.** The floor clause stays as written for every later ticket that touches canonicalJson. This ruling names where the remaining class gets closed.

Owners and order:
- **Architect (ADR-0002 owner):** amend rule 4 so that the canonical-JSON "objects" are ordinary objects that carry no built-in internal slots, whatever their prototype. Choose the brand-check mechanism and its list. As a minimum the list covers every built-in measured above: Map, Set, WeakMap, WeakSet, WeakRef, Date, boxed Number, Boolean, Symbol and BigInt, Promise, ArrayBuffer, SharedArrayBuffer, DataView and typed arrays. FinalizationRegistry is of the same kind but was not measured. Record the deny-list residual for new built-ins. Then add this item, and gap 2 below, to the escape-ticket scope in the gf-arch15 Consequences.
- **BA/PM:** when cutting the escape ticket, add the criteria. Given each listed built-in with its prototype set to null and to Object.prototype, canonicalJson throws CanonicalJsonError at the value's path. sha256Canonical of such a value never equals sha256Canonical({}).
- **Carrier: the gf-arch15 escape ticket** (not yet cut). It already edits `canonicalJson`, depends on CAP-005 and CAP-006, and must merge before CAP-017 and before M0 exit. That deadline applies to this item too.
- **Backstop:** the CAP-007 Security/NFR review of the canonicalisation and collision class (condition (c) of re-plan 73d5457d) checks that this item has either landed or been put in the escape ticket's scope. If neither holds, that review raises it.

## Gap 2 (hole check uses `i in value`): not a block. Owner: the same escape ticket, with no Architect ruling needed.
- This is inside the existing plan floor: a hole is refused, and an inherited value must not fill it silently. The fix is one line in `src/core/model/canonical.ts`: `Object.hasOwn(value, i)` in place of `i in value`.
- Test: with `Array.prototype[1]` set, deleted again in `finally`, `canonicalJson([1,,3])` throws at `$[1]`. A second case uses `Object.prototype[1]`.
- It changes no legitimate bytes, and it needs global prototype pollution to show. It rides with gap 1 in the same file. BA/PM adds the criterion when cutting the ticket. QE's mutation check showed no current test tells the two forms apart, so the new test is the point of the change.

## Gap 3 (revoked Proxy gives TypeError in the formatters): not a block, and no ticket. Recorded as a residual of the dropped Proxy class.
- Proxies were dropped from scope by re-plan 73d5457d and again by escalation 44d484e2. A revoked Proxy still throws, so nothing is coerced or printed, and the formatter floor holds.
- Every R2 and R6 case passes as specified. The error type differs only because `Array.isArray` in `nameOf` throws on a revoked Proxy.
- Any later caller that branches on `instanceof RangeError` cannot rely on that for Proxy inputs. That caller's own plan handles it if it ever matters. This goes on the CAP-007 Security/NFR residual list, together with QE gaps 4-6 (getters that mutate during the walk, Proxy key hiding and unbounded walks, cycles), which stay dropped as before.

## One related trap for consumers (outside CAP-005, measured above)
A caller that builds a data-keyed object with `obj[dataKey] = v` loses data before canonicalJson ever sees it. `o["__proto__"] = 5` is a silent no-op, so `{b:1}` comes out. `m["__proto__"] = null` on a Map nulls its prototype, so `"{}"` comes out. canonicalJson cannot see either case. Build data-keyed maps (the ADR-0002 rule 3 exposure maps and per-currency totals) with `Object.fromEntries`, `Object.defineProperty` on `Object.create(null)`, or a Map. For the CAP-007 Security/NFR review and the plan of each consumer that builds such maps.

## Effect
- CAP-005: QE PASS stands, with no Security/NFR trigger (QE, condition (a) holds). Per QE, the Orchestrator moves In Review -> Ready for UAT. CAP-016 and CAP-006 then rebase onto 16a2b42 as planned.
- Ticket `## Tech Lead plan`: I do not edit it in this subtask. The Orchestrator may add one line pointing at this note.
- Next actions, which the Orchestrator queues: an Architect subtask for the rule 4 domain, the mechanism and the escape-ticket scope; then BA/PM cuts the escape ticket with the gap 1 and gap 2 criteria.
