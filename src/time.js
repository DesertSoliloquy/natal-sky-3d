// Turn a birth date, clock time and place into a moment in UTC, using the
// historical time zone rules for that place (daylight saving, war time, etc.).
import tzlookup from "tz-lookup";
import { DateTime } from "luxon";

/** IANA time zone name for a latitude and longitude, e.g. "America/Los_Angeles". */
export function zoneFor(lat, lon) {
  try {
    return tzlookup(lat, lon);
  } catch {
    return null;
  }
}

/**
 * @param {{date: string, time: string, zone?: string, offsetHours?: number}} input
 *   date "1969-07-16", time "09:32". Give either an IANA zone or a fixed UTC offset in hours.
 * @returns {{utc: Date, offsetHours: number, zone: string}}
 */
export function toUTC({ date, time, zone, offsetHours }) {
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm, ss = 0] = time.split(":").map(Number);
  const obj = { year: y, month: m, day: d, hour: hh, minute: mm, second: ss };
  const z = Number.isFinite(offsetHours) ? fixedZone(offsetHours) : zone || "UTC";
  const dt = DateTime.fromObject(obj, { zone: z });
  if (!dt.isValid) throw new Error(`Invalid date or time: ${dt.invalidExplanation}`);
  return { utc: dt.toJSDate(), offsetHours: dt.offset / 60, zone: z, abbreviation: dt.toFormat("ZZZZ") };
}

function fixedZone(h) {
  if (h === 0) return "UTC";
  const sign = h < 0 ? "-" : "+";
  const a = Math.abs(h);
  const hh = Math.floor(a);
  const mm = Math.round((a - hh) * 60);
  return `UTC${sign}${hh}${mm ? ":" + String(mm).padStart(2, "0") : ""}`;
}
