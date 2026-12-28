"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import StatusChangeModal from "@/components/StatusChangeModal";
import { EmptyRow, ErrorText, Modal, PageHeader, Pagination, ResourceStatusBadge } from "@/components/ui";
import { adminEquipmentApi } from "@/lib/api";
import { errorMessage } from "@/lib/api-client";
import { fullDate, parse } from "@/lib/date";
import { EQUIPMENT_TYPE_LABEL, RESOURCE_STATUS_LABEL } from "@/lib/labels";
import type { EquipmentAdmin, EquipmentType, ResourceStatus } from "@/types/api";

type Filter = { type: EquipmentType | ""; status: ResourceStatus | ""; keyword: string };
const EMPTY: Filter = { type: "", status: "", keyword: "" };

export default function AdminEquipmentPage() {
  const queryClient = useQueryClient();
  const [input, setInput] = useState<Filter>(EMPTY);
  const [filter, setFilter] = useState<Filter>(EMPTY);
  const [page, setPage] = useState(0);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<EquipmentAdmin | null>(null);

  const { data, isPending, isError, error } = useQuery({
    queryKey: ["admin-equipment", filter, page],
    queryFn: () => adminEquipmentApi.list({ ...filter, keyword: filter.keyword.trim(), page }),
    placeholderData: keepPreviousData,
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["admin-equipment"] });

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: number; status: ResourceStatus }) => adminEquipmentApi.updateStatus(id, status),
    onSuccess: () => {
      refresh();
      setEditing(null);
    },
  });
  const remove = useMutation({
    mutationFn: (id: number) => adminEquipmentApi.remove(id),
    onSuccess: refresh,
    onError: (e) => alert(errorMessage(e)),
  });

  const apply = (next: Filter) => {
    setInput(next);
    setFilter(next);
    setPage(0);
  };

  return (
    <>
      <PageHeader
        title="장비 관리"
        description="장비를 등록하고 상태를 바꾸거나 비활성화할 수 있어요"
        action={<button className="btn-primary" onClick={() => setCreating(true)}>+ 장비 등록</button>}
      />
      <form
        className="card mb-4 flex flex-wrap items-end gap-3 p-4"
        onSubmit={(e) => {
          e.preventDefault();
          apply(input);
        }}
      >
        <div className="w-36">
          <label className="label">유형</label>
          <select className="input" value={input.type} onChange={(e) => setInput({ ...input, type: e.target.value as Filter["type"] })}>
            <option value="">전체</option>
            {Object.entries(EQUIPMENT_TYPE_LABEL).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>
        <div className="w-36">
          <label className="label">상태</label>
          <select className="input" value={input.status} onChange={(e) => setInput({ ...input, status: e.target.value as Filter["status"] })}>
            <option value="">전체</option>
            {Object.entries(RESOURCE_STATUS_LABEL).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>
        <div className="w-56">
          <label className="label">검색</label>
          <input className="input" value={input.keyword} onChange={(e) => setInput({ ...input, keyword: e.target.value })} placeholder="장비명 또는 관리번호" />
        </div>
        <button type="submit" className="btn-primary">검색</button>
        <button type="button" className="btn-secondary" onClick={() => apply(EMPTY)}>초기화</button>
      </form>

      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead className="border-b border-gray-200 bg-gray-50/60">
            <tr>
              <th className="th">관리번호</th>
              <th className="th">장비명</th>
              <th className="th">유형</th>
              <th className="th">상태</th>
              <th className="th">진행 중 예약</th>
              <th className="th">등록일</th>
              <th className="th text-right">관리</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {isError ? (
              <EmptyRow colSpan={7}><span className="text-red-600">{errorMessage(error)}</span></EmptyRow>
            ) : isPending ? (
              <EmptyRow colSpan={7}>불러오는 중…</EmptyRow>
            ) : data.content.length === 0 ? (
              <EmptyRow colSpan={7}>등록된 장비가 없어요.</EmptyRow>
            ) : (
              data.content.map((item) => (
                <tr key={item.id}>
                  <td className="td font-mono text-xs text-gray-600">{item.assetNo}</td>
                  <td className="td">
                    <p className="font-medium">{item.name}</p>
                    {item.description && <p className="max-w-64 truncate text-xs text-gray-500">{item.description}</p>}
                  </td>
                  <td className="td text-gray-600">{EQUIPMENT_TYPE_LABEL[item.type]}</td>
                  <td className="td"><ResourceStatusBadge status={item.status} /></td>
                  <td className="td text-gray-600">{item.activeReservationCount > 0 ? `${item.activeReservationCount}건` : "–"}</td>
                  <td className="td whitespace-nowrap text-gray-500">{fullDate(parse(item.createdAt)).slice(0, 10)}</td>
                  <td className="td">
                    <div className="flex justify-end gap-1.5">
                      <button className="btn-secondary btn-sm" onClick={() => setEditing(item)}>상태 변경</button>
                      <button
                        className="btn-danger btn-sm"
                        disabled={remove.isPending}
                        onClick={() => confirm(`'${item.name}'을(를) 비활성화할까요? 목록과 예약 화면에서 사라져요.`) && remove.mutate(item.id)}
                      >
                        비활성화
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        {data && <Pagination page={data.page} totalPages={data.totalPages} totalLabel={`총 ${data.totalElements}대`} onChange={setPage} />}
      </div>

      {creating && <CreateModal onClose={() => setCreating(false)} onCreated={refresh} />}
      {editing && (
        <StatusChangeModal
          name={editing.name}
          current={editing.status}
          activeReservationCount={editing.activeReservationCount}
          pending={updateStatus.isPending}
          error={updateStatus.isError ? errorMessage(updateStatus.error) : null}
          onSubmit={(status) => updateStatus.mutate({ id: editing.id, status })}
          onClose={() => {
            setEditing(null);
            updateStatus.reset();
          }}
        />
      )}
    </>
  );
}

function CreateModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [form, setForm] = useState({ type: "" as EquipmentType | "", name: "", assetNo: "", description: "" });
  const [error, setError] = useState<string | null>(null);
  const create = useMutation({
    mutationFn: () =>
      adminEquipmentApi.create({
        type: form.type as EquipmentType,
        name: form.name.trim(),
        assetNo: form.assetNo.trim(),
        description: form.description.trim(),
      }),
    onSuccess: () => {
      onCreated();
      onClose();
    },
    onError: (e) => setError(errorMessage(e)),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const message = !form.type
      ? "장비 유형을 선택해 주세요."
      : !form.name.trim()
        ? "장비명을 입력해 주세요."
        : !form.assetNo.trim()
          ? "관리번호를 입력해 주세요."
          : null;
    setError(message);
    if (!message) create.mutate();
  };

  return (
    <Modal title="장비 등록" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">유형</label>
            <select className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as EquipmentType })}>
              <option value="">선택</option>
              {Object.entries(EQUIPMENT_TYPE_LABEL).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">관리번호</label>
            <input className="input" maxLength={30} value={form.assetNo} onChange={(e) => setForm({ ...form, assetNo: e.target.value })} placeholder="예: EQ-NB-008" />
          </div>
        </div>
        <div>
          <label className="label">장비명</label>
          <input className="input" maxLength={100} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="예: 맥북 프로 14 #04" />
        </div>
        <div>
          <label className="label">설명 (선택)</label>
          <textarea className="input min-h-20" maxLength={255} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="예: M3 Pro · 18GB · 충전기 포함" />
        </div>
        <ErrorText>{error}</ErrorText>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={onClose}>닫기</button>
          <button type="submit" className="btn-primary" disabled={create.isPending}>등록</button>
        </div>
      </form>
    </Modal>
  );
}
