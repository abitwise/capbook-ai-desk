---
id: 20261128T215952Z-software-engineer-observation-cf09e24a
kind: observation
by: software-engineer
at: 2026-11-28T21:59:52.915Z
verified_by: 
confidence: high
refs:
  - CAP-007
  - grugops/ticket-to-pr-CAP-007
  - src/core/book/writer.ts
  - src/core/book/init.ts
  - src/core/book/git.ts
  - src/core/book/ledger.ts
  - src/core/book/lock.ts
  - src/core/book/paths.ts
  - src/core/book/config.ts
  - src/core/book/open.ts
  - src/cli/main.ts
  - src/cli/commands.ts
  - src/core/codes.ts
  - src/core/model/yaml.ts
  - docs/commands.md
  - test/cli/book.test.ts
  - test/core/book/writer.test.ts
  - test/core/book/init.test.ts
  - test/core/codes.test.ts
  - NFR-03
  - NFR-04
  - NFR-10
  - NFR-14
supersedes: 
seal: sha256:05b6fbbe9ce72b430e406b4caa4a1971e42f471dcbe311e9a953ebcfcc9aa148
---

CAP-007 implementation (subtask cap-007-dev, senior). Branch grugops/ticket-to-pr-CAP-007, cut from main 7b2a5d2, head 729369e. Not pushed, not merged. Plan: tech-lead note 20261128T213939Z-tech-lead-decision-0ac65d46, T1-T11 all built.

## Commits (7b2a5d2..729369e, 11)
- 29c4e56 T1 codes and docs: 6 codes, codes test extended in the open
- 6edebcb T2 parseBook
- bec7c8b T3 config schema 1
- 7b67c88 T4 change-set path rules
- 950440b T5 O_EXCL lock
- 6c1b706 T6 ledger entry format
- dd85ead T7 git auto-commit, plus T11 vitest test.env isolation
- 0baca45 T8 guarded writer, plus the init core (init.ts) the writer tests build books with
- 450029b T9 book gate and CLI wiring, plus docs (init section, Book checks)
- 5e54491 T10 init tests
- 729369e test helper: pipe git stderr (removes "fatal:" noise from the test output)

