// Preloaded with NODE_OPTIONS=--import=<file URL> by test/helpers/determinism.ts.
// Freezes these clock routes at CAPDESK_TEST_FAKE_NOW:
// - Date.now(), new Date() and bare Date();
// - the same through the prototype: new (new Date(0).constructor)();
// - Intl.DateTimeFormat format() and formatToParts() with no argument;
// - Temporal.Now.instant, zonedDateTimeISO, plainDateTimeISO, plainDateISO and
//   plainTimeISO, when the runtime has a Temporal global (timeZoneId stays real:
//   it reads TZ, which the matrix sets).
// Documented residuals that still read the real clock: performance.timeOrigin,
// performance.now, process.hrtime, process.uptime and OS time. ADR-0002 rule 1
// and the src/core lint carry those; this preload does not fake them.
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
  RealDate.prototype.constructor = FakeDate;

  // Intl.DateTimeFormat: a missing date argument means "now"; a given one passes through.
  const dtf = Intl.DateTimeFormat.prototype;
  const realFormat = Object.getOwnPropertyDescriptor(dtf, "format").get;
  Object.defineProperty(dtf, "format", {
    configurable: true,
    get() {
      const format = realFormat.call(this);
      return (date) => format(date === undefined ? fixed : date);
    },
  });
  const realFormatToParts = dtf.formatToParts;
  dtf.formatToParts = function formatToParts(date) {
    return realFormatToParts.call(this, date === undefined ? fixed : date);
  };

  const Temporal = globalThis.Temporal;
  if (Temporal !== undefined) {
    const now = Temporal.Now;
    const timeZoneId = now.timeZoneId.bind(now);
    const instant = () => Temporal.Instant.fromEpochMilliseconds(fixed);
    const zoned = (tz) => instant().toZonedDateTimeISO(tz ?? timeZoneId());
    now.instant = instant;
    now.zonedDateTimeISO = zoned;
    now.plainDateTimeISO = (tz) => zoned(tz).toPlainDateTime();
    now.plainDateISO = (tz) => zoned(tz).toPlainDate();
    now.plainTimeISO = (tz) => zoned(tz).toPlainTime();
  }
}
