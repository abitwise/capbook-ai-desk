// Vitest globalSetup, listed first (CAP-095, owner ruling R5): the suite refuses to run as
// root. Root bypasses file permissions, so the permission tests would pass or fail for the
// wrong reason; they always run, so a root run is refused instead of skipped. Where
// getuid and geteuid do not exist (Windows, off the ADR-0016 matrix) the guard does not refuse.
export const ROOT_REFUSAL =
  "the test suite must not run as root: root bypasses file permissions, so the permission tests cannot test anything";

export function isRootRun(p: {
  getuid?: () => number;
  geteuid?: () => number;
}): boolean {
  return p.getuid?.() === 0 || p.geteuid?.() === 0;
}

// No parameter: vitest calls a globalSetup default export with its own project argument.
export default function setup(): void {
  if (isRootRun(process)) {
    process.stderr.write(`${ROOT_REFUSAL}\n`);
    throw new Error(ROOT_REFUSAL);
  }
}
