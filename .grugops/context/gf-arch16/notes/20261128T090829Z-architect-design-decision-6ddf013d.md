---
id: 20261128T090829Z-architect-design-decision-6ddf013d
kind: decision
by: architect-design
at: 2026-11-28T09:08:29.533Z
verified_by: 
confidence: high
refs:
  - ADR-0002
  - CAP-005
  - ADR-0001
  - ADR-0016
  - CAP-007
  - CAP-017
  - CAP-023
  - CAP-006
  - memory-bank/50-decisions/ADR-0002-determinism-enforcement.md
  - src/core/model/canonical.ts
  - eslint.config.js
supersedes: 
seal: sha256:25a456eb859e7fa2e2babd76301d1967a36641e3ec5994f3b517a5710248b5ec
---

Architect/Design, gf-arch16: the ADR-0002 rule 4 object domain (CAP-005 QE gaps 1 and 2), the `node:util` posture in `src/core`, and the `__proto__` trap. This answers Tech Lead ruling 20261128T085659Z-tech-lead-decision-c67c7f67 (context cap-005). ADR-0002 is amended in place and marked (gf-arch16), in Status, rules 2, 3 and 4, Alternatives, Consequences and Rollback. The code read is `src/core/model/canonical.ts` at 16a2b42, through `git show` only, with no checkout.

## Ruling
1. **Domain (rule 4).** A canonical-JSON object is an ordinary object whose whole value is its own enumerable string-keyed properties. Its prototype is Object.prototype or null, as before, and it carries no built-in internal state, whatever its prototype. A built-in with a swapped prototype is refused with CanonicalJsonError at its path. It is never written as "{}" or as its index properties. An array is still any Array exotic object, and each element 0..length-1 must be an OWN property.
2. **Mechanism.** A fixed deny list in canonical.ts:
   - 13 rows from `node:util/types`: isMap, isSet, isWeakMap, isWeakSet, isDate, isBoxedPrimitive, isPromise, isArrayBuffer, isSharedArrayBuffer, isArrayBufferView (DataView and every typed array), isGeneratorObject, isMapIterator and isSetIterator;
   - two receiver probes for the brands util/types lacks: WeakRef.prototype.deref, and FinalizationRegistry.prototype.unregister with a fresh {} token. Both methods are read at module load, and "no throw" means the brand.

   Order in the object branch:
   1. the unchanged prototype check, with its unchanged "not a plain object" reason;
   2. the util/types rows;
   3. checkOwnKeys;
   4. the probes, only when the object has no own keys.

   The reason names the brand. Tests assert the class and the path, not the wording.
3. **Gap 2.** The hole check is `Object.hasOwn(value, i)`, replacing `i in value`.
4. **Rule 2.** `node:util` and bare `util` join the tier (a) banned modules (coreImportsBase), and `node:util/types` stays allowed. util.debuglog reads NODE_DEBUG and util.styleText reads NO_COLOR, NODE_DISABLE_COLORS and FORCE_COLOR, which are rule 1 routes past the process.env ban.
5. **Rule 3, the `__proto__` trap.** Build data-keyed objects in a Map converted with Object.fromEntries, or on Object.create(null). Never use obj[key] = v or Object.assign on an Object.prototype object. Never read or test a data key there with obj[key], ??, truthiness or `in`; test membership with Map.has or Object.hasOwn. Never write m[key] = v on a Map. Spread, computed literal keys, fromEntries and JSON.parse are safe. CAP-023 is the first known consumer. Each consumer plan says how it builds its maps, and the CAP-007 Security/NFR review checks the rule.
6. **Landing.** All of this goes into the gf-arch15 escape ticket (ADR-0002 Consequences, gf-arch16 sub-bullet), together with the criteria BA/PM words. The ticket's order is unchanged: it depends on CAP-005 and CAP-006, and merges before CAP-017 and before M0 exit. Size stays S. CAP-005 does not change, and its QE PASS stands. The backstop is the CAP-007 Security/NFR review (re-plan 73d5457d condition (c)).

## Bytes
Every value that stays accepted keeps its exact bytes and hash. The new refusals hit only listed-brand objects whose prototype was swapped, and arrays whose hole was filled by inheritance. Two of those gave output other than "{}" at 16a2b42 and are refused now: a swapped typed array ({"0":1,"1":2}) and a filled hole ([1,"P",3]). No parser and no M0 code builds either, and no real book exists. The following match no row and keep their bytes (measured): a literal, Object.create(null) with properties, JSON.parse('{"__proto__":1,"b":2}'), an Object.groupBy result, RegExp groups, and a frozen object.

## Measured (Node v26.12.1, Linux, 2026-11-28; scratch copies outside the repo, nothing in the repo run or edited)
- Swapped to null and to Object.prototype, each of these gives "{}": Map, Set, WeakMap, WeakSet, WeakRef, FinalizationRegistry, Date, boxed Number, Boolean, Symbol and BigInt, Promise, ArrayBuffer, SharedArrayBuffer, DataView, sync and async generators, and Map and Set iterators. Uint8Array and Float16Array give their index properties. Each one matched its row or probe.
- Already refused by checkOwnKeys, so not rows: RegExp (lastIndex), Error (stack), arguments (length) and a module namespace object. A boxed String was refused for its length, and isBoxedPrimitive now catches it first.
- Cost over 10^6 plain objects: the 13 util/types rows took 113 ms, against 50 ms for Object.keys plus sort. The two throwing probes took 3.1 s, which is why they are gated.
- ESLint 10.16.0 Linter.verify: a `paths` ban on node:util and util flags `node:util` and `util` imports and not `node:util/types`.
- NODE_DEBUG makes debuglog write. The Node v24 docs list util/types as exposed in v15.3.0, and every predicate used as v10.x or older. A run on the 24.11.0 floor is UNKNOWN - verify; the CI matrix proves it.
- gap 2: [1,,3] gives [1,"P",3] with Array.prototype[1], and the same with Object.prototype[1]. Object.hasOwn([1,,3],1) is false.
- `__proto__`: o["__proto__"]=5 on {} gives {"b":1}. On Object.create(null) it gives {"__proto__":5,"b":1}. fromEntries and a computed literal keep the key. A t[k] ?? 0 accumulate on k="constructor" stores "function Object() { [native code] }2".

## Residual (owner architect-design; rated by the CAP-007 Security/NFR review together with the gap 3 residuals)
The list is hand-kept. With a swapped prototype, these still give "{}" (measured):
- Array, String and RegExp-string iterators, and iterator helpers;
- DisposableStack;
- Temporal and Intl objects (banned globals in src/core);
- private-field state, from a user class or a Node class such as URL;
- a Proxy over a swapped built-in (proxies stay out of scope);
- a WeakRef or FinalizationRegistry that also has own properties;
- a V8 external value, which only native add-ons create.

A new slot-holding built-in needs a new row, by amendment.

## Rejected
- an Object.prototype.toString tag check (it catches legacy brands only);
- pure-JS probes for every brand (throw cost, side effects on Promise.then and iterator next, and a false negative from DataView on a detached buffer);
- structuredClone and compare;
- isProxy (out of scope, and it refuses Proxies that are accepted today);
- brand rows before the prototype check;
- a domain by contract only;
- all of node:util allowed.

## Open
No owner question. The ruling changes no owner decision and no accepted bytes. BA/PM folds the criteria into the escape ticket when cutting it.
