"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import DayTimeline, { TimelineLegend } from "@/components/DayTimeline";
import { ErrorText, Modal, PageHeader, Pagination } from "@/components/ui";
import { equipmentApi, reservationApi } from "@/lib/api";
import { errorMessage } from "@/lib/api-client";
import { fromInputDateTime, koreanDate, startOfDay, toDateParam } from "@/lib/date";
import { EQUIPMENT_TYPE_LABEL } from "@/lib/labels";
import type { Equipment, EquipmentType } from "@/types/api";

type Filter = { type: EquipmentType | ""; name: string; from: string; to: string };
const EMPTY: Filter = { type: "", name: "", from: "", to: "" };

/** 백엔드 검증(둘 다 있거나 둘 다 없음, 시작 < 종료, 시작이 미래)을 미리 확인한다 */
function validatePeriod(from: string, to: string) {
  if (!from && !to) return null;
  if (!from || !to) return "시작 일시와 종료 일시를 모두 입력해 주세요.";
  if (from >= to) return "종료 일시는 시작 일시보다 늦어야 해요.";
  if (new Date(from) <= new Date()) return "시작 일시는 현재 시각 이후여야 해요.";
  return null;
}

export default function EquipmentPage() {
  const [input, setInput] = useState<Filter>(EMPTY);
  const [filter, setFilter] = useState<Filter>(EMPTY);
  const [page, setPage] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [target, setTarget] = useState<Equipment | null>(null);

  const { data, isPending, isError, error: loadError } = useQuery({
    queryKey: ["equipment", filter, page],
    queryFn: () =>
      equipmentApi.available({
        type: filter.type,
        name: filter.name.trim(),
        from: filter.from && fromInputDateTime(filter.from),
        to: filter.to && fromInputDateTime(filter.to),
        page,
      }),
    placeholderData: keepPreviousData,
  });

  const search = (e: React.FormEvent) => {
    e.preventDefault();
    const message = validatePeriod(input.from, input.to);
    setError(message);
    if (message) return;
    setFilter(input);
    setPage(0);
  };

  return (
    <>
      <PageHeader title="장비 예약" description="사용할 시간을 고르면 그 시간에 비어 있는 장비만 보여드려요" />
      <form onSubmit={search} className="card mb-6 flex flex-wrap items-end gap-3 p-4">
        <div className="w-36">
          <label className="label">유형</label>
          <select className="input" value={input.type} onChange={(e) => setInput({ ...input, type: e.target.value as Filter["type"] })}>
            <option value="">전체</option>
            {Object.entries(EQUIPMENT_TYPE_LABEL).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>
        <div className="w-48">
          <label className="label">장비명</label>
          <input className="input" value={input.name} onChange={(e) => setInput({ ...input, name: e.target.value })} placeholder="예: 맥북" />
        </div>
        <div className="w-52">
          <label className="label">시작 일시</label>
          <input type="datetime-local" className="input" value={input.from} onChange={(e) => setInput({ ...input, from: e.target.value })} />
        </div>
        <div className="w-52">
          <label className="label">종료 일시</label>
          <input type="datetime-local" className="input" value={input.to} onChange={(e) => setInput({ ...input, to: e.target.value })} />
        </div>
        <button type="submit" className="btn-primary">검색</button>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => {
            setInput(EMPTY);
            setFilter(EMPTY);
            setPage(0);
            setError(null);
          }}
        >
          초기화
        </button>
        <div className="basis-full">
          <ErrorText>{error}</ErrorText>
          {!error && !filter.from && (
            <p className="text-xs text-gray-400">시간을 고르지 않으면 예약 가능한 모든 장비를 보여드려요. 예약 시 시간대가 겹치면 신청할 수 없어요.</p>
          )}
        </div>
      </form>

      {isError ? (
        <p className="card py-16 text-center text-sm text-red-600">{errorMessage(loadError)}</p>
      ) : isPending ? (
        <p className="py-16 text-center text-sm text-gray-400">불러오는 중…</p>
      ) : data.content.length === 0 ? (
        <p className="card py-16 text-center text-sm text-gray-400">조건에 맞는 장비가 없어요.</p>
      ) : (
        <div className="card overflow-hidden">
          <ul className="grid grid-cols-1 gap-4 p-4 md:grid-cols-2 xl:grid-cols-3">
            {data.content.map((item) => (
              <li key={item.id} className="flex flex-col rounded-xl border border-gray-200 p-5">
                <p className="font-semibold">{item.name}</p>
                <p className="mt-1 text-xs text-gray-500">
                  {EQUIPMENT_TYPE_LABEL[item.type]} · {item.assetNo}
                </p>
                <p className="mt-3 line-clamp-2 min-h-10 text-sm text-gray-600">{item.description || "설명 없음"}</p>
                <button className="btn-primary mt-4 self-end" onClick={() => setTarget(item)}>
                  예약 신청
                </button>
              </li>
            ))}
          </ul>
          <Pagination page={data.page} totalPages={data.totalPages} totalLabel={`총 ${data.totalElements}대`} onChange={setPage} />
        </div>
      )}

      {target && (
        <ReserveModal equipment={target} initialFrom={filter.from} initialTo={filter.to} onClose={() => setTarget(null)} />
      )}
    </>
  );
}

