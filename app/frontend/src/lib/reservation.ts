import { parse } from "@/lib/date";
import type { ReservationStatus } from "@/types/api";

type Target = { status: ReservationStatus; startAt: string; endAt: string };

/** 승인 상태인데 종료 시각이 지났으면 반납(이용 완료) 처리가 밀린 것. 지난 일수를 돌려준다 */
export function overdueDays(r: Target) {
  if (r.status !== "APPROVED") return null;
  const late = Date.now() - parse(r.endAt).getTime();
  return late > 0 ? Math.floor(late / 86_400_000) : null;
}

/** 백엔드 규칙과 같게: 승인은 신청 대기이면서 종료 전, 미방문은 승인이면서 시작 후 */
export const canApprove = (r: Target) => r.status === "PENDING" && parse(r.endAt) > new Date();
export const canReject = (r: Target) => r.status === "PENDING";
export const canCompleteReturn = (r: Target) => r.status === "RETURN_REQUESTED";
export const canNoShow = (r: Target) => r.status === "APPROVED" && parse(r.startAt) <= new Date();
