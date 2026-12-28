"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { TimelineLegend } from "@/components/DayTimeline";
import { ErrorText, PageHeader, ResourceStatusBadge } from "@/components/ui";
import { reservationApi, roomApi } from "@/lib/api";
import { errorMessage } from "@/lib/api-client";
import { addDays, duration, koreanDate, parse, startOfDay, time, toDateParam, toDateTimeParam } from "@/lib/date";
import type { ReservationSlot, RoomTimeline } from "@/types/api";

const START_HOUR = 9;
const END_HOUR = 19;
const CELL_MINUTES = 30;
const CELL_COUNT = ((END_HOUR - START_HOUR) * 60) / CELL_MINUTES;
const HOURS = Array.from({ length: END_HOUR - START_HOUR }, (_, i) => START_HOUR + i);

type Selection = { roomId: number; start: number; end: number };

export default function RoomsPage() {
  const queryClient = useQueryClient();
  const [date, setDate] = useState(() => startOfDay(new Date()));
  const [selection, setSelection] = useState<Selection | null>(null);
  const [purpose, setPurpose] = useState("");
  const [error, setError] = useState<string | null>(null);

  const { data: rooms, isPending, isError, error: loadError } = useQuery({
    queryKey: ["room-timeline", toDateParam(date)],
    queryFn: () => roomApi.timeline(toDateParam(date)),
  });

  const cellTime = (index: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate(), START_HOUR, index * CELL_MINUTES);

  // 이미 지난 칸, 다른 예약과 겹치는 칸, 예약할 수 없는 회의실의 칸은 고를 수 없다
  const isBlocked = (room: RoomTimeline, index: number) => {
    if (room.status !== "AVAILABLE") return true;
    const s = cellTime(index);
    const e = cellTime(index + 1);
    if (s <= new Date()) return true;
    return room.slots.some((slot) => parse(slot.startAt) < e && parse(slot.endAt) > s);
  };

  const changeDate = (next: Date) => {
    setDate(startOfDay(next));
    setSelection(null);
    setError(null);
  };

  // 첫 클릭은 30분짜리 선택, 같은 회의실에서 그 뒤 칸을 누르면 그 칸까지 늘리거나 줄인다
  const clickCell = (room: RoomTimeline, index: number) => {
    setError(null);
    if (selection?.roomId === room.roomId && index >= selection.start) {
      if (index === selection.start && selection.end - selection.start === 1) return setSelection(null);
      const range = Array.from({ length: index - selection.start + 1 }, (_, i) => selection.start + i);
      if (range.every((i) => !isBlocked(room, i))) return setSelection({ ...selection, end: index + 1 });
    }
    setSelection({ roomId: room.roomId, start: index, end: index + 1 });
  };

  const selectedRoom = rooms?.find((r) => r.roomId === selection?.roomId);
  const startAt = selection && toDateTimeParam(cellTime(selection.start));
  const endAt = selection && toDateTimeParam(cellTime(selection.end));

  const reserve = useMutation({
    mutationFn: () =>
      reservationApi.create({ resourceType: "ROOM", resourceId: selection!.roomId, purpose: purpose.trim(), startAt: startAt!, endAt: endAt! }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["room-timeline"] });
      queryClient.invalidateQueries({ queryKey: ["my-reservations"] });
      setSelection(null);
      setPurpose("");
      alert("예약 신청이 완료되었어요. 관리자가 승인하면 예약이 확정돼요.");
    },
    onError: (e) => {
      setError(errorMessage(e));
      // 그 사이 다른 사람이 같은 시간을 신청했을 수 있어 현황을 다시 받는다
      queryClient.invalidateQueries({ queryKey: ["room-timeline"] });
    },
  });

  return (
    <>
      <PageHeader title="회의실 예약" description="날짜를 고르고 비어 있는 시간대를 눌러 예약하세요" />
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button className="btn-secondary px-3" onClick={() => changeDate(addDays(date, -1))} aria-label="이전 날">‹</button>
          <input
            type="date"
            className="input w-44"
            value={toDateParam(date)}
            onChange={(e) => e.target.value && changeDate(new Date(`${e.target.value}T00:00`))}
          />
          <button className="btn-secondary px-3" onClick={() => changeDate(addDays(date, 1))} aria-label="다음 날">›</button>
          <button className="btn-secondary" onClick={() => changeDate(new Date())}>오늘</button>
          <span className="ml-2 font-semibold">{koreanDate(date)}</span>
        </div>
        <TimelineLegend
          items={[
            { className: "bg-gray-300", label: "예약됨" },
            { className: "bg-brand-100", label: "승인 대기" },
            { className: "bg-brand-500", label: "내 예약" },
            { className: "border-2 border-brand-500 bg-white", label: "선택" },
          ]}
        />
      </div>

      <div className="card overflow-x-auto">
        <div className="min-w-[900px]">
          <div className="flex border-b border-gray-200 text-xs text-gray-500">
            <div className="w-44 shrink-0 px-4 py-3 font-medium">회의실</div>
            {HOURS.map((h) => (
              <div key={h} className="flex-1 border-l border-gray-100 px-1.5 py-3">
                {String(h).padStart(2, "0")}:00
              </div>
            ))}
          </div>
          {isError ? (
            <p className="py-16 text-center text-sm text-red-600">{errorMessage(loadError)}</p>
          ) : isPending ? (
            <p className="py-16 text-center text-sm text-gray-400">불러오는 중…</p>
          ) : rooms.length === 0 ? (
            <p className="py-16 text-center text-sm text-gray-400">등록된 회의실이 없어요.</p>
          ) : (
            rooms.map((room) => (
              <div key={room.roomId} className="flex border-b border-gray-100 last:border-b-0">
                <div className="w-44 shrink-0 px-4 py-3">
                  <p className="text-sm font-semibold">{room.name}</p>
                  <p className="mt-0.5 text-xs text-gray-500">
                    {room.location} · {room.capacity}인
                  </p>
                  {room.status !== "AVAILABLE" && (
                    <div className="mt-1">
                      <ResourceStatusBadge status={room.status} />
                    </div>
                  )}
                </div>
                <div className={`relative flex flex-1 ${room.status !== "AVAILABLE" ? "bg-gray-50" : ""}`}>
                  {Array.from({ length: CELL_COUNT }, (_, i) => {
                    const selected = selection?.roomId === room.roomId && i >= selection.start && i < selection.end;
                    const blocked = isBlocked(room, i);
                    return (
                      <button
                        key={i}
                        disabled={blocked}
                        onClick={() => clickCell(room, i)}
                        aria-label={`${room.name} ${time(cellTime(i))}`}
                        className={`h-16 flex-1 ${i % 2 === 0 ? "border-l border-gray-100" : "border-l border-dashed border-gray-50"} ${
                          selected ? "bg-brand-50 outline-2 -outline-offset-2 outline-brand-500" : blocked ? "cursor-default bg-gray-50/60" : "hover:bg-brand-50/60"
                        }`}
                      />
                    );
                  })}
                  {room.slots.map((slot) => (
                    <SlotBar key={`${slot.startAt}-${slot.endAt}`} slot={slot} date={date} />
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {selection && selectedRoom && startAt && endAt && (
        <div className="card sticky bottom-4 mt-4 flex flex-wrap items-center gap-4 border-brand-500 p-4 shadow-lg">
          <div className="min-w-56">
            <p className="text-xs text-gray-500">선택한 시간</p>
            <p className="mt-0.5 text-sm font-semibold">
              {selectedRoom.name} · {selectedRoom.location} · {selectedRoom.capacity}인
            </p>
            <p className="text-sm text-brand-600">
              {koreanDate(date)} {time(parse(startAt))} – {time(parse(endAt))} ({duration(startAt, endAt)})
            </p>
          </div>
          <input
            className="input min-w-60 flex-1"
            maxLength={255}
            value={purpose}
            onChange={(e) => setPurpose(e.target.value)}
            placeholder="사용 목적 (예: 주간 스프린트 회의)"
          />
          <button className="btn-secondary" onClick={() => setSelection(null)}>선택 해제</button>
          <button
            className="btn-primary"
            disabled={reserve.isPending}
            onClick={() => (purpose.trim() ? reserve.mutate() : setError("사용 목적을 입력해 주세요."))}
          >
            예약 신청
          </button>
          {error && <div className="basis-full"><ErrorText>{error}</ErrorText></div>}
        </div>
      )}
      {!selection && error && <ErrorText>{error}</ErrorText>}
    </>
  );
}

/** 예약 막대. 09:00~19:00 밖으로 걸친 부분은 잘라서 그린다 */
function SlotBar({ slot, date }: { slot: ReservationSlot; date: Date }) {
  const dayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate(), START_HOUR).getTime();
  const dayEnd = new Date(date.getFullYear(), date.getMonth(), date.getDate(), END_HOUR).getTime();
  const s = Math.max(parse(slot.startAt).getTime(), dayStart);
  const e = Math.min(parse(slot.endAt).getTime(), dayEnd);
  if (e <= s) return null;
  const total = dayEnd - dayStart;
  const style = { left: `${((s - dayStart) / total) * 100}%`, width: `${((e - s) / total) * 100}%` };
  const tone = slot.mine
    ? "bg-brand-500 text-white"
    : slot.status === "PENDING"
      ? "bg-brand-100 text-brand-700"
      : "bg-gray-300 text-gray-700";
  const label = slot.mine ? slot.purpose : slot.status === "PENDING" ? "승인 대기" : "예약됨";
  return (
    <div className={`pointer-events-none absolute inset-y-2 overflow-hidden rounded-md px-2 py-1 text-xs ${tone}`} style={style}>
      <p className="truncate font-medium">
        {time(parse(slot.startAt))}–{time(parse(slot.endAt))}
      </p>
      <p className="truncate opacity-90">{label}</p>
    </div>
  );
}
