---
id: 20261219T134528Z-architect-design-decision-4f011f1b
kind: decision
by: architect-design
at: 2026-12-19T13:45:28.312Z
verified_by: 
confidence: high
refs:
  - CAP-028
  - ADR-0008
  - ADR-0026
  - ADR-0028
  - CAP-173
  - CAP-027
  - CAP-043
  - FR-05
  - NFR-07
  - 607b6b6f
  - 1f190511
  - e97ec4d9
  - 1fe0c0a3
  - 7881bebb
  - b17350c0
supersedes: 
seal: sha256:00e22090447bafcb87a9ff12ad4f2b2a962d0449a11ae65a676851ef1c2937a2
---

arch028: the Desk Lead's inbox counts. Recommendation plus a draft for the owner. No ADR, ticket, code or test was changed.

## Recommendation
**Yes, the Desk Lead should always see both counts.** Do it by order, not by budget:
1. The `inbox` section holds only the two counts (or the fixed lines for a missing head), never a list.
2. It is filled first among the non-required sections, before the digest.
3. The table of unknowns is always its own section, `open-unknowns`, whenever there is at least 1. The limit of 10 goes away.

Budget stays 12288 for now. CAP-028 merges as it is; this is a small ticket after it.

**Why.** The inbox is what the role's bar rests on (design 6.3: the owner never has to ask "so what do I need to do?"). The counts take 160 to 230 bytes, so there is no size reason to lose them. The list can be long, and `capdesk show` fetches it.

## Measured
The built engine and Desk Lead builder of CAP-028 (5dba5379), with variants of the builder in scratch. Synthetic texts, real charter, digest and profile of equal size, 1000 to 6000 bytes in steps of 50. "Today" agrees with QE's table (7881bebb) at the sizes both measured.

| Variant | Counts lost, 2 unknowns | Counts lost, 10 unknowns | One 12000-character reason (S28-3), texts of 2500 |
|---|---|---|---|
| Today | 2450-2600, 4950-5350 | 1950-2600, 4000-5350 | lost |
| Budget 16384 | 4500-4650 | 4000-4650 | lost |
| Whole inbox before the digest, limit of 10 kept | never | never | lost |
| List split off, order as today | 2600, 5200-5350 | 2600, 5200-5350 | kept |
| **Recommended (split and first)** | never | never | kept |

Worst case for the recommended one: charter at its 6144-byte cap, digest and profile of 50000 bytes, 99999 unknowns. The counts are there, with and without heads; the pack is 7807 bytes and the `## Omitted` list 417 of 1024. The required sections plus the reserve are then 8249 of 12288 bytes, so about 4000 are free for a section of at most 230.

**What it costs the reader.** The other sections get about that much less room:
- The profile is omitted from 2600 bytes each, today from 2650.
- With 2 unknowns the list is omitted at 2350-2550, where today the whole inbox goes at 2450-2600. The count and the `show` line stay.

## Rejected
- **A larger budget (16 KiB).** It moves the gap and does not close it, and S28-3 stays open. It also costs up to 4 KiB (about 1000 tokens) in each Desk Lead pack, and edits `desk-lead.md`, the ADR-0028 value table, CAP-028 criterion 1, the adapter golden file and several pinned tests. It remains the right remedy if real texts push out the **profile**; see "Open".
- **The whole inbox before the digest.** Up to 10 rows then push the profile out (from 1950 bytes each), and one long reason still takes the counts.
- **The counts in a required section.** Never omitted by construction, but a required part that needs a head refuses the pack. Tried on a book with no heads: `POLICY_HEAD_NONE` and `POSITIONS_HEAD_NONE`. That breaks CAP-028 criterion 4 and the ADR-0026 rule, so it needs an engine change and a second ADR amendment for the same result.
- **Leave it.** No criterion fails and the omission is listed. But it happens at the sizes ADR-0028 plans, with 2 unknowns, and the example book already has 3.

## What it touches
- **Roles:** the Desk Lead only. `shared.ts`, the engine, the record kinds and the kit do not change.
- **CAP-173:** nothing. It reuses `shared.ts`, not the inbox. Its kit edit already gives the Desk Lead the `capdesk show` step (on its branch), which the omitted list relies on.
- **CAP-027:** nothing.
- **CAP-028:** nothing now. The new ticket restates its criterion 2: the inbox shows the counts 2 and 1, and `open-unknowns` lists exactly those 2.
- **CAP-179:** may edit the same heavy file. By reading, the `render-heap` case (f) asserts stay true: the inbox is placed and the list omitted, as now.

**New ticket, XS, for BA/PM to cut:**
- `src/core/context/roles/desk-lead.ts`: a few lines, and the constant goes.
- `docs/commands.md`: the section order, and the inbox bullet.
- The golden files that change: `desk-lead-example` for certain; `desk-lead-fresh` because the section moves.
- `packs-desk-lead.test.ts` (criterion 2 and the 0/1/10/11 cases), and the case names in `packs-hostile.test.ts`. These are E-lines for QE.
- One new test: charter at 6144 bytes, digest and profile over the budget, an unknown with a 12000-character reason; both counts are in the pack, with and without heads.

## When
**Not a blocker for CAP-028 or CAP-173, and no M0 criterion depends on it.** I advise landing it after CAP-028 and before the M0 acceptance run (CAP-043). A status run right after setup is the first to have a digest, a profile and unknowns together. It is also cheapest before a real book holds stored packs: `show` gives `REF_NOT_FOUND` for an inbox record from before the change.

## Draft for ADR-0008 (needs the owner's yes: it changes the accepted fill order)
Status: "Amended <date>, owner-signed (arch028). Fill step 3 gains one exception: the Desk Lead's inbox counts are filled before the digest. Budgets and the other steps are unchanged."

Fill step 3, added after "Standing: strategy digest, then owner profile.":
> One exception: the Desk Lead's `inbox` section comes before them. It holds only the two inbox counts, or the fixed line of each missing head, and never a list, so its size is bounded. The open unknowns are their own section, `open-unknowns`, in step 4. A test checks that the counts are in the pack with the charter at its ADR-0028 cap and every other section over the budget.

ADR-0026 needs no edit: the inbox stays non-required, so its missing-head rule holds as written.

## Question for the owner
**When your strategy digest and profile are long, should the Desk Lead still always see how many open unknowns and unvalued holdings there are?** Recommended: yes. The two counts then come before the digest in its pack, which takes at most 230 bytes of room. The list of unknowns is left out first when space is short, and the Desk Lead can fetch it. On a no, nothing changes: the counts can be missing from a pack, which then lists the inbox as left out.

## Open
- The real sizes of a digest and a profile are `UNKNOWN - verify`: nothing on `main` writes them yet. Record the Desk Lead pack's size and its omitted list in the CAP-043 runs. If the profile is omitted there, raise the budget. ADR-0008 allows that without a new ADR. At 14336 bytes everything fits up to 3350 bytes each with 2 unknowns; at 16384, up to 4350; at 12288, up to 2300.
- Not run: the test suite with the change, and any heavy file.
