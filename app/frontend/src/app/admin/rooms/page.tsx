"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import StatusChangeModal from "@/components/StatusChangeModal";
import { EmptyRow, ErrorText, Modal, PageHeader, ResourceStatusBadge } from "@/components/ui";
import { adminRoomApi } from "@/lib/api";
import { errorMessage } from "@/lib/api-client";
import { fullDate, parse } from "@/lib/date";
import { RESOURCE_STATUS_LABEL } from "@/lib/labels";
import type { ResourceStatus, RoomAdmin } from "@/types/api";

type Filter = { status: ResourceStatus | ""; keyword: string };
const EMPTY: Filter = { status: "", keyword: "" };

export default function AdminRoomsPage() {
  const queryClient = useQueryClient();
  const [input, setInput] = useState<Filter>(EMPTY);
  const [filter, setFilter] = useState<Filter>(EMPTY);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<RoomAdmin | null>(null);

  // 회의실 목록은 페이징 없이 전체를 받는다
  const { data, isPending, isError, error } = useQuery({
    queryKey: ["admin-rooms", filter],
    queryFn: () => adminRoomApi.list({ ...filter, keyword: filter.keyword.trim() }),
    placeholderData: keepPreviousData,
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["admin-rooms"] });

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: number; status: ResourceStatus }) => adminRoomApi.updateStatus(id, status),
    onSuccess: () => {
      refresh();
      setEditing(null);
    },
  });
  const remove = useMutation({
    mutationFn: (id: number) => adminRoomApi.remove(id),
    onSuccess: refresh,
    onError: (e) => alert(errorMessage(e)),
  });

  const apply = (next: Filter) => {
    setInput(next);
    setFilter(next);
  };

  return (
    <>
      <PageHeader
        title="회의실 관리"
        description="회의실을 등록하고 상태를 바꾸거나 비활성화할 수 있어요"
        action={<button className="btn-primary" onClick={() => setCreating(true)}>+ 회의실 등록</button>}
      />
      <form
        className="card mb-4 flex flex-wrap items-end gap-3 p-4"
        onSubmit={(e) => {
          e.preventDefault();
          apply(input);
        }}
      >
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
          <input className="input" value={input.keyword} onChange={(e) => setInput({ ...input, keyword: e.target.value })} placeholder="회의실명" />
        </div>
        <button type="submit" className="btn-primary">검색</button>
        <button type="button" className="btn-secondary" onClick={() => apply(EMPTY)}>초기화</button>
      </form>

      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead className="border-b border-gray-200 bg-gray-50/60">
            <tr>
              <th className="th">회의실명</th>
              <th className="th">위치</th>
              <th className="th">수용 인원</th>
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
            ) : data.length === 0 ? (
              <EmptyRow colSpan={7}>등록된 회의실이 없어요.</EmptyRow>
            ) : (
              data.map((room) => (
                <tr key={room.id}>
                  <td className="td font-medium">{room.name}</td>
                  <td className="td text-gray-600">{room.location}</td>
                  <td className="td text-gray-600">{room.capacity}명</td>
                  <td className="td"><ResourceStatusBadge status={room.status} /></td>
                  <td className="td text-gray-600">{room.activeReservationCount > 0 ? `${room.activeReservationCount}건` : "–"}</td>
                  <td className="td whitespace-nowrap text-gray-500">{fullDate(parse(room.createdAt)).slice(0, 10)}</td>
                  <td className="td">
                    <div className="flex justify-end gap-1.5">
                      <button className="btn-secondary btn-sm" onClick={() => setEditing(room)}>상태 변경</button>
                      <button
                        className="btn-danger btn-sm"
                        disabled={remove.isPending}
                        onClick={() => confirm(`'${room.name}'을(를) 비활성화할까요? 목록과 예약 화면에서 사라져요.`) && remove.mutate(room.id)}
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
        {data && <p className="border-t border-gray-100 px-4 py-3 text-sm text-gray-500">총 {data.length}개</p>}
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
  const [form, setForm] = useState({ name: "", location: "", capacity: "" });
  const [error, setError] = useState<string | null>(null);
  const create = useMutation({
    mutationFn: () => adminRoomApi.create({ name: form.name.trim(), location: form.location.trim(), capacity: Number(form.capacity) }),
    onSuccess: () => {
      onCreated();
      onClose();
    },
    onError: (e) => setError(errorMessage(e)),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const message = !form.name.trim()
      ? "회의실명을 입력해 주세요."
      : !form.location.trim()
        ? "위치를 입력해 주세요."
        : !(Number.isInteger(Number(form.capacity)) && Number(form.capacity) > 0)
          ? "수용 인원은 1 이상의 숫자로 입력해 주세요."
          : null;
    setError(message);
    if (!message) create.mutate();
  };

  return (
    <Modal title="회의실 등록" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="label">회의실명</label>
          <input className="input" maxLength={100} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="예: 회의실 E" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">위치</label>
            <input className="input" maxLength={100} value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="예: 3층 동편" />
          </div>
          <div>
            <label className="label">수용 인원</label>
            <input type="number" min={1} className="input" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} placeholder="예: 8" />
          </div>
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
