import { format } from "date-fns";
import { toZonedTime, fromZonedTime } from "date-fns-tz";

export const IST_TIMEZONE = "Asia/Kolkata";

/** Format a UTC-stored Date for display in IST, Indian date format. */
export function formatDateIST(date: Date | string): string {
  const zoned = toZonedTime(new Date(date), IST_TIMEZONE);
  return format(zoned, "dd/MM/yyyy");
}

/** Format a UTC-stored Date for display in IST, 12-hour time. */
export function formatTimeIST(date: Date | string): string {
  const zoned = toZonedTime(new Date(date), IST_TIMEZONE);
  return format(zoned, "hh:mm a");
}

/** e.g. "17/11/2026, 07:30 PM" */
export function formatDateTimeIST(date: Date | string): string {
  return `${formatDateIST(date)}, ${formatTimeIST(date)}`;
}

export function getTodayRangeIST(): { start: Date; end: Date } {
  const nowIST = toZonedTime(new Date(), IST_TIMEZONE);
  const y = nowIST.getFullYear();
  const m = nowIST.getMonth();
  const d = nowIST.getDate();

  const startLocal = new Date(y, m, d, 0, 0, 0, 0);
  const endLocal = new Date(y, m, d + 1, 0, 0, 0, 0);

  return {
    start: fromZonedTime(startLocal, IST_TIMEZONE),
    end: fromZonedTime(endLocal, IST_TIMEZONE),
  };
}

/** Returns the [start, end) UTC Date range for "this month" in IST. */
export function getThisMonthRangeIST(): { start: Date; end: Date } {
  const nowIST = toZonedTime(new Date(), IST_TIMEZONE);
  const y = nowIST.getFullYear();
  const m = nowIST.getMonth();

  const startLocal = new Date(y, m, 1, 0, 0, 0, 0);
  const endLocal = new Date(y, m + 1, 1, 0, 0, 0, 0);

  return {
    start: fromZonedTime(startLocal, IST_TIMEZONE),
    end: fromZonedTime(endLocal, IST_TIMEZONE),
  };
}

/** Returns the [start, end) UTC range for "yesterday" in IST. */
export function getYesterdayRangeIST(): { start: Date; end: Date } {
  const nowIST = toZonedTime(new Date(), IST_TIMEZONE);
  const y = nowIST.getFullYear();
  const m = nowIST.getMonth();
  const d = nowIST.getDate();

  const startLocal = new Date(y, m, d - 1, 0, 0, 0, 0);
  const endLocal = new Date(y, m, d, 0, 0, 0, 0);

  return {
    start: fromZonedTime(startLocal, IST_TIMEZONE),
    end: fromZonedTime(endLocal, IST_TIMEZONE),
  };
}


/** Returns the [start, end) UTC range for the trailing 7 days (including today) in IST. */
export function getLast7DaysRangeIST(): { start: Date; end: Date } {
  const nowIST = toZonedTime(new Date(), IST_TIMEZONE);
  const y = nowIST.getFullYear();
  const m = nowIST.getMonth();
  const d = nowIST.getDate();

  const startLocal = new Date(y, m, d - 6, 0, 0, 0, 0);
  const endLocal = new Date(y, m, d + 1, 0, 0, 0, 0);

  return {
    start: fromZonedTime(startLocal, IST_TIMEZONE),
    end: fromZonedTime(endLocal, IST_TIMEZONE),
  };
}

const DATE_STR_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Returns true only for real calendar dates in YYYY-MM-DD format (rejects e.g. 2026-02-31). */
export function isValidCalendarDate(dateStr: string): boolean {
  if (!DATE_STR_RE.test(dateStr)) return false;
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

/** Returns [start, end) UTC range for an arbitrary IST calendar-date range (inclusive of both days). */
export function getCustomRangeIST(fromDateStr: string, toDateStr: string): { start: Date; end: Date } {
  if (!isValidCalendarDate(fromDateStr) || !isValidCalendarDate(toDateStr)) {
    throw new Error("Invalid calendar date. Expected YYYY-MM-DD.");
  }
  if (fromDateStr > toDateStr) {
    throw new Error("Start date cannot be after end date.");
  }
  const [fy, fm, fd] = fromDateStr.split("-").map(Number);
  const [ty, tm, td] = toDateStr.split("-").map(Number);

  const startLocal = new Date(fy, fm - 1, fd, 0, 0, 0, 0);
  const endLocal = new Date(ty, tm - 1, td + 1, 0, 0, 0, 0);

  return {
    start: fromZonedTime(startLocal, IST_TIMEZONE),
    end: fromZonedTime(endLocal, IST_TIMEZONE),
  };
}

/** Returns the last N calendar days (IST) as yyyy-MM-dd labels, oldest first. */
export function getLastNDayLabelsIST(n: number): string[] {
  const nowIST = toZonedTime(new Date(), IST_TIMEZONE);
  const labels: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(nowIST.getFullYear(), nowIST.getMonth(), nowIST.getDate() - i);
    labels.push(format(d, "yyyy-MM-dd"));
  }
  return labels;
}

