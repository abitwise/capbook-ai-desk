---
id: 20261207T234041Z-qe-e2e-observation-7dbf4fc9
kind: observation
by: qe-e2e
at: 2026-12-07T23:40:41.972Z
verified_by: 
confidence: high
refs:
  - memory-bank/plans/tickets/CAP-126.md
  - AGENTS.md
supersedes: 
seal: sha256:9b420538d01bf3bb68154a6a6ee590d9f179dbb8269cae9dfba9c7ae0cfdda7d
---

# cap-126-qe: criterion 7 gate at 8b54ae42 and a direct baseline run at 7941ea4c

Scratch /tmp/claude-1000/s/303344377090/scratchpad (gate-head, gate-base). Linux, Node v26.12.1. CI install form (`npm ci --ignore-scripts`, as in ci.yml). Every run was bounded and sequential, one at a time.

## Head 8b54ae42 (C7 PASS)
- Full reset: `rm -rf node_modules dist coverage`, `npm ci --ignore-scripts` exit 0; dist/coverage absent before the gate (lint, typecheck and build had run earlier and were reset).
- Gate, CAP-099 form, `timeout -s KILL 1500 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run --coverage --coverage.reportOnFailure=true --reporter=default --reporter=./test/helpers/skip-guard.ts --reporter=json --outputFile=<scratch>/gate-head/vitest.json`: 22:59:22Z to 23:12:51Z, exit 0, wall 809 s. 311 files passed, 8604/8604 tests passed. vitest.json: success true, numPendingTests 0, numTodoTests 0, so N = 0. Skip-guard line ("the test run reported skipped or todo tests ...") appears 0 times in the log.
- `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0` -> "No findings.", exit 0.
- `npm test` alone (bounded with timeout -s KILL 1500): 23:13:07Z to 23:26:21Z, exit 0, wall 794 s, 311 files, 8604/8604. Coverage All files 98.16 / 94.84 / 99.15 / 98.66 (statements 3691/3760, branches 2739/2888, functions 590/595, lines 3258/3302).
- Working tree clean after both runs.

## Base 7941ea4c (direct baseline, overrides the inferred figure)
- Fresh detached worktree, `npm ci --ignore-scripts` exit 0 (minimatch 11.0.9 installed), same gate form: 23:26:30Z to 23:39:55Z, exit 0, wall 805 s. 311 files, 8604/8604, N = 0, no guard line, same coverage.
- The test-name sets of the two vitest.json files (file + fullName) are identical: 8604 unique names each, 0 only at base, 0 only at head.

## The base total for criterion 7
8,604 at 7941ea4c, measured directly. This agrees with the BA/PM amendment (ticket commit 7b451bec, note 8db79274) and with f69ebf54 (8604 at 238d98b0). The old figure 8,454 is the 43bc461 total; the +150 is CAP-017 (602f32f1, 182f3d44, 8c06b408); `git log 238d98b0..7941ea4c -- test vitest.config.ts src package.json package-lock.json` is empty.
