"use client";

import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { ApiError } from "@/lib/api-client";

const AUTH_PAGES = ["/login", "/signup"];

// 세션이 없거나 끊긴(401) 응답은 어느 화면에서 나든 로그인 화면으로 보낸다.
// 다른 기기 로그인으로 끊긴 경우(SESSION_EXPIRED)는 로그인 화면에 안내 문구를 띄우도록 표시를 넘긴다.
function handleUnauthorized(error: unknown) {
  if (!(error instanceof ApiError) || error.status !== 401) return;
  const path = window.location.pathname.replace(/\.html$|\/$/, "");
  if (AUTH_PAGES.includes(path)) return;
  window.location.replace(error.code === "SESSION_EXPIRED" ? "/login?expired=1" : "/login");
}

export default function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        queryCache: new QueryCache({ onError: handleUnauthorized }),
        mutationCache: new MutationCache({ onError: handleUnauthorized }),
        defaultOptions: {
          queries: {
            retry: (count, error) => !(error instanceof ApiError) && count < 1,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
