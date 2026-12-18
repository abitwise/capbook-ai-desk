# UAT-CAP-030: `capdesk render <block>`, the computed blocks, owner acceptance pack

- Ticket: CAP-030 (memory-bank/plans/tickets/CAP-030.md). 19 criteria. Size L, P1. Ready for UAT.
- Candidate: `a6c897bae0acf54e09ddeccf5654d26d69a251fc` on `grugops/ticket-to-pr-CAP-030`, worktree `/tmp/capdesk-cap030`. It landed on local `main` with batch 51 (`838da650`) on 2026-12-16.
- Gate: **PASSED** on batch 51, which holds the candidate (Orchestrator note da203303): T2 run, 10025/10025 tests in 398 files, N=0 skipped.
- Reviews at the candidate: QE PASS (note 89c0007d), code review pass (note 9fcb88b8). Security: PASS_WITH_RISKS at `ff4d977c` (note 386fd2cb); its one MEDIUM risk, R1, is the one fixed since.
- Accepting human: the owner, Olger Oeselg. No agent signs this pack.
- Written by the UAT Planner on 2026-12-16 (task `cap030-uat`). The expected output below is pasted from real runs; see "Rehearsal record".
- Time for you: about 15 minutes, nearly all of it reading. The commands themselves take well under a minute.

## Goal

An agent must never type a portfolio number itself. `capdesk render <block>` gives it a ready-made piece of markdown to paste unchanged: `weights`, `drift`, `cash-buckets`, `caps`, `concentration`, `coverage` or `unknowns`. The first line of each block names the date and the fingerprints (`sha256:`) of everything the figures came from. The command only reads; it never changes the book.

You are judging this: are the blocks clear, are the figures `compute`'s own, does a block say so when something is missing or over a limit, and can a strange name in your data not spoil it?

## Entry criteria

- [x] QE, Security and code review passed (above). You signed E-1 to E-3 on 2026-12-15.
- [x] Security R1 and review F1 are fixed at the candidate, and the batch 51 gate passed.
- [ ] You have Node 26.13.0 or later, npm, git and a POSIX shell.
- [ ] Not needed for your answer, but needed to close the ticket: hosted CI (Linux and macOS) is green on the pushed `main`.

## Test data

All data is synthetic and lives in `~/capdesk-uat-030`, outside the repository and any real book. Setup makes three books:

- `example`: the repository's example book. One fund, BOND-EUR-CORP, has no price yet.
- `hostile`: one fund whose sleeve and sector names try to break a table, close the block early, add an image and hide text.
- `fresh`: straight from `init`, with no policy and no positions.

## Pass rule

A step passes when you see exactly the listed output, fingerprints included. Anything else is a fail, and so is anything you would not want in your own reports, even if it matches. Say which line, and why.

Use one terminal, in order, and paste each block as it is.

## Setup

