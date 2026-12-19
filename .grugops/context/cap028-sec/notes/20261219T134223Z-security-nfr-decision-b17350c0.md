---
id: 20261219T134223Z-security-nfr-decision-b17350c0
kind: decision
by: security-nfr
at: 2026-12-19T13:42:23.880Z
verified_by: 
confidence: high
refs:
  - CAP-028
  - 5dba5379d59359d2683922429033c6d7b447145f
  - 563cb765
  - b08acf5c
  - cd250c6c
  - ADR-0032
  - ADR-0008
  - NFR-01
  - NFR-07
  - NFR-14
  - NFR-15
  - CAP-033
supersedes: 
seal: sha256:605b430b5eb9e754c2308b08e162e4dc5fd275bf37be9b53a0ef9bc63fa74289
---

CAP-028 Security/NFR review (cap028-sec): **PASS_WITH_RISKS**

Commit: 5dba5379d59359d2683922429033c6d7b447145f (`git diff 836023dc..5dba5379`), read only. No required fix. 3 LOW risks, 2 INFO. Every probe used synthetic books in my scratch folder, Node 26.15.1.

## Required fixes
None.

## Risks to accept (each needs a named owner; none is named yet)
- **S28-1, LOW. A changed charter can reach a printed pack, and the pack text does not say so.** I changed `.capdesk/kit/charter.md` and its hash in `.capdesk/install.json`. `context desk-lead` without `--run` exited 0 with the changed charter. The only sign was the `OUT_OF_BAND_PENDING` warning, which is outside the pack text. A `strategy.md` edit that is not adopted behaves the same way (documented).
  - What limits it: it needs write access to the book. `context --run` refuses both (`FILE_MODIFIED` on `install.json`, `OWNER_EDIT` on `strategy.md`), and `ledger adopt` refuses the record. Changing the charter alone is refused also without `--run`.
  - Same class as CAP-030 note 386fd2cb R4, as CAP-046's note 069391a7 cites it.
- **S28-2, LOW. An instruction inside owner text still reaches the role.** The fence stops forged structure, not persuasion. The control is text: the charter ("Untrusted input", "The owner's strategy text") and both role files say such a line is not followed. Whether a model obeys that was not tested here; NFR-14 gives it to the agent evaluation (design section 15).
- **S28-3, LOW, availability. One long unknown takes the inbox counts with it.** With 1 unknown whose reason was 12000 characters, the whole `inbox` section was left out, both counts included. It is listed under `## Omitted` with its `show` call, so it is not silent. The 10-unknown limit (choice 3) covers many rows, not one long row. Today only `instruments set` writes unknowns, with a fixed reason.

## INFO
- **S28-4. Condition for CAP-033, which will write the digest and profile.** The pack reads them up to 16777216 bytes; criterion 10 measured 1048576. If CAP-033 accepts more than 1048576 bytes, criterion 10 must be measured again. A 16 MiB profile of U+0001 gave a 64 MiB section from `show`, in 6.3 s under a 4096 MiB heap.
- **S28-5. Cost.** `show` has no output limit, by design (cd250c6c S26-6).

## NFR-14: can owner text forge something, or get the pack refused?
No case found.
- **Fuzz:** 720 packs, one field at a time (digest, profile, `strategy.md`, a sleeve id, and an unknown's `subject`, `field`, `reason`, `raised_in`, each with 1 and 11 unknowns). Values mixed fences, markers, headings, pipes, backslashes, CR, controls, bidi, blanks and tag characters. 0 refused, 0 raw escape-set members, and 0 with other structure lines or table cells among the packs with nothing omitted.
- **Second parser:** 500 more packs with every one of those fields hostile at once, except the sleeve id, read with markdown-it-py 3.0.0. Headings, HTML blocks, fences, links, rows and list items were the same in every pack of a role.
- **Not fuzzed by me:** the kit files, a vehicle's instrument and report names. `packs-hostile.test.ts` covers the first two with 12 values (read, not rerun by me). A report name has a fixed form.
- **Refusals that are correct:** a lone surrogate, a custom tag or an alias in `unknowns.yaml` is one `FILE_MODIFIED`. Texts of 1 MiB (backticks, backtick pairs, LF, fence lines, U+0001) all gave a pack in under 1 s, with the long text listed as omitted.

## The seven `show` kinds
- 17 malformed or foreign records (`../../.git/config`, LF, U+202E, `.md`, another kind's argument, 33 digits, `__proto__`, a 200000-character argument): all exit 2 with `REF_MALFORMED`, `REF_KIND_UNKNOWN` or `REF_NOT_FOUND`. The text-mode error did not repeat the record; `--json` returns it in `data.record`.
- Links to files outside the book, in place of `strategy.md`, a digest, a profile, `unknowns.yaml`, `reports/`, `reports/profile/`, the kit charter and the kit folder: every pack refused with `FILE_MODIFIED` or `FILE_MISSING`, and the outside text never appeared. `show` of a digest or profile record did not give it either.
- A broken ledger without `--run`: the fixed lines, with the warning.

## Disclosure and the privacy text (E-028-1)
The text is right for these two packs. Desk Lead: digest, profile, open unknowns, two counts. Strategist: strategy, policy, profile. All are named in the new paragraph. The rest is kit text, fixed text and front matter (ids, dates, versions). No section has a field for account ids or position rows; owner text can hold an account number if the owner wrote one. The only unknowns writer in `src/` is `instruments set`, with instrument ids. QE/E2E still rules on the E-line.

## NFR-15: the margin
**Acceptable.** 1616 MiB maxRSS does not mean the heap is full: maxRSS counts memory outside the old-space limit, and V8 uses the room it is given. I measured the margin on a smaller copy of case (f)'s book, with the files, the manifest and the limit scaled together, because the routing allows light work only. `context desk-lead --run`, the largest case:

| Size | Passes at | Aborts at |
|---|---|---|
| 1/4 | 384, 352, 320 MiB (maxRSS 513, 469, 445) | 288 MiB |
| 1/2 | 768, 704, 640 MiB (maxRSS 879, 794, 758) | 576 MiB |

Both sizes pass at 5/6 of the limit and abort at 3/4. So the headroom is about 17 to 25 per cent, as in NFR-15's own text. At full size that points to a pass near 1280 MiB and an abort near 1152 MiB: an inference, not a measurement. The engineer's full-size runs (bbe714ab) had no abort. A later builder that keeps more in memory than the Desk Lead needs its own measurement.

## Tests and ASVS L1
- Run by me at 5dba5379: 8 light files (both roles, kit, show, kit-copy, texts, roles, privacy), 82 of 82 passed.
- No change to `package.json`, the lockfile or `vitest.config.ts`.
- Input validation, output encoding, file paths and error text: evidence above. Web, session, login and HTTP rows do not apply to a local CLI.

## Not checked
- `render-heap.test.ts` on 5dba5379: the batch gate must show no heap abort. One there is an NFR-15 finding and reopens this verdict.
- The full suite, coverage, macOS, other Node versions, and a swap of a parent folder during a read (accepted residual, ADR-0004).
- **Compliance:** `compliance_regime` is empty and the data is synthetic, but these packs carry personal and financial text, which my role file names as a trigger for the Compliance Officer. No such review was done here. The Orchestrator decides, as for CAP-046.
