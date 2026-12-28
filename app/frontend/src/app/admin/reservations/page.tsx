"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { RejectModal, ReturnModal } from "@/components/AdminReservationModals";
import { Badge, Chip, EmptyRow, PageHeader, Pagination, ReservationBadge } from "@/components/ui";
import { useAdminReservationActions } from "@/hooks/useAdminReservationActions";
import { adminReservationApi } from "@/lib/api";
import { errorMessage } from "@/lib/api-client";
import { addDays, monthDay, parse, period, toDateTimeParam } from "@/lib/date";
import { RESERVATION_STATUS_LABEL, RESOURCE_TYPE_LABEL } from "@/lib/labels";
import { canApprove, canCompleteReturn, canNoShow, canReject, overdueDays } from "@/lib/reservation";
import type { AdminReservation, ReservationStatus, ResourceType } from "@/types/api";

type Filter = { resourceType: ResourceType | ""; status: ReservationStatus | ""; fromDate: string; toDate: string; userName: string };
const EMPTY: Filter = { resourceType: "", status: "", fromDate: "", toDate: "", userName: "" };

export default function AdminReservationsPage() {
  const [input, setInput] = useState<Filter>(EMPTY);
  const [filter, setFilter] = useState<Filter>(EMPTY);
  const [page, setPage] = useState(0);
  const [modal, setModal] = useState<{ type: "reject" | "return"; id: number } | null>(null);

  const apply = (next: Filter) => {
    setInput(next);
    setFilter(next);
    setPage(0);
  };

  const { data: summary } = useQuery({ queryKey: ["admin-summary"], queryFn: adminReservationApi.summary });
  const { data, isPending, isError, error } = useQuery({
    queryKey: ["admin-reservations", filter, page],
    queryFn: () =>
      adminReservationApi.list({
        resourceType: filter.resourceType,
        status: filter.status,
        // 날짜로 고른 기간을 하루 단위로 넓혀, 종료일 당일까지 포함되게 다음 날 0시까지로 보낸다
        from: filter.fromDate && toDateTimeParam(new Date(`${filter.fromDate}T00:00`)),
        to: filter.toDate && toDateTimeParam(addDays(new Date(`${filter.toDate}T00:00`), 1)),
        userName: filter.userName.trim(),
        page,
      }),
    placeholderData: keepPreviousData,
  });

  return (
    <>
      <PageHeader title="예약 관리" description="장비·회의실 예약을 승인·반려하고 반납과 미방문을 처리하세요" />
      <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <SummaryCard title="승인 대기" count={summary?.pendingCount} tone="text-brand-600" onClick={() => apply({ ...EMPTY, status: "PENDING" })} />
        <SummaryCard title="반납 확인 대기" count={summary?.returnRequestedCount} tone="text-blue-600" onClick={() => apply({ ...EMPTY, status: "RETURN_REQUESTED" })} />
        <SummaryCard title="반납 지연" count={summary?.overdueCount} tone="text-red-600" />
        <SummaryCard title="오늘 이용" count={summary?.todayCount} tone="text-gray-900" />
      </div>

      <form
        className="card mb-4 flex flex-wrap items-end gap-3 p-4"
        onSubmit={(e) => {
          e.preventDefault();
          apply(input);
        }}
      >
        <div className="w-32">
          <label className="label">구분</label>
          <select className="input" value={input.resourceType} onChange={(e) => setInput({ ...input, resourceType: e.target.value as Filter["resourceType"] })}>
            <option value="">전체</option>
            <option value="EQUIPMENT">장비</option>
            <option value="ROOM">회의실</option>
          </select>
        </div>
        <div className="w-40">
          <label className="label">상태</label>
          <select className="input" value={input.status} onChange={(e) => setInput({ ...input, status: e.target.value as Filter["status"] })}>
            <option value="">전체</option>
            {Object.entries(RESERVATION_STATUS_LABEL).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">사용 기간</label>
          <div className="flex items-center gap-1.5">
            <input type="date" className="input w-40" value={input.fromDate} onChange={(e) => setInput({ ...input, fromDate: e.target.value })} />
            <span className="text-gray-400">~</span>
            <input type="date" className="input w-40" value={input.toDate} onChange={(e) => setInput({ ...input, toDate: e.target.value })} />
          </div>
        </div>
        <div className="w-40">
          <label className="label">신청자</label>
          <input className="input" value={input.userName} onChange={(e) => setInput({ ...input, userName: e.target.value })} placeholder="이름" />
        </div>
        <button type="submit" className="btn-primary">검색</button>
        <button type="button" className="btn-secondary" onClick={() => apply(EMPTY)}>초기화</button>
      </form>

      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead className="border-b border-gray-200 bg-gray-50/60">
            <tr>
              <th className="th">신청일</th>
              <th className="th">구분</th>
              <th className="th">대상</th>
              <th className="th">신청자</th>
              <th className="th">사용 일시</th>
              <th className="th">상태</th>
              <th className="th text-right">처리</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {isError ? (
              <EmptyRow colSpan={7}><span className="text-red-600">{errorMessage(error)}</span></EmptyRow>
            ) : isPending ? (
              <EmptyRow colSpan={7}>불러오는 중…</EmptyRow>
            ) : data.content.length === 0 ? (
              <EmptyRow colSpan={7}>조건에 맞는 예약이 없어요.</EmptyRow>
            ) : (
              data.content.map((r) => <Row key={r.id} reservation={r} onModal={setModal} />)
            )}
          </tbody>
        </table>
        {data && <Pagination page={data.page} totalPages={data.totalPages} totalLabel={`총 ${data.totalElements}건`} onChange={setPage} />}
      </div>

      {modal?.type === "reject" && <RejectModal id={modal.id} onClose={() => setModal(null)} />}
      {modal?.type === "return" && <ReturnModal id={modal.id} onClose={() => setModal(null)} />}
    </>
  );
}

function SummaryCard({ title, count, tone, onClick }: { title: string; count?: number; tone: string; onClick?: () => void }) {
  return (
    <button
      type="button"
      disabled={!onClick}
      onClick={onClick}
      className="card p-5 text-left enabled:hover:border-brand-500 disabled:cursor-default"
    >
      <p className="text-sm text-gray-600">{title}</p>
      <p className="mt-2">
        <span className={`text-3xl font-bold ${tone}`}>{count ?? "-"}</span>
        <span className="ml-1 text-sm text-gray-500">건</span>
      </p>
    </button>
  );
}

function Row({
  reservation: r,
  onModal,
}: {
  reservation: AdminReservation;
  onModal: (modal: { type: "reject" | "return"; id: number }) => void;
}) {
  const { approve, noShow } = useAdminReservationActions();
  const overdue = overdueDays(r);
  const detailHref = `/admin/reservations/detail?id=${r.id}`;
  return (
    <tr className="hover:bg-gray-50/60">
      <td className="td text-gray-500">{monthDay(parse(r.createdAt))}</td>
      <td className="td"><Chip>{RESOURCE_TYPE_LABEL[r.resourceType]}</Chip></td>
      <td className="td">
        <Link href={detailHref} className="font-medium hover:text-brand-600 hover:underline">{r.resourceName}</Link>
        <p className="text-xs text-gray-500">{r.resourceType === "EQUIPMENT" ? r.assetNo : `${r.location} · ${r.capacity}인`}</p>
      </td>
      <td className="td">
        <p>{r.userName}</p>
        <p className="text-xs text-gray-500">{r.employeeNo}</p>
      </td>
      <td className="td whitespace-nowrap text-gray-600">{period(r.startAt, r.endAt)}</td>
      <td className="td">
        {overdue !== null ? <Badge tone="red">반납 지연{overdue > 0 ? ` ${overdue}일` : ""}</Badge> : <ReservationBadge status={r.status} />}
      </td>
      <td className="td">
        <div className="flex justify-end gap-1.5">
          {canApprove(r) && (
            <button className="btn-primary btn-sm" disabled={approve.isPending} onClick={() => confirm("이 예약을 승인할까요?") && approve.mutate(r.id)}>
              승인
            </button>
          )}
          {canReject(r) && <button className="btn-danger btn-sm" onClick={() => onModal({ type: "reject", id: r.id })}>반려</button>}
          {canCompleteReturn(r) && <button className="btn-primary btn-sm" onClick={() => onModal({ type: "return", id: r.id })}>반납 완료</button>}
          {canNoShow(r) && (
            <button className="btn-secondary btn-sm" disabled={noShow.isPending} onClick={() => confirm("미방문으로 처리할까요?") && noShow.mutate(r.id)}>
              미방문
            </button>
          )}
          <Link href={detailHref} className="btn-secondary btn-sm">상세</Link>
        </div>
      </td>
    </tr>
  );
}
