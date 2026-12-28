"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import DayTimeline from "@/components/DayTimeline";
import { Badge, ErrorText, ReservationBadge, ResourceStatusBadge } from "@/components/ui";
import { useAdminReservationActions } from "@/hooks/useAdminReservationActions";
import { adminReservationApi, equipmentApi, roomApi } from "@/lib/api";
import { errorMessage } from "@/lib/api-client";
import { duration, fullDate, koreanDate, parse, period, startOfDay, time, toDateParam } from "@/lib/date";
import { EQUIPMENT_TYPE_LABEL, RESERVATION_STATUS_LABEL } from "@/lib/labels";
import { canApprove, canCompleteReturn, canNoShow, canReject, overdueDays } from "@/lib/reservation";
import type { ReservationDetail, ReservationSlot } from "@/types/api";

// 정적 빌드는 동적 라우트(/detail/[id])를 쓸 수 없어 ?id= 쿼리스트링으로 받는다
export default function ReservationDetailPage() {
  return (
    <Suspense>
      <Detail />
    </Suspense>
  );
}

function Detail() {
  const id = Number(useSearchParams().get("id"));
  const { data: r, isPending, isError, error } = useQuery({
    queryKey: ["admin-reservation", id],
    queryFn: () => adminReservationApi.detail(id),
    enabled: id > 0,
  });

  if (!(id > 0)) return <p className="text-sm text-gray-500">잘못된 주소예요.</p>;
  if (isError) return <p className="text-sm text-red-600">{errorMessage(error)}</p>;
  if (isPending) return <p className="text-sm text-gray-400">불러오는 중…</p>;

  const overdue = overdueDays(r);
  const subtitle =
    r.resourceType === "EQUIPMENT"
      ? `장비 · ${r.equipmentType ? EQUIPMENT_TYPE_LABEL[r.equipmentType] : ""} · ${r.assetNo}`
      : `회의실 · ${r.location} · ${r.capacity}인`;

  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">예약 상세</h1>
        <p className="mt-1.5 text-sm text-gray-500">
          <Link href="/admin/reservations" className="hover:underline">예약 관리</Link> › 예약 #{r.id}
        </p>
      </div>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <section className="card p-6">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold">{r.resourceName}</h2>
                <p className="mt-1 text-sm text-gray-500">{subtitle}</p>
              </div>
              <div className="flex gap-1.5">
                <ReservationBadge status={r.status} />
                {overdue !== null && <Badge tone="red">반납 지연{overdue > 0 ? ` ${overdue}일` : ""}</Badge>}
              </div>
            </div>
            <dl className="grid grid-cols-[110px_1fr] gap-y-3 text-sm">
              <Info label="예약 번호">#{r.id}</Info>
              <Info label="신청일">{fullDate(parse(r.createdAt))} {time(parse(r.createdAt))}</Info>
              <Info label="사용 일시">{period(r.startAt, r.endAt)}</Info>
              <Info label="사용 시간">{duration(r.startAt, r.endAt)}</Info>
              <Info label="사용 목적">{r.purpose}</Info>
              <Info label={r.resourceType === "EQUIPMENT" ? "장비 상태" : "회의실 상태"}><ResourceStatusBadge status={r.resourceStatus} /></Info>
              {r.rejectReason && <Info label="반려 사유"><span className="text-red-600">{r.rejectReason}</span></Info>}
              {r.returnNote && <Info label="반납 기타사항">{r.returnNote}</Info>}
            </dl>
          </section>

          <section className="card p-6">
            <h3 className="mb-4 font-bold">신청자 정보</h3>
            <dl className="grid grid-cols-[110px_1fr] gap-y-3 text-sm">
              <Info label="이름">{r.userName}</Info>
              <Info label="사번">{r.employeeNo}</Info>
              <Info label="아이디">{r.loginId}</Info>
            </dl>
          </section>

          <SameDayTimeline reservation={r} />

          <section className="card p-6">
            <h3 className="mb-4 font-bold">처리 이력</h3>
            <ol className="space-y-3 border-l-2 border-gray-100 pl-4">
              {r.histories.map((h, i) => (
                <li key={i} className="relative text-sm">
                  <span className="absolute top-1.5 -left-[21px] h-2 w-2 rounded-full bg-brand-500" />
                  <p className="text-xs text-gray-400">
                    {fullDate(parse(h.createdAt))} {time(parse(h.createdAt))}
                  </p>
                  <p className="mt-0.5">
                    {h.fromStatus === null ? "예약 신청" : RESERVATION_STATUS_LABEL[h.toStatus]} · {h.actorName}
                  </p>
                  {h.note && <p className="mt-0.5 text-gray-500">{h.note}</p>}
                </li>
              ))}
            </ol>
          </section>
        </div>
        <ActionPanel reservation={r} />
      </div>
    </>
  );
}

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <dt className="text-gray-500">{label}</dt>
      <dd className="break-all">{children}</dd>
    </>
  );
}

