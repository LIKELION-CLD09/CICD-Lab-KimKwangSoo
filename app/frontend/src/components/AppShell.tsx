"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useMe } from "@/hooks/useMe";
import { authApi } from "@/lib/api";
import { ApiError, errorMessage } from "@/lib/api-client";
import type { Role } from "@/types/api";

const MENUS: Record<Role, { title: string; items: { href: string; label: string }[] }> = {
  USER: {
    title: "메뉴",
    items: [
      { href: "/", label: "대시보드" },
      { href: "/equipment", label: "장비 예약" },
      { href: "/rooms", label: "회의실 예약" },
      { href: "/my/reservations", label: "내 예약 내역" },
    ],
  },
  ADMIN: {
    title: "관리자 메뉴",
    items: [
      { href: "/admin/reservations", label: "예약 관리" },
      { href: "/admin/equipment", label: "장비 관리" },
      { href: "/admin/rooms", label: "회의실 관리" },
    ],
  },
};

export const HOME: Record<Role, string> = { USER: "/", ADMIN: "/admin/reservations" };

/**
 * 로그인 사용자 화면의 공통 틀(사이드바 + 본문).
 * 정적 빌드라 서버에서 접근을 막을 수 없어, /api/auth/me로 역할을 확인한 뒤 맞지 않으면 각자의 첫 화면으로 보낸다.
 * 실제 권한 검사는 백엔드가 하므로 여기서는 화면 이동만 담당한다.
 * @param role 이 화면을 쓸 수 있는 역할
 */
export default function AppShell({ role, children }: { role: Role; children: React.ReactNode }) {
  const { data: me, isError, error } = useMe();
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();

  // 401은 Providers가 로그인 화면으로 보내므로(다른 기기 로그인 안내 포함) 여기서는 역할만 확인한다
  useEffect(() => {
    if (me && me.role !== role) router.replace(HOME[me.role]);
  }, [me, role, router]);

  if (isError && !(error instanceof ApiError && error.status === 401)) {
    return <div className="flex min-h-screen items-center justify-center text-sm text-red-600">{errorMessage(error)}</div>;
  }
  if (!me || me.role !== role) {
    return <div className="flex min-h-screen items-center justify-center text-sm text-gray-400">불러오는 중…</div>;
  }

  const logout = async () => {
    try {
      await authApi.logout();
    } finally {
      queryClient.clear();
      router.replace("/login");
    }
  };

  const menu = MENUS[role];
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col border-r border-gray-200 bg-white px-4 py-6">
        <Link href={HOME[role]} className="mb-8 flex items-center gap-2.5 px-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-500 text-white">
            <CalendarIcon />
          </span>
          <span className="text-lg font-bold">라이언 예약</span>
        </Link>
        <p className="mb-2 px-3 text-xs text-gray-400">{menu.title}</p>
        <nav className="flex flex-col gap-1">
          {menu.items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm ${
                isActive(item.href) ? "bg-brand-50 font-semibold text-brand-600" : "text-gray-600 hover:bg-gray-50"
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${isActive(item.href) ? "bg-brand-500" : "bg-gray-300"}`} />
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto">
          <div className="flex items-center gap-3 rounded-lg bg-gray-50 px-3 py-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-600">
              {me.name.slice(0, 1)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{me.name}</p>
              <p className="truncate text-xs text-gray-400">{role === "ADMIN" ? "ADMIN" : `사번 ${me.employeeNo}`}</p>
            </div>
          </div>
          <button onClick={logout} className="mt-3 w-full py-1 text-center text-xs text-gray-500 hover:text-gray-800">
            로그아웃
          </button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-10 py-10">{children}</main>
    </div>
  );
}

export function CalendarIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4M9 15l2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
