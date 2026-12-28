"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import MyReservationAction from "@/components/MyReservationAction";
import { Chip, ReservationBadge } from "@/components/ui";
import { useMe } from "@/hooks/useMe";
import { reservationApi } from "@/lib/api";
import { addDays, isSameDay, monthDay, monthDayWeek, parse, startOfDay, time, weekday } from "@/lib/date";
import { ACTIVE_STATUSES, RESOURCE_TYPE_LABEL } from "@/lib/labels";
import type { MyReservation } from "@/types/api";

export default function DashboardPage() {
  const { data: me } = useMe();
  // 대시보드 전용 API가 없어 현재 예약을 한 번에 받아 화면에서 나눈다. 개인 예약이라 100건이면 충분하다
  const { data, isPending } = useQuery({
    queryKey: ["my-reservations", "dashboard"],
    queryFn: () => reservationApi.mine({ period: "current", size: 100, sort: "startAt,asc" }),
  });

  const now = new Date();
  const todayStart = startOfDay(now);
  const tomorrowStart = addDays(todayStart, 1);
  const active = (data?.content ?? []).filter((r) => ACTIVE_STATUSES.includes(r.status));
  const today = active.filter((r) => parse(r.startAt) < tomorrowStart && parse(r.endAt) > todayStart);
  const pending = active.filter((r) => r.status === "PENDING");
  const needReturn = active.filter(
    (r) => r.resourceType === "EQUIPMENT" && r.status === "APPROVED" && parse(r.startAt) <= now,
  );
  const upcoming = active.filter((r) => parse(r.startAt) >= tomorrowStart);

  const endText = (r: MyReservation) => {
    const end = parse(r.endAt);
    return `${isSameDay(end, now) ? "오늘" : monthDayWeek(end)} ${time(end)} 종료`;
  };

  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">안녕하세요, {me?.name}님</h1>
      <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <SummaryCard
          title="오늘 예약"
          count={today.length}
          sub={today[0] ? `${time(parse(today[0].startAt))} ${today[0].resourceName}${today.length > 1 ? ` 외 ${today.length - 1}건` : ""}` : "오늘 예약이 없어요"}
        />
        <SummaryCard title="승인 대기" count={pending.length} sub="총무팀 확인 중" />
        <SummaryCard
          title="반납 필요"
          count={needReturn.length}
          sub={needReturn[0] ? `${needReturn[0].resourceName} · ${endText(needReturn[0])}` : "반납할 장비가 없어요"}
          highlight={needReturn.length > 0}
        />
        <SummaryCard title="다가오는 예약" count={upcoming.length} sub="오늘 이후 시작 예정" />
      </div>

      <section className="card p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-bold">오늘 · 다가오는 내 예약</h2>
          <Link href="/my/reservations" className="text-sm text-brand-600 hover:underline">
            전체 보기 →
          </Link>
        </div>
        {isPending ? (
          <p className="py-12 text-center text-sm text-gray-400">불러오는 중…</p>
        ) : active.length === 0 ? (
          <div className="py-12 text-center text-sm text-gray-400">
            예정된 예약이 없어요.{" "}
            <Link href="/equipment" className="text-brand-600 hover:underline">장비</Link>나{" "}
            <Link href="/rooms" className="text-brand-600 hover:underline">회의실</Link>을 예약해 보세요.
          </div>
        ) : (
          <ul className="space-y-3">
            {active.map((r) => (
              <ReservationRow key={r.id} reservation={r} isToday={today.includes(r)} />
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function SummaryCard({ title, count, sub, highlight }: { title: string; count: number; sub: string; highlight?: boolean }) {
  return (
    <div className={`rounded-xl border p-5 ${highlight ? "border-brand-500 bg-brand-50" : "border-gray-200 bg-white"}`}>
      <p className="text-sm text-gray-600">{title}</p>
      <p className="mt-2 mb-2">
        <span className={`text-3xl font-bold ${highlight ? "text-brand-600" : ""}`}>{count}</span>
        <span className="ml-1 text-sm text-gray-500">건</span>
      </p>
      <p className="truncate text-xs text-gray-400">{sub}</p>
    </div>
  );
}

function ReservationRow({ reservation: r, isToday }: { reservation: MyReservation; isToday: boolean }) {
  const start = parse(r.startAt);
  const end = parse(r.endAt);
  // 이미 시작한 여러 날 예약은 시작 시각보다 언제까지인지가 중요해 종료 일시를 보여준다
  const timeText = isSameDay(start, end)
    ? `${time(start)} – ${time(end)}`
    : start <= new Date()
      ? `~ ${monthDayWeek(end)} ${time(end)}`
      : `${time(start)} – ${monthDayWeek(end)} ${time(end)}`;
  return (
    <li className="flex items-center gap-4 rounded-xl border border-gray-200 px-4 py-3.5">
      <div
        className={`flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-lg ${
          isToday ? "bg-brand-500 text-white" : "bg-gray-100 text-gray-700"
        }`}
      >
        <span className="text-sm font-semibold">{monthDay(start)}</span>
        <span className="text-xs opacity-80">{isToday ? "오늘" : weekday(start)}</span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 font-medium">
          <span className="truncate">{r.resourceName}</span>
          <Chip>{RESOURCE_TYPE_LABEL[r.resourceType]}</Chip>
        </p>
        <p className="mt-1 truncate text-sm text-gray-500">
          {timeText} · {r.purpose}
        </p>
      </div>
      <ReservationBadge status={r.status} />
      <div className="w-24 text-right">
        <MyReservationAction reservation={r} />
      </div>
    </li>
  );
}
