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
