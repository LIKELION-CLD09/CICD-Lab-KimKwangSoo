// 백엔드는 시간대 없는 LocalDateTime("2026-12-08T10:00:00")을 주고받는다.
// 이 형식은 브라우저가 로컬 시각으로 해석하므로, 보낼 때도 Z(UTC) 없이 로컬 시각 그대로 만든다.
const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];
const pad = (n: number) => String(n).padStart(2, "0");

export const parse = (value: string) => new Date(value);

export function toDateParam(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function toDateTimeParam(d: Date) {
  return `${toDateParam(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}:00`;
}

/** <input type="datetime-local"> 값("2026-12-08T10:00")을 API 형식으로 */
export function fromInputDateTime(value: string) {
  return value.length === 16 ? `${value}:00` : value;
}

export function toInputDateTime(d: Date) {
  return toDateTimeParam(d).slice(0, 16);
}

export function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function addDays(d: Date, days: number) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days, d.getHours(), d.getMinutes());
}

export function isSameDay(a: Date, b: Date) {
  return toDateParam(a) === toDateParam(b);
}

export const weekday = (d: Date) => WEEKDAYS[d.getDay()];
export const time = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
/** 12.08 */
export const monthDay = (d: Date) => `${pad(d.getMonth() + 1)}.${pad(d.getDate())}`;
/** 12.08 (화) */
export const monthDayWeek = (d: Date) => `${monthDay(d)} (${weekday(d)})`;
/** 2026.12.08 (화) */
export const fullDate = (d: Date) => `${d.getFullYear()}.${monthDayWeek(d)}`;
/** 12월 8일 (화) */
export const koreanDate = (d: Date) => `${d.getMonth() + 1}월 ${d.getDate()}일 (${weekday(d)})`;

/** 같은 날이면 "12.08 (화) 10:00 – 12:00", 여러 날이면 "12.05 (금) 10:00 – 12.09 (화) 18:00" */
export function period(startAt: string, endAt: string) {
  const s = parse(startAt);
  const e = parse(endAt);
  if (isSameDay(s, e)) return `${monthDayWeek(s)} ${time(s)} – ${time(e)}`;
  return `${monthDayWeek(s)} ${time(s)} – ${monthDayWeek(e)} ${time(e)}`;
}

/** 사용 시간: "1시간 30분", 하루 이상이면 "2일 3시간" */
export function duration(startAt: string, endAt: string) {
  const minutes = Math.round((parse(endAt).getTime() - parse(startAt).getTime()) / 60000);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const mins = minutes % 60;
  return [days && `${days}일`, hours && `${hours}시간`, mins && `${mins}분`].filter(Boolean).join(" ") || "0분";
}
