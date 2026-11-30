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

  onInit(vitest: Vitest): void {
    this.vitest = vitest;
  }

  onTestRunStart(specifications: readonly TestSpecification[]): void {
    const tags = (this.vitest?.config as { tagsFilter?: readonly string[] })
      .tagsFilter;
    this.filtered =
      this.vitest?.getGlobalTestNamePattern() !== undefined ||
      (tags?.length ?? 0) > 0 ||
      specifications.some((spec) => {
        const s = spec as FilterFields;
        return (
          (s.testLines?.length ?? 0) > 0 ||
          (s.testIds?.length ?? 0) > 0 ||
          (s.testNames?.length ?? 0) > 0 ||
          s.testNamePattern !== undefined ||
          (s.testTagsFilter?.length ?? 0) > 0
        );
      });
  }

  onTestRunEnd(testModules: readonly TestModule[]): void {
    const lines: string[] = [];
    for (const testModule of testModules) {
      for (const test of testModule.children.allTests()) {
        if (test.result().state !== "skipped") continue;
        const mode = test.options.mode;
        if (this.filtered && mode !== "run") continue;
        const state = mode === "todo" ? "todo" : "skipped";
        lines.push(
          `  ${state}: ${testModule.relativeModuleId} > ${test.fullName}`,
        );
      }
    }
    if (lines.length === 0) return;
    process.stderr.write(`${SKIP_GUARD_LINE}\n${lines.join("\n")}\n`);
    process.exitCode = 1;
  }
}
