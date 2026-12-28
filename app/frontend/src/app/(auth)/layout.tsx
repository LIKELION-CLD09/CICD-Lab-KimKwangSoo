import { CalendarIcon } from "@/components/AppShell";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <section className="hidden w-[44%] flex-col justify-between bg-brand-500 p-12 text-white lg:flex">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-brand-500">
            <CalendarIcon />
          </span>
          <span className="text-xl font-bold">라이언 예약</span>
        </div>
        <p className="text-4xl leading-snug font-bold">
          장비와 회의실,
          <br />
          이제 한 곳에서 예약하세요
        </p>
        <p className="text-sm text-white/70">© 2026 라이언 예약 · 사내 전용 서비스</p>
      </section>
      <section className="flex flex-1 items-center justify-center bg-white px-6 py-12">
        <div className="w-full max-w-sm">{children}</div>
      </section>
    </div>
  );
}
