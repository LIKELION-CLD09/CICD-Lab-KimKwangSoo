"use client";

import { useState } from "react";
import { ErrorText, Modal } from "@/components/ui";
import { RESOURCE_STATUS_LABEL } from "@/lib/labels";
import type { ResourceStatus } from "@/types/api";

/**
 * 장비·회의실 상태 변경 모달.
 * 상태를 바꿔도 기존 예약은 그대로 남으므로, 진행 중 예약이 있으면 미리 알려준다.
 */
export default function StatusChangeModal({
  name,
  current,
  activeReservationCount,
  pending,
  error,
  onSubmit,
  onClose,
}: {
  name: string;
  current: ResourceStatus;
  activeReservationCount: number;
  pending: boolean;
  error: string | null;
  onSubmit: (status: ResourceStatus) => void;
  onClose: () => void;
}) {
  const [status, setStatus] = useState(current);
  return (
    <Modal title={`상태 변경 · ${name}`} onClose={onClose} width="max-w-md">
      <div className="space-y-2">
        {(Object.keys(RESOURCE_STATUS_LABEL) as ResourceStatus[]).map((value) => (
          <label
            key={value}
            className={`flex cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 text-sm ${
              status === value ? "border-brand-500 bg-brand-50" : "border-gray-200"
            }`}
          >
            <input type="radio" name="status" className="accent-brand-500" checked={status === value} onChange={() => setStatus(value)} />
            {RESOURCE_STATUS_LABEL[value]}
          </label>
        ))}
      </div>
      {activeReservationCount > 0 && (
        <p className="mt-4 rounded-lg bg-brand-50 px-4 py-3 text-sm text-brand-700">
          진행 중인 예약 {activeReservationCount}건이 있어요. 상태를 바꿔도 기존 예약은 자동으로 취소되지 않아요.
        </p>
      )}
      <ErrorText>{error}</ErrorText>
      <div className="mt-5 flex justify-end gap-2">
        <button className="btn-secondary" onClick={onClose}>닫기</button>
        <button className="btn-primary" disabled={pending || status === current} onClick={() => onSubmit(status)}>
          변경
        </button>
      </div>
    </Modal>
  );
}
