import { parse, time } from "@/lib/date";
import type { ReservationSlot } from "@/types/api";

const START_HOUR = 8;
const END_HOUR = 20;

/**
 * 하루 중 08:00~20:00 구간에 예약을 막대로 그린다. 구간 밖으로 걸친 예약은 잘라서 보여준다.
 * @param date 그릴 날짜(자정)
 * @param slots 그날에 걸친 예약
 * @param selected 새로 신청하려는(또는 상세에서 보고 있는) 예약 구간
 */
export default function DayTimeline({
  date,
  slots,
  selected,
}: {
  date: Date;
  slots: ReservationSlot[];
  selected?: { startAt: string; endAt: string };
}) {
  const windowStart = new Date(date.getFullYear(), date.getMonth(), date.getDate(), START_HOUR).getTime();
  const windowEnd = new Date(date.getFullYear(), date.getMonth(), date.getDate(), END_HOUR).getTime();

  // 구간 밖이면 null, 걸쳐 있으면 잘라서 left·width(%)를 계산
  const place = (startAt: string, endAt: string) => {
    const s = Math.max(parse(startAt).getTime(), windowStart);
    const e = Math.min(parse(endAt).getTime(), windowEnd);
    if (e <= s) return null;
    const total = windowEnd - windowStart;
    return { left: `${((s - windowStart) / total) * 100}%`, width: `${((e - s) / total) * 100}%` };
  };
  const hours = Array.from({ length: (END_HOUR - START_HOUR) / 2 + 1 }, (_, i) => START_HOUR + i * 2);
  const selectedPos = selected && place(selected.startAt, selected.endAt);

  return (
    <div>
      <div className="relative h-10 rounded-lg bg-gray-100">
        {slots.map((slot) => {
          const pos = place(slot.startAt, slot.endAt);
          if (!pos) return null;
          return (
            <div
              key={`${slot.startAt}-${slot.endAt}`}
              title={`${time(parse(slot.startAt))} – ${time(parse(slot.endAt))}`}
              className="absolute inset-y-1 rounded-md bg-gray-400/80"
              style={pos}
            />
          );
        })}
        {selectedPos && (
          <div className="absolute inset-y-1 rounded-md border-2 border-brand-500 bg-brand-500/30" style={selectedPos} />
        )}
      </div>
      <div className="relative mt-1.5 h-4 text-[11px] text-gray-400">
        {hours.map((h) => (
          <span
            key={h}
            className="absolute -translate-x-1/2"
            style={{ left: `${((h - START_HOUR) / (END_HOUR - START_HOUR)) * 100}%` }}
          >
            {String(h).padStart(2, "0")}:00
          </span>
        ))}
      </div>
    </div>
  );
}

export function TimelineLegend({ items }: { items: { className: string; label: string }[] }) {
  return (
    <div className="flex items-center gap-3 text-xs text-gray-500">
      {items.map((item) => (
        <span key={item.label} className="flex items-center gap-1.5">
          <span className={`h-3 w-3 rounded ${item.className}`} />
          {item.label}
        </span>
      ))}
    </div>
  );
}
