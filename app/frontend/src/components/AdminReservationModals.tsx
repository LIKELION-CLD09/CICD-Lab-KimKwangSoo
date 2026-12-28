"use client";

import { useState } from "react";
import { ErrorText, Modal } from "@/components/ui";
import { useAdminReservationActions } from "@/hooks/useAdminReservationActions";

/** 반려 사유 입력 모달. 사유는 필수 */
export function RejectModal({ id, onClose }: { id: number; onClose: () => void }) {
  const { reject } = useAdminReservationActions(onClose);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  return (
    <Modal title="예약 반려" onClose={onClose}>
      <label className="label">
        반려 사유 <span className="text-red-500">*</span>
      </label>
      <textarea className="input min-h-24" maxLength={255} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="반려 사유를 입력하세요 (필수)" />
      <ErrorText>{error}</ErrorText>
      <div className="mt-5 flex justify-end gap-2">
        <button className="btn-secondary" onClick={onClose}>닫기</button>
        <button
          className="btn-danger"
          disabled={reject.isPending}
          onClick={() => (reason.trim() ? reject.mutate({ id, reason: reason.trim() }) : setError("반려 사유를 입력해 주세요."))}
        >
          반려
        </button>
      </div>
    </Modal>
  );
}

/** 반납 완료 모달. 파손·분실 같은 기타사항은 선택 입력 */
export function ReturnModal({ id, onClose }: { id: number; onClose: () => void }) {
  const { completeReturn } = useAdminReservationActions(onClose);
  const [note, setNote] = useState("");
  return (
    <Modal title="반납 완료 처리" onClose={onClose}>
      <label className="label">기타사항 (파손·분실 등)</label>
      <textarea className="input min-h-24" maxLength={255} value={note} onChange={(e) => setNote(e.target.value)} placeholder="예: 충전기 케이블 피복 손상" />
      <div className="mt-5 flex justify-end gap-2">
        <button className="btn-secondary" onClick={onClose}>닫기</button>
        <button className="btn-primary" disabled={completeReturn.isPending} onClick={() => completeReturn.mutate({ id, note: note.trim() })}>
          반납 완료
        </button>
      </div>
    </Modal>
  );
}
