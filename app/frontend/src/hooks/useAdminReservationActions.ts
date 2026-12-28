import { useMutation, useQueryClient } from "@tanstack/react-query";
import { adminReservationApi } from "@/lib/api";
import { errorMessage } from "@/lib/api-client";

/**
 * 관리자 예약 처리(승인·반려·반납 완료·미방문). 처리 후 목록·요약·상세를 모두 다시 받는다.
 * @param onSuccess 처리가 끝난 뒤 할 일(모달 닫기 등)
 */
export function useAdminReservationActions(onSuccess?: () => void) {
  const queryClient = useQueryClient();
  const options = {
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-reservations"] });
      queryClient.invalidateQueries({ queryKey: ["admin-summary"] });
      queryClient.invalidateQueries({ queryKey: ["admin-reservation"] });
      onSuccess?.();
    },
    onError: (error: unknown) => alert(errorMessage(error)),
  };
  return {
    approve: useMutation({ mutationFn: (id: number) => adminReservationApi.approve(id), ...options }),
    reject: useMutation({
      mutationFn: ({ id, reason }: { id: number; reason: string }) => adminReservationApi.reject(id, reason),
      ...options,
    }),
    completeReturn: useMutation({
      mutationFn: ({ id, note }: { id: number; note: string }) => adminReservationApi.completeReturn(id, note),
      ...options,
    }),
    noShow: useMutation({ mutationFn: (id: number) => adminReservationApi.noShow(id), ...options }),
  };
}
