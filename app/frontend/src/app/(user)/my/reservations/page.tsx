"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import MyReservationAction from "@/components/MyReservationAction";
import { Chip, EmptyRow, PageHeader, Pagination, ReservationBadge, Tabs } from "@/components/ui";
import { reservationApi } from "@/lib/api";
import { errorMessage } from "@/lib/api-client";
import { period as periodText } from "@/lib/date";
import { RESOURCE_TYPE_LABEL } from "@/lib/labels";
import type { ResourceType } from "@/types/api";

export default function MyReservationsPage() {
  const [period, setPeriod] = useState<"current" | "past">("current");
  const [resourceType, setResourceType] = useState<ResourceType | "">("");
  const [page, setPage] = useState(0);

  const { data, isPending, isError, error } = useQuery({
    queryKey: ["my-reservations", period, resourceType, page],
    queryFn: () => reservationApi.mine({ period, resourceType, page }),
    placeholderData: keepPreviousData,
  });

  return (
    <>
      <PageHeader title="내 예약 내역" description="신청한 예약을 확인하고 취소하거나 반납 신청할 수 있어요" />
      <div className="mb-4 flex items-center justify-between">
        <Tabs
          value={period}
          options={[{ value: "current", label: "현재 예약" }, { value: "past", label: "지난 예약" }]}
          onChange={(v) => {
            setPeriod(v);
            setPage(0);
          }}
        />
        <Tabs
          value={resourceType}
          options={[{ value: "", label: "전체" }, { value: "EQUIPMENT", label: "장비" }, { value: "ROOM", label: "회의실" }]}
          onChange={(v) => {
            setResourceType(v);
            setPage(0);
          }}
        />
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead className="border-b border-gray-200 bg-gray-50/60">
            <tr>
              <th className="th">구분</th>
              <th className="th">대상</th>
              <th className="th">사용 목적</th>
              <th className="th">사용 일시</th>
              <th className="th">상태</th>
              <th className="th text-right">관리</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {isError ? (
              <EmptyRow colSpan={6}><span className="text-red-600">{errorMessage(error)}</span></EmptyRow>
            ) : isPending ? (
              <EmptyRow colSpan={6}>불러오는 중…</EmptyRow>
            ) : data.content.length === 0 ? (
              <EmptyRow colSpan={6}>{period === "current" ? "진행 중인 예약이 없어요." : "지난 예약이 없어요."}</EmptyRow>
            ) : (
              data.content.map((r) => (
                <tr key={r.id}>
                  <td className="td"><Chip>{RESOURCE_TYPE_LABEL[r.resourceType]}</Chip></td>
                  <td className="td">
                    <p className="font-medium">{r.resourceName}</p>
                    <p className="text-xs text-gray-500">{r.resourceType === "EQUIPMENT" ? r.assetNo : `${r.location} · ${r.capacity}인`}</p>
                  </td>
                  <td className="td max-w-56 truncate text-gray-600" title={r.purpose}>{r.purpose}</td>
                  <td className="td whitespace-nowrap text-gray-600">{periodText(r.startAt, r.endAt)}</td>
                  <td className="td">
                    <ReservationBadge status={r.status} />
                    {r.rejectReason && <p className="mt-1 max-w-48 truncate text-xs text-red-500" title={r.rejectReason}>사유: {r.rejectReason}</p>}
                  </td>
                  <td className="td text-right"><MyReservationAction reservation={r} /></td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        {data && <Pagination page={data.page} totalPages={data.totalPages} totalLabel={`총 ${data.totalElements}건`} onChange={setPage} />}
      </div>
    </>
  );
}
