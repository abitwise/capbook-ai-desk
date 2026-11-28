// Preloaded with NODE_OPTIONS=--import=<file URL> by test/helpers/determinism.ts.
// Freezes Date.now(), new Date() and bare Date() at CAPDESK_TEST_FAKE_NOW.
// Test-only: it never touches src/.
const iso = process.env.CAPDESK_TEST_FAKE_NOW;

if (iso !== undefined) {
  const fixed = Date.parse(iso);
  if (Number.isNaN(fixed)) {
    throw new Error(`fake-clock: CAPDESK_TEST_FAKE_NOW is not a date: ${iso}`);
  }
  const RealDate = Date;
  function FakeDate(...args) {
    if (new.target === undefined) return new RealDate(fixed).toString();
    return args.length === 0 ? new RealDate(fixed) : new RealDate(...args);
  }
  Object.setPrototypeOf(FakeDate, RealDate); // inherits parse, UTC
  FakeDate.prototype = RealDate.prototype; // keeps instanceof Date
  FakeDate.now = () => fixed;
  globalThis.Date = FakeDate;
}
