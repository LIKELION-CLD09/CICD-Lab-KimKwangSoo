"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { reservationApi } from "@/lib/api";
import { errorMessage } from "@/lib/api-client";
import { parse } from "@/lib/date";
import type { MyReservation } from "@/types/api";

/**
 * 내 예약 한 건에 할 수 있는 동작 버튼.
 * 백엔드 규칙과 같게, 시작 전인 신청 대기·승인 예약은 취소, 이미 시작된 승인 예약은 반납 신청을 보여준다.
 * 회의실은 돌려줄 물건이 없어 같은 반납 신청 API를 "이용 완료"라는 이름으로 보여준다.
 */
export default function MyReservationAction({ reservation }: { reservation: MyReservation }) {
  const queryClient = useQueryClient();
  const onDone = {
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["my-reservations"] }),
    onError: (error: unknown) => alert(errorMessage(error)),
  };
  const cancel = useMutation({ mutationFn: () => reservationApi.cancel(reservation.id), ...onDone });
  const requestReturn = useMutation({ mutationFn: () => reservationApi.requestReturn(reservation.id), ...onDone });

  const started = parse(reservation.startAt) <= new Date();
  const { status } = reservation;

  if ((status === "PENDING" || status === "APPROVED") && !started) {
    return (
      <button
        className="btn-danger btn-sm"
        disabled={cancel.isPending}
        onClick={() => confirm("이 예약을 취소할까요?") && cancel.mutate()}
      >
        취소
      </button>
    );
  }
  if (status === "APPROVED") {
    const label = reservation.resourceType === "EQUIPMENT" ? "반납 신청" : "이용 완료";
    return (
      <button
        className="btn-primary btn-sm"
        disabled={requestReturn.isPending}
        onClick={() => confirm(`${label}을 할까요? 관리자가 확인하면 반납 완료로 바뀌어요.`) && requestReturn.mutate()}
      >
        {label}
      </button>
    );
  }
  if (status === "RETURN_REQUESTED") return <span className="text-xs text-gray-400">관리자 확인 중</span>;
  return <span className="text-gray-300">–</span>;
}