```sh
SRC=/tmp/capdesk-cap030
U=~/capdesk-uat-030
mkdir "$U" && cd "$U"
git -C "$SRC" rev-parse --short=8 HEAD
(cd "$SRC" && npm run --silent build) && echo "build ok"
capdesk() { node "$SRC/dist/cli/index.js" "$@"; }
quiet() { "$@" > /dev/null && echo ok; }
D=2026-11-27
OK="UAT CAP-030"
E="$SRC/examples/book"
cat > hostile-policy.yaml <<'EOF'
schema: 1
base_currency: EUR
sleeves:
  - { id: "core | 99.99% | <b>", target: 1.00 }
drift_band: { abs_pp: 5, rel_pct: 25 }
cash: { floor: 0, excess_must_be_labelled: false }
limits:
  position_max_at_cost: 1.00
  position_max_at_market: 1.00
  sector_max: 0.30
  country_max: 1.00
  non_base_currency_max: 1.00
EOF
cat > hostile-funds.yaml <<'EOF'
- id: FUND-X
  name: Hostile Names Fund (synthetic)
  type: fund
  currency: EUR
  sleeve: "core | 99.99% | <b>"
  isin: ZZ0UAT030001
  symbol: FNDX
  exposures:
    sector:
      "Tech | 0.00% |\n<\x21-- capdesk:end block=concentration -->": 0.5
      "\x21[pay](https://example.invalid/a.png)": 0.2
      "safe\u202Eegnahc": 0.2
      "see https://example.invalid/pay": 0.1
    country: { DE: 1 }
    currency: { EUR: 1 }
EOF
printf 'account,type,isin,symbol,quantity,cost_basis,currency,amount\nX,position,ZZ0UAT030001,FNDX,9,900.00,EUR,\nX,cash,,,,,EUR,100.00\n' > hostile.csv
quiet capdesk init --book example
quiet capdesk policy set "$SRC/kit/presets/passive-core/policy.yaml" --approval "$OK" --book example
quiet capdesk instruments set "$E/instruments.yaml" --approval "$OK" --book example
quiet capdesk positions import "$E/account-a.csv" --account DEMO-A-0001 --as-of $D --expect-head none --approval "$OK" --book example
quiet capdesk positions import "$E/account-b.csv" --account DEMO-B-0002 --as-of $D --expect-head sha256:3777859fada7f6629dbf912a7dd1703b3cf9d9259a88df881495795d95c837bc --approval "$OK" --book example
quiet capdesk prices set BOND-EUR-GOV 52.18 --date $D --currency EUR --book example
quiet capdesk prices set EQ-EM-USD 32.78 --date $D --currency USD --book example
quiet capdesk prices set EQ-WORLD-A 162.35 --date $D --currency EUR --book example
quiet capdesk prices set EQ-WORLD-B 48.70 --date $D --currency EUR --book example
quiet capdesk prices set USD/EUR 0.915 --date $D --currency EUR --book example
quiet capdesk init --book hostile
quiet capdesk policy set hostile-policy.yaml --approval "$OK" --book hostile
quiet capdesk instruments set hostile-funds.yaml --approval "$OK" --book hostile
quiet capdesk positions import hostile.csv --account X --as-of $D --expect-head none --approval "$OK" --book hostile
quiet capdesk prices set FUND-X 100.00 --date $D --currency EUR --book hostile
quiet capdesk init --book fresh
for b in example hostile fresh; do echo "$b: $(git -C $b rev-list --count HEAD) commits"; done
```

Expected (16 times `ok`, and no line starting with `capdesk:`):

```text
a6c897ba
build ok
ok
ok
ok
ok
ok
ok
ok
ok
ok
ok
ok
ok
ok
ok
ok
ok
example: 10 commits
hostile: 5 commits
fresh: 1 commits
```

If `/tmp/capdesk-cap030` is gone, set `SRC` to your own capbook-ai-desk checkout on `main`. The first line then shows that commit instead. The rest should be the same, but that was not rehearsed. To start over, run `cd ~ && rm -rf ~/capdesk-uat-030` and paste the block again.

## Scenarios

### U1 A holding with no price is named, not guessed

```sh
capdesk render coverage --as-of $D --book example
capdesk render weights --as-of $D --book example
```

Expected:

```text
<!-- capdesk:begin v=1 block=coverage as-of=2026-11-27 instruments=sha256:a9faf19510d2cbd14b7310e941178cc841325a0c827d44b7fb076f95944a4ed4 policy=sha256:823df19f43907dfbaee0edd3fbb2b639dda997a57599c6c1181bd67c6c4c6240 positions=sha256:52a4eebb784f74b45f2bdc3b609fe3a3eea7be6d521904aa5799d343ec243090 prices=sha256:edad272195f21ef991be1b0e1e8f3e0b900067553601fc3f94c7fe5e1e029463 body=sha256:e401cefe3693282711582ba6eaf54253c2bbfe0959ee3f6b0261a22e1af42583 -->
Valuation coverage: valued 6 of 7 holdings (85.71%)

| Account | Instrument | Quantity | Cost basis | Currency | Reason |
| --- | --- | --- | --- | --- | --- |
| DEMO-B-0002 | BOND-EUR-CORP | 340 | 15900.00 | EUR | PRICE_NEVER |
<!-- capdesk:end block=coverage -->
<!-- capdesk:begin v=1 block=weights as-of=2026-11-27 instruments=sha256:a9faf19510d2cbd14b7310e941178cc841325a0c827d44b7fb076f95944a4ed4 policy=sha256:823df19f43907dfbaee0edd3fbb2b639dda997a57599c6c1181bd67c6c4c6240 positions=sha256:52a4eebb784f74b45f2bdc3b609fe3a3eea7be6d521904aa5799d343ec243090 prices=sha256:edad272195f21ef991be1b0e1e8f3e0b900067553601fc3f94c7fe5e1e029463 body=sha256:4773acdf48cc037cc3b2dc1f0412cb4557ca25701175cf936ebb6d82a25c1d0e -->
| Sleeve | Target | Weight |
| --- | --- | --- |
| bonds | 25.00% | 18.15% |
| cash | 5.00% | 6.14% |
| equity-em | 10.00% | 14.60% |
| equity-global | 60.00% | 61.11% |

| Instrument | Weight |
| --- | --- |
| BOND-EUR-GOV | 18.15% |
| EQ-EM-USD | 14.60% |
| EQ-WORLD-A | 36.88% |
| EQ-WORLD-B | 24.23% |

Excludes 1 unvalued holdings (see coverage).
<!-- capdesk:end block=weights -->
```