function ReserveModal({
  equipment,
  initialFrom,
  initialTo,
  onClose,
}: {
  equipment: Equipment;
  initialFrom: string;
  initialTo: string;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);
  const [purpose, setPurpose] = useState("");
  const [error, setError] = useState<string | null>(null);

  // 예약 현황은 시작 일시의 날짜 기준, 아직 고르지 않았으면 오늘
  const day = startOfDay(from ? new Date(from) : new Date());
  const { data: slots } = useQuery({
    queryKey: ["equipment-timeline", equipment.id, toDateParam(day)],
    queryFn: () => equipmentApi.timeline(equipment.id, toDateParam(day)),
  });

  const reserve = useMutation({
    mutationFn: () =>
      reservationApi.create({
        resourceType: "EQUIPMENT",
        resourceId: equipment.id,
        purpose: purpose.trim(),
        startAt: fromInputDateTime(from),
        endAt: fromInputDateTime(to),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["equipment"] });
      queryClient.invalidateQueries({ queryKey: ["equipment-timeline", equipment.id] });
      queryClient.invalidateQueries({ queryKey: ["my-reservations"] });
      alert("예약 신청이 완료되었어요. 관리자가 승인하면 예약이 확정돼요.");
      onClose();
    },
    onError: (e) => setError(errorMessage(e)),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const message = (!from || !to ? "시작 일시와 종료 일시를 입력해 주세요." : validatePeriod(from, to)) ?? (!purpose.trim() ? "사용 목적을 입력해 주세요." : null);
    setError(message);
    if (!message) reserve.mutate();
  };

  return (
    <Modal title="예약 신청" onClose={onClose}>
      <div className="mb-5 rounded-lg bg-gray-50 px-4 py-3">
        <p className="font-semibold">{equipment.name}</p>
        <p className="mt-0.5 text-xs text-gray-500">
          {EQUIPMENT_TYPE_LABEL[equipment.type]} · {equipment.assetNo}
        </p>
      </div>
      <div className="mb-5">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-sm font-medium">{koreanDate(day)} 이 장비의 예약 현황</p>
          <TimelineLegend items={[{ className: "bg-gray-400/80", label: "예약됨" }, { className: "border-2 border-brand-500 bg-brand-500/30", label: "내가 선택" }]} />
        </div>
        <DayTimeline date={day} slots={slots ?? []} selected={from && to && from < to ? { startAt: from, endAt: to } : undefined} />
      </div>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">시작 일시</label>
            <input type="datetime-local" className="input" value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div>
            <label className="label">종료 일시</label>
            <input type="datetime-local" className="input" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
        </div>
        <div>
          <label className="label">사용 목적</label>
          <textarea className="input min-h-20" maxLength={255} value={purpose} onChange={(e) => setPurpose(e.target.value)} placeholder="예: 고객사 시연" />
        </div>
        <ErrorText>{error}</ErrorText>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={onClose}>닫기</button>
          <button type="submit" className="btn-primary" disabled={reserve.isPending}>신청하기</button>
        </div>
      </form>
    </Modal>
  );
}
