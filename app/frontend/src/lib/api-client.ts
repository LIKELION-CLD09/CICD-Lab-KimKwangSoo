import type { ApiResponse } from "@/types/api";

/** 백엔드가 실패 응답(success: false)이나 오류 상태 코드를 돌려줬을 때 던지는 오류 */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

type Params = Record<string, string | number | undefined | null>;

function readCookie(name: string) {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

function buildUrl(path: string, params?: Params) {
  const search = new URLSearchParams();
  Object.entries(params ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  });
  const query = search.toString();
  return query ? `${path}?${query}` : path;
}

async function request<T>(method: string, path: string, options: { params?: Params; body?: unknown } = {}) {
  const headers: Record<string, string> = {};
  if (method !== "GET") {
    // Spring Security(csrf.spa)는 XSRF-TOKEN 쿠키 값을 X-XSRF-TOKEN 헤더로 돌려받아야 변경 요청을 허용한다.
    // 로그인·로그아웃 뒤에는 쿠키가 지워지고 다음 요청에서 다시 발급되므로, 없으면 GET 한 번으로 먼저 받아 둔다.
    if (!readCookie("XSRF-TOKEN")) await fetch("/api/auth/me", { credentials: "same-origin" });
    const token = readCookie("XSRF-TOKEN");
    if (token) headers["X-XSRF-TOKEN"] = token;
  }
  if (options.body !== undefined) headers["Content-Type"] = "application/json";

  const res = await fetch(buildUrl(path, options.params), {
    method,
    headers,
    credentials: "same-origin",
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });

  let json: ApiResponse<T> | null = null;
  try {
    json = (await res.json()) as ApiResponse<T>;
  } catch {
    // 프록시 오류 등 JSON이 아닌 응답은 아래에서 공통 오류로 처리
  }
  if (!res.ok || !json || !json.success) {
    throw new ApiError(
      res.status,
      json?.errorCode ?? "UNKNOWN",
      json?.message ?? "요청을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.",
    );
  }
  return json.data;
}

export const api = {
  get: <T>(path: string, params?: Params) => request<T>("GET", path, { params }),
  post: <T = void>(path: string, body?: unknown) => request<T>("POST", path, { body }),
  patch: <T = void>(path: string, body?: unknown) => request<T>("PATCH", path, { body }),
  delete: <T = void>(path: string) => request<T>("DELETE", path),
};

/** 화면에 보여줄 오류 문구. ApiError가 아니면 네트워크 문제로 본다 */
export function errorMessage(error: unknown) {
  if (error instanceof ApiError) return error.message;
  return "서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.";
}