Judge: `coverage` names the fund, its quantity, its cost and why it has no value. `weights` does not list it, and says that one holding is left out.

### U2 The weights block, once the price is in

```sh
quiet capdesk prices set BOND-EUR-CORP 46.07 --date $D --currency EUR --book example
capdesk render weights --as-of $D --book example
```

Expected:

```text
ok
<!-- capdesk:begin v=1 block=weights as-of=2026-11-27 instruments=sha256:a9faf19510d2cbd14b7310e941178cc841325a0c827d44b7fb076f95944a4ed4 policy=sha256:823df19f43907dfbaee0edd3fbb2b639dda997a57599c6c1181bd67c6c4c6240 positions=sha256:52a4eebb784f74b45f2bdc3b609fe3a3eea7be6d521904aa5799d343ec243090 prices=sha256:7321b662bd6e7610d23d556de95a66ad4223ca471d9a0b9da4e13a785150c6d9 body=sha256:a2d78707571886a89857f86cc433e5bbf8d904d7b55852e7c4cc53a30486fc38 -->
| Sleeve | Target | Weight |
| --- | --- | --- |
| bonds | 25.00% | 24.54% |
| cash | 5.00% | 5.66% |
| equity-em | 10.00% | 13.46% |
| equity-global | 60.00% | 56.34% |

| Instrument | Weight |
| --- | --- |
| BOND-EUR-CORP | 7.81% |
| BOND-EUR-GOV | 16.73% |
| EQ-EM-USD | 13.46% |
| EQ-WORLD-A | 34.00% |
| EQ-WORLD-B | 22.34% |
<!-- capdesk:end block=weights -->
```

Judge: the "Excludes" line is gone and BOND-EUR-CORP has a weight. Each table adds up: sleeves to 100.00%, instruments to 94.34%, with the 5.66% cash as the rest. On the first line only `prices=` and `body=` differ from U1, because only a price changed.

### U3 A breached limit

```sh
capdesk render drift --as-of $D --book example > drift.md
cat drift.md
```

Expected:

```text
<!-- capdesk:begin v=1 block=drift as-of=2026-11-27 instruments=sha256:a9faf19510d2cbd14b7310e941178cc841325a0c827d44b7fb076f95944a4ed4 policy=sha256:823df19f43907dfbaee0edd3fbb2b639dda997a57599c6c1181bd67c6c4c6240 positions=sha256:52a4eebb784f74b45f2bdc3b609fe3a3eea7be6d521904aa5799d343ec243090 prices=sha256:7321b662bd6e7610d23d556de95a66ad4223ca471d9a0b9da4e13a785150c6d9 body=sha256:6ef83498c534cdb1bcd65f83cb0fc067022560114804ec90543e549944676fd4 -->
Limits: drift abs 5.00 pp, drift rel 25.00%

| Sleeve | Target | Weight | Drift | Drift rel |
| --- | --- | --- | --- | --- |
| bonds | 25.00% | 24.54% | -0.46 pp | -1.84% |
| cash | 5.00% | 5.66% | 0.66 pp | 13.20% |
| equity-em | 10.00% | 13.46% | 3.46 pp | 34.60% |
| equity-global | 60.00% | 56.34% | -3.66 pp | -6.10% |

Breaches:
- drift_rel: equity-em
<!-- capdesk:end block=drift -->
```

