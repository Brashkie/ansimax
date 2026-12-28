/**
 * Days, for the widgets that show them.
 *
 * @module
 * @since 1.15.1
 */

/*
 * Dates as a count of days, after Howard Hinnant's `days_from_civil`. The year
 * is taken to start in March, which puts the leap day at the end of it and makes
 * the length of every month before it a straight line. No `Date` and so no time
 * zone: the 31st here is the 31st everywhere.
 */
export const daysFrom = (year: number, month: number, day: number): number => {
  const y = month <= 2 ? year - 1 : year;
  const era = Math.floor(y / 400);
  const yearOfEra = y - era * 400;
  const dayOfYear = Math.floor((153 * (month + (month > 2 ? -3 : 9)) + 2) / 5) + day - 1;
  return era * 146097 + yearOfEra * 365 + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100) + dayOfYear - 719468;
};
export const civilFrom = (days: number): { year: number; month: number; day: number } => {
  const z = days + 719468;
  const era = Math.floor(z / 146097);
  const doe = z - era * 146097;
  const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const month = mp < 10 ? mp + 3 : mp - 9;
  return { year: yoe + era * 400 + (month <= 2 ? 1 : 0), month, day: doy - Math.floor((153 * mp + 2) / 5) + 1 };
};
export const monthLength = (year: number, month: number): number => (
  daysFrom(month === 12 ? year + 1 : year, month === 12 ? 1 : month + 1, 1) - daysFrom(year, month, 1)
);
export const isoOf = (days: number): string => {
  const { year, month, day } = civilFrom(days);
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
};
/** `'2026-12-27'` as a count of days, or `null` for what is not a real date. */
export const parseIso = (text: unknown): number | null => {
  const match = typeof text === 'string' ? /^(\d{4})-(\d\d)-(\d\d)$/.exec(text) : null;
  if (match === null) return null;
  const days = daysFrom(Number(match[1]), Number(match[2]), Number(match[3]));
  return isoOf(days) === text ? days : null;
};
