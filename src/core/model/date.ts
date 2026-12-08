const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const THIRTY_DAYS = [4, 6, 9, 11];

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/** True only for a real calendar date `YYYY-MM-DD`. Integer arithmetic, no Date (ADR-0002). */
export function isIsoDate(s: string): boolean {
  const match = ISO_DATE.exec(s);
  if (match === null) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12) return false;
  const max =
    month === 2
      ? isLeapYear(year)
        ? 29
        : 28
      : THIRTY_DAYS.includes(month)
        ? 30
        : 31;
  return day >= 1 && day <= max;
}

/** Days since 1970-01-01 of a valid ISO date (days from civil, integer arithmetic). */
function dayNumber(s: string): number {
  const y0 = Number(s.slice(0, 4));
  const m = Number(s.slice(5, 7));
  const d = Number(s.slice(8, 10));
  const y = m <= 2 ? y0 - 1 : y0;
  const era = Math.floor(y / 400);
  const yoe = y - era * 400;
  const doy = Math.floor((153 * (m > 2 ? m - 3 : m + 9) + 2) / 5) + d - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}

/** Whole civil days from `from` to `to`, both valid ISO dates; never reads a clock. */
export function civilDays(from: string, to: string): number {
  return dayNumber(to) - dayNumber(from);
}
