import { useQuery } from "@tanstack/react-query";
import { authApi } from "@/lib/api";

/** 로그인한 사용자. 로그인하지 않았으면 401로 실패한다 */
export function useMe() {
  return useQuery({ queryKey: ["me"], queryFn: authApi.me, retry: false, staleTime: Infinity });
}
