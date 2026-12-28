"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { HOME } from "@/components/AppShell";
import { ErrorText } from "@/components/ui";
import { useMe } from "@/hooks/useMe";
import { authApi } from "@/lib/api";
import { errorMessage } from "@/lib/api-client";

export default function LoginPage() {
  // 정적 빌드에서 useSearchParams는 Suspense 안에서만 쓸 수 있다
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { data: me } = useMe();
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");

  // 이미 로그인한 상태로 들어오면 역할별 첫 화면으로
  useEffect(() => {
    if (me) router.replace(HOME[me.role]);
  }, [me, router]);

  const login = useMutation({
    mutationFn: async () => {
      await authApi.login({ loginId, password });
      return authApi.me();
    },
    onSuccess: (user) => queryClient.setQueryData(["me"], user),
  });

  const notice = searchParams.get("expired")
    ? "다른 기기에서 로그인되어 자동으로 로그아웃되었어요."
    : searchParams.get("signup")
      ? "회원가입이 완료되었어요. 로그인해 주세요."
      : null;

  return (
    <>
      <h1 className="mb-8 text-2xl font-bold">로그인</h1>
      {notice && !login.isError && (
        <p className="mb-5 rounded-lg bg-brand-50 px-4 py-3 text-sm text-brand-700">{notice}</p>
      )}
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          login.mutate();
        }}
      >
        <div>
          <label className="label" htmlFor="loginId">아이디</label>
          <input id="loginId" className="input" value={loginId} onChange={(e) => setLoginId(e.target.value)} autoComplete="username" required />
        </div>
        <div>
          <label className="label" htmlFor="password">비밀번호</label>
          <input id="password" type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
        </div>
        <ErrorText>{login.isError && errorMessage(login.error)}</ErrorText>
        <button type="submit" className="btn-primary w-full py-2.5" disabled={login.isPending}>
          로그인
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-gray-500">
        계정이 없으신가요?{" "}
        <Link href="/signup" className="font-medium text-brand-600 hover:underline">
          회원가입
        </Link>
      </p>
    </>
  );
}