/** Returns [start, end) UTC range covering the last N calendar months (including current month) in IST. */
export function getLastNMonthsRangeIST(n: number): { start: Date; end: Date } {
  const nowIST = toZonedTime(new Date(), IST_TIMEZONE);
  const y = nowIST.getFullYear();
  const m = nowIST.getMonth();

  const startLocal = new Date(y, m - (n - 1), 1, 0, 0, 0, 0);
  const endLocal = new Date(y, m + 1, 1, 0, 0, 0, 0);

  return {
    start: fromZonedTime(startLocal, IST_TIMEZONE),
    end: fromZonedTime(endLocal, IST_TIMEZONE),
  };
}

/** Returns the last N calendar months (IST) as { key: "yyyy-MM", label: "MMM yyyy" }, oldest first. */
export function getLastNMonthLabelsIST(n: number): { key: string; label: string }[] {
  const nowIST = toZonedTime(new Date(), IST_TIMEZONE);
  const items: { key: string; label: string }[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(nowIST.getFullYear(), nowIST.getMonth() - i, 1);
    items.push({
      key: format(d, "yyyy-MM"),
      label: format(d, "MMM yyyy"),
    });
  }
  return items;
}

/** Returns today's calendar date in IST as "YYYY-MM-DD". */
export function getTodayDateStrIST(): string {
  const nowIST = toZonedTime(new Date(), IST_TIMEZONE);
  return format(nowIST, "yyyy-MM-dd");
}

/** Returns the date string "YYYY-MM-DD" that is `months` calendar months before today in IST. */
export function getMonthsAgoDateStrIST(months: number): string {
  const nowIST = toZonedTime(new Date(), IST_TIMEZONE);
  const y = nowIST.getFullYear();
  const m = nowIST.getMonth();
  const d = nowIST.getDate();

  // Clamp day to last day of target month (e.g., Mar 31 -> Feb 28/29)
  const targetMonthLastDay = new Date(y, m - months + 1, 0).getDate();
  const clampedDay = Math.min(d, targetMonthLastDay);
  const target = new Date(y, m - months, clampedDay);
  return format(target, "yyyy-MM-dd");
}

/** Default range for My Performance: previous 1 month up to current date (IST). */
export function getPreviousOneMonthRangeIST(): {
  start: Date;
  end: Date;
  fromStr: string;
  toStr: string;
} {
  const fromStr = getMonthsAgoDateStrIST(1);
  const toStr = getTodayDateStrIST();
  const { start, end } = getCustomRangeIST(fromStr, toStr);
  return { start, end, fromStr, toStr };
}

/**
 * Validates a performance date range in IST:
 * - Format must be YYYY-MM-DD
 * - from <= to
 * - Cannot be in the future (to <= today IST)
 * - Cannot go back more than 2 months from today (from >= today - 2 months IST)
 */
export function getValidatedPerformanceRangeIST(
  fromDateStr?: string | null,
  toDateStr?: string | null
): {
  start: Date;
  end: Date;
  fromStr: string;
  toStr: string;
  minDate: string;
  maxDate: string;
} {
  const minDate = getMonthsAgoDateStrIST(2);
  const maxDate = getTodayDateStrIST();

  const fromStr = fromDateStr && fromDateStr.trim() ? fromDateStr.trim() : getMonthsAgoDateStrIST(1);
  const toStr = toDateStr && toDateStr.trim() ? toDateStr.trim() : maxDate;

  if (!DATE_STR_RE.test(fromStr) || !DATE_STR_RE.test(toStr)) {
    throw new Error("Invalid date format. Expected YYYY-MM-DD.");
  }
  if (fromStr > toStr) {
    throw new Error("Start date cannot be after end date.");
  }
  if (toStr > maxDate) {
    throw new Error("End date cannot be in the future.");
  }
  if (fromStr < minDate) {
    throw new Error("Date range cannot exceed the previous 2 months.");
  }

  const { start, end } = getCustomRangeIST(fromStr, toStr);
  return { start, end, fromStr, toStr, minDate, maxDate };
}
