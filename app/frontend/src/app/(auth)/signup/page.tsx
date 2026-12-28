"use client";

import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ErrorText } from "@/components/ui";
import { authApi } from "@/lib/api";
import { errorMessage } from "@/lib/api-client";

// 백엔드 SignupRequest 검증 규칙과 같게 맞춰, 서버에 보내기 전에 바로 알려준다
const RULES = {
  loginId: { pattern: /^[a-z0-9]{4,20}$/, message: "아이디는 영문 소문자와 숫자 4~20자로 입력해 주세요." },
  password: {
    pattern: /^(?=.*[A-Za-z])(?=.*\d)[\x21-\x7E]{8,64}$/,
    message: "비밀번호는 영문과 숫자를 포함해 8~64자로 입력해 주세요.",
  },
  employeeNo: { pattern: /^\d{1,20}$/, message: "사번은 숫자 20자 이하로 입력해 주세요." },
};

type Form = { loginId: string; password: string; passwordConfirm: string; employeeNo: string; name: string };

function validate(form: Form) {
  if (!RULES.loginId.pattern.test(form.loginId)) return RULES.loginId.message;
  if (!RULES.password.pattern.test(form.password)) return RULES.password.message;
  if (form.password !== form.passwordConfirm) return "비밀번호가 일치하지 않아요.";
  if (!RULES.employeeNo.pattern.test(form.employeeNo)) return RULES.employeeNo.message;
  if (!form.name.trim() || form.name.length > 50) return "이름은 1~50자로 입력해 주세요.";
  return null;
}

export default function SignupPage() {
  const router = useRouter();
  const [form, setForm] = useState<Form>({ loginId: "", password: "", passwordConfirm: "", employeeNo: "", name: "" });
  const [error, setError] = useState<string | null>(null);
  // 중복 확인 결과는 확인한 아이디에 묶어 두어, 아이디를 고치면 자동으로 무효가 되게 한다
  const [checked, setChecked] = useState<{ loginId: string; available: boolean } | null>(null);
  const idCheck = checked?.loginId === form.loginId ? checked : null;

  const set = (key: keyof Form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [key]: e.target.value });

  const check = useMutation({
    mutationFn: () => authApi.checkLoginId(form.loginId),
    onSuccess: (available) => setChecked({ loginId: form.loginId, available }),
  });

  const signup = useMutation({
    mutationFn: () => authApi.signup(form),
    onSuccess: () => router.replace("/login?signup=1"),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const message = validate(form);
    setError(message);
    if (!message) signup.mutate();
  };

  return (
    <>
      <h1 className="mb-8 text-2xl font-bold">회원가입</h1>
      <form className="space-y-4" onSubmit={submit}>
        <div>
          <label className="label" htmlFor="loginId">아이디</label>
          <div className="flex gap-2">
            <input id="loginId" className="input" value={form.loginId} onChange={set("loginId")} placeholder="영문 소문자·숫자 4~20자" autoComplete="username" />
            <button
              type="button"
              className="btn-secondary shrink-0"
              disabled={!RULES.loginId.pattern.test(form.loginId) || check.isPending}
              onClick={() => check.mutate()}
            >
              중복 확인
            </button>
          </div>
          {idCheck && (
            <p className={`mt-1.5 text-xs ${idCheck.available ? "text-emerald-600" : "text-red-600"}`}>
              {idCheck.available ? "사용 가능한 아이디입니다." : "이미 사용 중인 아이디입니다."}
            </p>
          )}
          <ErrorText>{check.isError && errorMessage(check.error)}</ErrorText>
        </div>
        <div>
          <label className="label" htmlFor="password">비밀번호</label>
          <input id="password" type="password" className="input" value={form.password} onChange={set("password")} placeholder="영문·숫자 포함 8자 이상" autoComplete="new-password" />
        </div>
        <div>
          <label className="label" htmlFor="passwordConfirm">비밀번호 확인</label>
          <input id="passwordConfirm" type="password" className="input" value={form.passwordConfirm} onChange={set("passwordConfirm")} autoComplete="new-password" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="employeeNo">사번</label>
            <input id="employeeNo" className="input" value={form.employeeNo} onChange={set("employeeNo")} inputMode="numeric" />
          </div>
          <div>
            <label className="label" htmlFor="name">이름</label>
            <input id="name" className="input" value={form.name} onChange={set("name")} autoComplete="name" />
          </div>
        </div>
        <ErrorText>{error ?? (signup.isError && errorMessage(signup.error))}</ErrorText>
        <button type="submit" className="btn-primary w-full py-2.5" disabled={signup.isPending}>
          가입하기
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-gray-500">
        이미 계정이 있으신가요?{" "}
        <Link href="/login" className="font-medium text-brand-600 hover:underline">
          로그인
        </Link>
      </p>
    </>
  );
}
