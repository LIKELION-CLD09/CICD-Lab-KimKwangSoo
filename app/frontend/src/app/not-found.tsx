import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3">
      <p className="text-5xl font-bold text-brand-500">404</p>
      <p className="text-sm text-gray-500">페이지를 찾을 수 없어요.</p>
      <Link href="/" className="btn-secondary mt-2">처음으로</Link>
    </div>
  );
}