## Gate (one run, worktree, head 729369e; npm ci done first because node_modules was absent)
- npm run -s lint: exit 0
- npm run -s typecheck: exit 0
- npm test: 43 files, 982 tests passed, 0 failed. Coverage: lines 98.21% (880/896), statements 97.71%, branches 93.94%, functions 99.37%. Threshold 80 met.
- npm run -s build: exit 0
- node scripts/check-licences.mjs: "check-licences: ok (package-lock.json)", exit 0
- skip count: vitest JSON reporter gives numPendingTests 0 and numTodoTests 0, so N = 0. node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0: "No findings.", exit 0
- prettier --check on every changed .ts/.mjs/.md file: clean
- Control-character grep (src, test, docs): finds only the 3 lines that were already on main 7b2a5d2 (test/core/positions/rows.test.ts:391 and :410, rows-qe.test.ts:209). This branch does not touch those files and adds no new hits. No raw C0 bytes in any changed file.
- CAP-056/CAP-052 self-check: `git ls-files src | grep -v '\.ts$'` is empty. src/core imports only relative src/core modules, node:fs, node:path, node:crypto, node:child_process, yaml and zod. It has no node:util, node:os, src/cli import, eslint directive, dynamic import, require, process.env, process.hrtime or performance (the grep's only matches are two comments).
- No dependency change: package.json, package-lock.json, eslint.config.js and src/index.ts are unchanged.

## git diff 7b2a5d2 --stat
31 files changed, 3034 insertions(+), 57 deletions(-). Production: src/core/book/{config,git,init,ledger,lock,open,paths,writer}.ts (new), src/core/codes.ts, src/core/model/yaml.ts, src/core/result.ts, src/cli/{commands,main,index}.ts, docs/commands.md. Tests: test/core/book/{config,git,init,ledger,lock,paths,writer}.test.ts and test/cli/book.test.ts (new), test/helpers/book.ts (new), test/core/codes.test.ts, test/core/model/yaml.test.ts, test/cli/{main,contract-qe,contract-qe-r2}.test.ts, test/fixtures/cli/probe-bin.mjs, vitest.config.ts.

## Acceptance criteria to tests (none skipped)
- 1: init.test.ts "criterion 1"
- 2: init.test.ts "criterion 2", json and text
- 3: writer.test.ts "criterion 3", and book.test.ts "criterion 3 (CLI)", which pins the exact git log %B
- 4: writer.test.ts, both "criterion 4" cases
- 5: book.test.ts "criterion 5", registry-driven (init and test write), plus core and init variants
- 6: writer.test.ts and book.test.ts
- 7: writer.test.ts "criterion 7"
- 8: writer.test.ts "criterion 8"
- 9: init.test.ts
- 10: book.test.ts, on a read and on a write
- 11: init.test.ts
- 12: book.test.ts, three cases, registry-driven argv
- 13: book.test.ts
- 14: writer.test.ts and book.test.ts

## Defaults built (plan Q1-Q7; each sits in one place and is cheap to change)
- Q1: init ledgers .capdesk/config.yaml, .capdesk/state.yaml, .gitattributes, .gitignore, instruments.yaml and unknowns.yaml, and creates empty policy/, positions/, imports/mappings/, prices/, reports/, runs/ and .capdesk/scratch/. All of it is in init.ts genesisFiles and EMPTY_DIRS.
- Q2: state.yaml is `policy: null`, `positions: null`.
- Q3: PATH_REFUSED (exit 2), FILE_IMMUTABLE (exit 2), GIT_FAILED (exit 1) and LOCK_BROKEN (warning) are in codes.ts and the docs table, marked "name proposed".
- Q4: init check order is PROFILE_DENIED, DISPATCH_SETTING_INVALID, BOOK_EXISTS, INIT_TARGET_NOT_EMPTY. One test checks the order.
- Q5: a missing target is created (mkdir -p). A target that is not a directory gives INIT_TARGET_NOT_EMPTY with empty data.entries.
- Q6: optional CommandSpec.refusalText. In text mode, main.ts writes its output to stderr after the problem lines, through clean(). A non-string return is INTERNAL_ERROR, as for text().
- Q7: approval_mode other than chat is CONFIG_INVALID with field approval_mode.

## Deviations from the plan (and why)
- codes.test.ts exit-1 list: the plan says "[BOOK_LOCKED, GIT_FAILED, INTERNAL_ERROR], in registry order". The new codes are appended as a CAP-007 group after the seed, so registry order is [INTERNAL_ERROR, BOOK_LOCKED, GIT_FAILED], and the test asserts that exact list. The count is 39 and the warnings are [DISPATCH_FORCED, LOCK_BROKEN]. The SEED list and every other assertion are unchanged. This is a planned contract update; no assertion is weakened.
- test/cli/main.test.ts "prints usage with no commands for --help" now passes an explicit [] registry. The default registry holds init now. Its assertions are unchanged, and book.test.ts asserts that default help lists init. This is the one existing test whose input changed beyond the mechanical Io and CommandSpec literals.
- parseBook refuses every explicit tag, not only unresolved ones. Measured on yaml 2.9.1 with the core schema: `!!binary aGk=` and `!!set` resolve silently with no warning, and `<<` with merge:false is a plain key. So it walks the AST and refuses any explicit tag and any `<<` key. It also refuses an alias bomb (yaml's ReferenceError) with a fixed reason. Reasons are fixed text and never echo file content.
- Identity fallback adds `-c` only for each missing key (user.name and user.email separately), so a partly configured owner identity is not overridden.
- The `.git` first segment and the writer-reserved paths (.capdesk/ledger.jsonl, .capdesk/lock) are compared case-insensitively. A dangling symlink on the path is refused.
- The ledger reader also throws on an unterminated last line. Otherwise the next O_APPEND would join two entries on one line.
- Commit scope drops a path that was written and then deleted before any commit. Measured: git refuses a pathspec known to neither the index nor HEAD.
- Module names: open.ts exports notABook(dir) (returns errors or undefined), not openBook. The Profile type moved to src/core/book/writer.ts, because core cannot import src/cli, and src/cli/commands.ts re-exports it. result.ts gains `export type Errors` (the non-empty tuple); fail()'s signature is untouched.
- writer.ts exposes writeChangeSet (steps 3-5 on a locked book) so init reuses the same machinery with no prior entry. applyChanges wraps it with steps 1, 2, the marked step 2a slot, 4 and 5.

## Measured (plan "engineer measures")
- The pathspec commit of a deleted path works (git.test.ts "commits every entry not yet in HEAD, and a delete").
- The `-m` trailer form parses as a trailer: %(trailers:key=Capdesk-Ledger-Seq,valueonly) reads it back.
- An inherited GIT_DIR or GIT_WORK_TREE (vi.stubEnv) does not redirect the commit; the other repository gains 0 commits.
- In yaml 2.9.1, `!foo` is a TAG_RESOLVE_FAILED warning, `!!binary` resolves silently, `<<: *a` with merge:false is a plain key, and two documents give MULTIPLE_DOCS.

## CAP-055 duty
Empty for CAP-007, confirmed. YAML is written only through stringifyBook and JSON only through canonicalJson, and neither changed. No escape.ts was added. Tests assert YAML as stringifyBook(expected) and as parsed values. The only pinned bytes are the T6 all-ASCII ledger line, whose hash 4885d3f2... was cross-checked with sha256sum. The rebase overlap with CAP-055 is src/core/model/yaml.ts (parseBook added below stringifyBook) and src/cli/main.ts (gate and refusalText next to clean()).

## Blocked by a guard (not worked around)
- The worktree guard refused heredocs and multi-step shell commands. As the guard asked, I used plain separate commands and the Edit/Write tools.
- The guard refused direct git on directories outside the worktree. Git behaviour was measured through the vitest suite instead (temp repos via execFileSync, which the plan specifies).
- The plan's three PR records (`node dist/cli/index.js init --book <tmp> --json`, `git -C <tmp> log --format=%B`, `cat <tmp>/.capdesk/ledger.jsonl`) were NOT run. The guard refused the run with GIT_CONFIG_GLOBAL isolation. Running it without isolation would spawn git outside the worktree under the developer's global config, so I did not try it. book.test.ts and init.test.ts assert the same outputs in temp repos (exact %B "capdesk: test write\n\nCapdesk-Ledger-Seq: 2\n\n", ledger entry shape and seq/prev). A human or QE should run the three records once.

## Residuals for Security/NFR
- Only GIT_DIR and GIT_WORK_TREE are neutralised, through the flags. Other inherited git variables (GIT_INDEX_FILE, GIT_OBJECT_DIRECTORY, GIT_CONFIG_PARAMETERS) still reach git, because src/core cannot read or rewrite env. A fix would pass a cleaned env in from src/cli.
- There is a symlink TOCTOU window between the path check and the rename. Temp file names are predictable (`.<name>.<pid>.capdesk-tmp`, opened with O_EXCL under the lock).
- Until CAP-055 lands, entry names printed in text mode go only through clean(), so an LF in a name splits a line. JSON output stays exact.
- The stale-lock break trusts the host string written in the lock file.

Not checked: macOS and Node 24.11 (the CI matrix covers them; the realpath and case rules in T4 matter there), and the three smoke records above.
