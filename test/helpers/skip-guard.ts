// CAP-099 (owner ruling R5: a skipped test is a failure): a vitest reporter, listed in
// vitest.config.ts after the default reporters, so npm test, CI's unit step, the gate and
// `npx vitest run <file>` all run it. When the run's results hold a skipped or todo test,
// for any cause (a run-time context skip, a skip option computed at run time, a run-if
// condition, a spelling the static guard in test/build/no-skip.test.ts misses), it writes
// the guard line and one line per test to stderr and sets the exit code to 1. With no
// such test it writes nothing and leaves the exit code alone.
//
// A filtered run (a test name pattern, a file:line, test ids or a tag filter, as in
// vitest's own partial-run rule) reports the tests it left out as skipped. There only a
// test that skipped itself while running (mode "run") counts: counting the left-out
// tests would fail every filtered developer run. npm test, CI and the gate pass no filter,
// so there every skip and todo counts.
//
// CAP-102 R-2 (CAP-099 Security/NFR G6): when the only filter is a test name pattern (-t,
// no file, file:line, test id or tag filter), a skipped or todo test whose full name the
// pattern matches also counts, in any mode. vitest matches -t against the same full name
// (describe titles and the test title joined with " > ", no file name), so `-t .` matches
// every test and every skip and todo counts again. The tests the pattern leaves out still
// do not count. A positional file filter is read from vitest's filenamePattern; if a
// vitest upgrade drops that field, the rule also applies to a file filter plus -t, which is
// stricter, never weaker (test/build/skip-guard-name.test.ts control (k) names it).
//
// CAP-102 R-3a (CAP-099 QE G2): in GitHub Actions (GITHUB_ACTIONS=true) it also writes the
// run's total of registered tests, skipped and todo included (vitest's numTotalTests), to
// test-total.json in the config root, before the guard lines. Each CI leg uploads it, and
// scripts/check-test-totals.mjs fails the workflow unless every leg reports the same total.
// A missing total means the guard did not run, and the comparison fails closed on it.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import type {
  Reporter,
  TestModule,
  TestSpecification,
  Vitest,
} from "vitest/node";

export const SKIP_GUARD_LINE =
  "the test run reported skipped or todo tests, and a skipped test is a failure (owner ruling R5)";

interface FilterFields {
  testLines?: readonly number[] | undefined;
  testIds?: readonly string[] | undefined;
  testNames?: readonly string[] | undefined;
  testNamePattern?: RegExp | undefined;
  testTagsFilter?: readonly string[] | undefined;
}

export default class SkipGuardReporter implements Reporter {
  private vitest: Vitest | undefined;
  private filtered = false;
  private namePattern: RegExp | undefined;

  onInit(vitest: Vitest): void {
    this.vitest = vitest;
  }

  onTestRunStart(specifications: readonly TestSpecification[]): void {
    const tags = (this.vitest?.config as { tagsFilter?: readonly string[] })
      .tagsFilter;
    const pattern = this.vitest?.getGlobalTestNamePattern();
    const files = (
      this.vitest as { filenamePattern?: readonly string[] } | undefined
    )?.filenamePattern;
    const specFiltered = specifications.some((spec) => {
      const s = spec as FilterFields;
      return (
        (s.testLines?.length ?? 0) > 0 ||
        (s.testIds?.length ?? 0) > 0 ||
        (s.testNames?.length ?? 0) > 0 ||
        s.testNamePattern !== undefined ||
        (s.testTagsFilter?.length ?? 0) > 0
      );
    });
    this.filtered =
      pattern !== undefined || (tags?.length ?? 0) > 0 || specFiltered;
    this.namePattern =
      pattern !== undefined &&
      (tags?.length ?? 0) === 0 &&
      !specFiltered &&
      (files?.length ?? 0) === 0
        ? pattern
        : undefined;
  }

  onTestRunEnd(testModules: readonly TestModule[]): void {
    const lines: string[] = [];
    let total = 0;
    for (const testModule of testModules) {
      for (const test of testModule.children.allTests()) {
        total += 1;
        if (test.result().state !== "skipped") continue;
        const mode = test.options.mode;
        const named =
          this.namePattern !== undefined &&
          test.fullName.match(this.namePattern) !== null;
        if (this.filtered && mode !== "run" && !named) continue;
        const state = mode === "todo" ? "todo" : "skipped";
        lines.push(
          `  ${state}: ${testModule.relativeModuleId} > ${test.fullName}`,
        );
      }
    }
    if (process.env["GITHUB_ACTIONS"] === "true" && this.vitest !== undefined) {
      writeFileSync(
        join(this.vitest.config.root, "test-total.json"),
        `${JSON.stringify({ total })}\n`,
      );
    }
    if (lines.length === 0) return;
    process.stderr.write(`${SKIP_GUARD_LINE}\n${lines.join("\n")}\n`);
    process.exitCode = 1;
  }
}
