"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

// /admin으로 들어오면 첫 메뉴인 예약 관리로 보낸다 (정적 빌드라 next.config의 redirects를 쓸 수 없음)
export default function AdminIndexPage() {
  const router = useRouter();
  useEffect(() => router.replace("/admin/reservations"), [router]);
  return null;
}
