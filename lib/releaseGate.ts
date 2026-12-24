export const RELEASE_TIME_ZONE = "Africa/Cairo";
export const RELEASE_LABEL = "01 . 01 . 2027";
export const RELEASE_UTC_MS = Date.parse("2027-01-01T00:00:00+02:00");

const RELEASE_CAIRO = [2027, 1, 1, 0, 0, 0] as const;

const cairoFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: RELEASE_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

function getCairoParts(now: Date): number[] {
  const parts = cairoFormatter.formatToParts(now);
  const value = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value ?? "0");

  return [
    value("year"),
    value("month"),
    value("day"),
    value("hour"),
    value("minute"),
    value("second"),
  ];
}

export function isBeforeRelease(now: Date = new Date()): boolean {
  const cairo = getCairoParts(now);

  for (let index = 0; index < RELEASE_CAIRO.length; index++) {
    if (cairo[index] !== RELEASE_CAIRO[index]) {
      return cairo[index] < RELEASE_CAIRO[index];
    }
  }

  return false;
}

export function getRemainingSeconds(nowMs: number = Date.now()): number {
  return Math.max(0, Math.ceil((RELEASE_UTC_MS - nowMs) / 1000));
}