/** 같은 장비·회의실의 사용 시작일 예약 현황. 이 예약과 겹치는 다른 예약이 있는지 보여준다 */
function SameDayTimeline({ reservation: r }: { reservation: ReservationDetail }) {
  const day = startOfDay(parse(r.startAt));
  const date = toDateParam(day);
  const { data: slots } = useQuery({
    queryKey: ["admin-reservation", r.id, "timeline", date],
    queryFn: async (): Promise<ReservationSlot[]> =>
      r.resourceType === "EQUIPMENT"
        ? equipmentApi.timeline(r.resourceId, date)
        : ((await roomApi.timeline(date)).find((room) => room.roomId === r.resourceId)?.slots ?? []),
  });
  // 타임라인에는 이 예약 자신도 들어 있으므로 시각이 같은 한 건을 빼고 겹침을 센다
  const others = (slots ?? []).filter((s) => !(s.startAt === r.startAt && s.endAt === r.endAt));
  const overlaps = others.filter((s) => s.startAt < r.endAt && s.endAt > r.startAt);

  return (
    <section className="card p-6">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="font-bold">
          같은 {r.resourceType === "EQUIPMENT" ? "장비" : "회의실"}의 {koreanDate(day)} 예약 현황
        </h3>
        {slots && (overlaps.length > 0 ? <Badge tone="red">겹치는 예약 {overlaps.length}건</Badge> : <Badge tone="green">겹치는 예약 없음</Badge>)}
      </div>
      <DayTimeline date={day} slots={others} selected={{ startAt: r.startAt, endAt: r.endAt }} />
    </section>
  );
}

function ActionPanel({ reservation: r }: { reservation: ReservationDetail }) {
  const { approve, reject, completeReturn, noShow } = useAdminReservationActions();
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  return (
    <aside className="card h-fit space-y-6 p-6 xl:sticky xl:top-10">
      <h3 className="font-bold">예약 처리</h3>
      <div className="space-y-3">
        <button
          className="btn-primary w-full"
          disabled={!canApprove(r) || approve.isPending}
          onClick={() => confirm("이 예약을 승인할까요?") && approve.mutate(r.id)}
        >
          승인
        </button>
        <div>
          <label className="label">
            반려 사유 <span className="text-red-500">*</span>
          </label>
          <textarea
            className="input min-h-20"
            maxLength={255}
            disabled={!canReject(r)}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="반려 사유를 입력하세요 (필수)"
          />
          <ErrorText>{error}</ErrorText>
          <button
            className="btn-danger mt-2 w-full"
            disabled={!canReject(r) || reject.isPending}
            onClick={() => {
              if (!reason.trim()) return setError("반려 사유를 입력해 주세요.");
              setError(null);
              reject.mutate({ id: r.id, reason: reason.trim() });
            }}
          >
            반려
          </button>
        </div>
      </div>

      <div className="border-t border-gray-100 pt-6">
        <p className="mb-3 flex items-center justify-between text-sm font-medium">
          반납 완료 처리
          {!canCompleteReturn(r) && <span className="text-xs font-normal text-gray-400">반납 신청 후 활성화</span>}
        </p>
        <label className="label">기타사항 (파손·분실 등)</label>
        <textarea
          className="input min-h-20"
          maxLength={255}
          disabled={!canCompleteReturn(r)}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="예: 충전기 케이블 피복 손상"
        />
        <button
          className="btn-primary mt-2 w-full"
          disabled={!canCompleteReturn(r) || completeReturn.isPending}
          onClick={() => completeReturn.mutate({ id: r.id, note: note.trim() })}
        >
          반납 완료
        </button>
      </div>

      <div className="border-t border-gray-100 pt-6">
        <button
          className="btn-secondary w-full"
          disabled={!canNoShow(r) || noShow.isPending}
          onClick={() => confirm("미방문으로 처리할까요?") && noShow.mutate(r.id)}
        >
          미방문 처리
        </button>
        <p className="mt-2 text-xs text-gray-400">승인된 예약의 사용 시작 시각이 지난 뒤에 처리할 수 있어요.</p>
      </div>
    </aside>
  );
}