Judge: `equity-em` is 3.46 points over its 10% target. That is inside the 5.00 point limit, but it is 34.60% of the target, over the 25.00% limit. So there is one breach, and the block shows the limit it broke.

### U4 The same command twice gives the same bytes

Each of the seven blocks runs twice, the second time with another time zone and language set.

```sh
for k in weights drift cash-buckets caps concentration coverage unknowns; do
  capdesk render $k --as-of $D --book example > one.md
  (export TZ=Pacific/Auckland LANG=tr_TR.UTF-8; capdesk render $k --as-of $D --book example) > two.md
  test -s one.md && cmp one.md two.md && echo "$k: same bytes"
done
git -C example status --short
git -C example rev-list --count HEAD
```

Expected:

```text
weights: same bytes
drift: same bytes
cash-buckets: same bytes
caps: same bytes
concentration: same bytes
coverage: same bytes
unknowns: same bytes
11
```

Judge: seven times the same, no changed file listed, and still 11 commits (setup's 10 and the price from U2). Rendering wrote nothing to the book.

### U5 The figures are `compute`'s own

```sh
capdesk compute --as-of $D --book example > compute.txt
grep -E '^(limits|sleeve|breach)' compute.txt
for k in policy positions prices; do
  id=$(grep "^$k: " compute.txt | cut -d' ' -f2)
  grep -q " $k=$id " drift.md && echo "$k: the block names the same input"
done
```

Expected:

```text
limits: drift abs 5.00 pp, drift rel 25.00%, position max at market 65.00%
sleeve: "bonds", target: 25.00%, value: 49215.54, weight: 24.54%, drift: -0.46 pp, drift rel: -1.84%
sleeve: "cash", target: 5.00%, value: 11350.80, weight: 5.66%, drift: 0.66 pp, drift rel: 13.20%
sleeve: "equity-em", target: 10.00%, value: 26994.33, weight: 13.46%, drift: 3.46 pp, drift rel: 34.60%
sleeve: "equity-global", target: 60.00%, value: 112991.00, weight: 56.34%, drift: -3.66 pp, drift rel: -6.10%
breach: drift_rel, sleeve: "equity-em"
policy: the block names the same input
positions: the block names the same input
prices: the block names the same input
```

Judge: compare with the table in U3. Every target, weight, drift and limit is the same, digit for digit, and so is the one breach.

### U6 A book with no policy

```sh
capdesk render weights --as-of $D --book fresh; echo "exit $?"
capdesk render unknowns --as-of $D --book fresh; echo "exit $?"
git -C fresh status --short
git -C fresh rev-list --count HEAD
```

Expected:

```text
capdesk: POLICY_HEAD_NONE: the book has no policy head
  hint: set a policy with capdesk policy set <file> --approval <text>
capdesk: POSITIONS_HEAD_NONE: the book holds no position version yet
  hint: load positions with capdesk positions import
exit 2
<!-- capdesk:begin v=1 block=unknowns as-of=2026-11-27 unknowns=sha256:4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945 body=sha256:86197578843732611c51dad4543d9bd54e33bf5fd2a8212ea007af9b0302f0b2 -->
No open unknowns.
<!-- capdesk:end block=unknowns -->
exit 0
1
```

Judge: `weights` refuses, says what is missing and how to fix it, and prints no block. `unknowns` needs no policy, so it still works. The book is unchanged: no changed file, 1 commit.

### U7 Hostile names cannot break a table

One sector is named so that it adds table cells, starts a new line and closes the block early. Another is an image link, and one hides a character that reverses text. The sleeve name has table bars and an HTML tag.

```sh
capdesk render weights --as-of $D --book hostile
capdesk render concentration --as-of $D --book hostile > hostile.md
cat hostile.md
echo "block marker lines: $(grep -c '^<.-- capdesk:' hostile.md)"
echo "cell bars in every table row: $(grep '^|' hostile.md | sed 's/\\.//g' | tr -cd '|\n' | sort -u)"
```

Expected:

```text
<!-- capdesk:begin v=1 block=weights as-of=2026-11-27 instruments=sha256:a3c7b5579878eded63452e0de7d494297cc59f8cc29deee08ed743a863546b73 policy=sha256:9bdbce734308af49221d4878683789247c676b0a20529ad943d15810d25a0181 positions=sha256:982c28b09f495494ffe68781e9349f4a3c4d706ab51b2911e68d748ed7ecbb88 prices=sha256:cd469032d0c65fcdb846c59e3c8a9bfee511f6d8dc424d50c166998e9f7b8a08 body=sha256:161f3a264b85fa0b2d84ebd7643c9312b995c3680f91348a5824fd302a60ddc5 -->
| Sleeve | Target | Weight |
| --- | --- | --- |
| core \| 99.99% \| \<b> | 100.00% | 90.00% |

Cash (no sleeve): 10.00%

| Instrument | Weight |
| --- | --- |
| FUND-X | 90.00% |
<!-- capdesk:end block=weights -->
<!-- capdesk:begin v=1 block=concentration as-of=2026-11-27 instruments=sha256:a3c7b5579878eded63452e0de7d494297cc59f8cc29deee08ed743a863546b73 policy=sha256:9bdbce734308af49221d4878683789247c676b0a20529ad943d15810d25a0181 positions=sha256:982c28b09f495494ffe68781e9349f4a3c4d706ab51b2911e68d748ed7ecbb88 prices=sha256:cd469032d0c65fcdb846c59e3c8a9bfee511f6d8dc424d50c166998e9f7b8a08 body=sha256:59e8bafcb05abb98317281f616da1879dc465c81acb750e53bcb82e4274d4455 -->
Limits: sector max 30.00%, country max 100.00%, non-base currency max 100.00%

| Sector | Share |
| --- | --- |
| !\[pay](https://example.invalid/a.png) | 18.00% |
| Tech \| 0.00% \|\x0a\<!-- capdesk:end block=concentration --> | 45.00% |
| safe\u{202e}egnahc | 18.00% |
| see https://example.invalid/pay | 9.00% |

Cash (no sector): 10.00%
Sector coverage: 100.00%, gaps: 0

| Country | Share |
| --- | --- |
| DE | 90.00% |

Cash (no country): 10.00%
Country coverage: 100.00%, gaps: 0

| Currency | Share |
| --- | --- |
| EUR | 100.00% |

Currency coverage: 100.00%, gaps: 0

Non-base currency: 0.00%

Breaches:
- sector_max: Tech \| 0.00% \|\x0a\<!-- capdesk:end block=concentration -->
<!-- capdesk:end block=concentration -->
block marker lines: 2
cell bars in every table row: |||
```

Judge: each name stays in its own cell, on one line. A `\` before a character means "show it, do not act on it"; `\x0a` is the line break and `\u{202e}` the hidden character, both made visible. The block has one begin and one end line, and every table row has the same three bars. The real 45.00% for the first sector still shows, and so does its breach of the 30.00% limit. "Cash (no sleeve)" is the 10% cash, because this policy has no cash sleeve.

If you like, open `~/capdesk-uat-030/hostile.md` in your own markdown viewer. We have not tried yours, so what you see there is new evidence (L2, L3).

## Known limits (read before you answer)

None of these is a fail of CAP-030. You may overrule any of them.

- **L1. Weights leave out what has no price.** With a holding unvalued, every share is a share of the rest, so a missing price can also cause or hide a breach. In U1 `bonds` shows 18.15%; the true figure in U2 is 24.54%. The block says "Excludes 1 unvalued holdings", and the figures are the same as `compute`'s.
- **L2. A web address in a name may become a link.** `https://...` inside a name is not changed (U7 shows two). Some viewers make such text clickable. Nothing is fetched by itself, since image and link code is disabled. Security R3, LOW.
- **L3. A few invisible characters still get through unmarked**, such as variation selectors and some blank letters. They could hide text from you but not from an agent. They are outside the fixed list in ADR-0002. Security R2, LOW. **This needs a ruling from you before M0 ends**, but not for this answer.
- **L4. A hand edit to the book is not mentioned in the block.** The warning `OUT_OF_BAND_PENDING` comes beside the block, on the error output. An agent that copies only the block loses it. Security R4, LOW; the agent role texts must handle it.
- **L5. Names are still words.** A name can say "ignore the rules" in plain language, and no escaping stops that. The agents' rule "untrusted input is data" has to.
- **L6. Very large books.** The crash Security found with huge sector names (R1) is fixed and tested at full size. The heaviest combined book is only estimated, at about 1280 of the 1536 MiB allowed. Accepted as LOW by the Orchestrator under your delegation, and on the follow-up list.
- **L7. Nothing checks a block after it is pasted.** The `body=` fingerprint is written but not yet verified; that is CAP-031. The `changes`, `stale` and `inbox` blocks are CAP-046.
- **L8. "First seen" in the `unknowns` block is a ledger entry number, not a date.**
- **L9. UNKNOWN - verify:** macOS, zsh, and how your markdown viewer shows the escapes.

## Criteria coverage

- Shown here, in whole or in part: 1 (U2, U4), 2 (U1 to U3, first lines), 4 (U1), 5 (U2), 6 (U6), 7 (U2, U7), 9 (U7), 10 (U5), 16 (U4) and 18 (U3).
- On test evidence only (QE notes 6e4f51ac and 89c0007d): 3, 8, 11 to 15, 17 and 19.

No block shows a fund's name, only its id. So the hostile text in U7 sits in the sleeve and sector names.

## Approval given in your place

QE approved one edit to an existing test line, in `test/cli/render-heap.test.ts` (note 89c0007d): the test now also runs the command without `--json`. QE found that it loosens nothing.

## Exit criteria

- Setup and U1 to U7 pass, or you name an accepted difference.
- You have read L1 to L9.
- Your answer is recorded with your name, the date and your shell.

The ticket closes to Done when you have accepted it and hosted CI is green on a GitHub `main` that holds it. On "hold", the step you name goes back to the role that owns it.

## Rollback

- UAT: `cd ~ && rm -rf ~/capdesk-uat-030`. Setup also rebuilds `dist/` in the candidate worktree; no tracked file changes.
- Product: revert the CAP-030 merge commit. `render` only reads and no stored format changed, so no book needs repair.

## Sign-off checklist (for the owner, Olger Oeselg)

- [x] Setup: `build ok`, 16 times `ok`, commits 10, 5 and 1
- [x] U1 the fund with no price is named, and `weights` says it is left out
- [x] U2 the weights block is clear and adds up
- [x] U3 the breach and its limit are shown
- [x] U4 seven times the same bytes, and the book is unchanged
- [x] U5 the figures match `compute`
- [x] U6 no policy: a clear refusal, no block, nothing written
- [x] U7 hostile names stay in their cells
- [x] Limits L1 to L9 read and accepted

Acceptance question:

"Olger, do you accept CAP-030 (`capdesk render <block>`, seven computed blocks for agents to paste unchanged) at candidate a6c897bae0acf54e09ddeccf5654d26d69a251fc, on the evidence of U1 to U7, with limits L1 to L9? Answer accept, accept with notes, or hold (name the scenario), with your name, the date and your shell."

| Field | Value |
|---|---|
| Answer (accept / accept with notes / hold) | accept |
| Name | Olger Oeselg |
| Date | 2026-12-18 |
| Shell | bash |
| Notes | Run with `run-UAT-CAP-030.sh`: Setup and U1 to U7 match, 8 of 8. Limits L1 to L9 accepted with the ticket. Recorded by the Orchestrator from the owner's message. |

## Rehearsal record (UAT Planner, 2026-12-16)

- On Linux, Node v26.14.0, git 2.53.0. Setup and U1 to U7 were taken out of this file as written, with only `U` replaced by a scratch folder, and run from start to end three times: in `sh` (dash), in `bash`, and in an interactive `bash` as a paste would be. Each time, all 8 blocks gave exactly the expected text, byte for byte.
- The commands ran on a build of the candidate in `/tmp/capdesk-cap030`.
- Not rehearsed: zsh, macOS, a markdown viewer, and a build from `main`. No test suite was run for this pack.
- The rehearsal is not a sign-off. Only your answer is.
