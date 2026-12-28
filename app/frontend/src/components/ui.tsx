"use client";

import { useEffect } from "react";
import { RESERVATION_STATUS_LABEL, RESOURCE_STATUS_LABEL } from "@/lib/labels";
import type { ReservationStatus, ResourceStatus } from "@/types/api";

export function PageHeader({ title, description, action }: { title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold">{title}</h1>
        {description && <p className="mt-1.5 text-sm text-gray-500">{description}</p>}
      </div>
      {action}
    </div>
  );
}

const TONE = {
  gray: "bg-gray-100 text-gray-600",
  orange: "bg-brand-50 text-brand-600",
  green: "bg-emerald-50 text-emerald-700",
  blue: "bg-blue-50 text-blue-700",
  red: "bg-red-50 text-red-600",
} as const;

export type Tone = keyof typeof TONE;

export function Badge({ tone, children, dot = true }: { tone: Tone; children: React.ReactNode; dot?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap ${TONE[tone]}`}>
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

const RESERVATION_TONE: Record<ReservationStatus, Tone> = {
  PENDING: "orange",
  APPROVED: "green",
  RETURN_REQUESTED: "blue",
  REJECTED: "red",
  CANCELED: "gray",
  RETURNED: "gray",
  NO_SHOW: "red",
};

export function ReservationBadge({ status }: { status: ReservationStatus }) {
  return <Badge tone={RESERVATION_TONE[status]}>{RESERVATION_STATUS_LABEL[status]}</Badge>;
}

const RESOURCE_TONE: Record<ResourceStatus, Tone> = { AVAILABLE: "green", MAINTENANCE: "orange", UNAVAILABLE: "gray" };

export function ResourceStatusBadge({ status }: { status: ResourceStatus }) {
  return <Badge tone={RESOURCE_TONE[status]}>{RESOURCE_STATUS_LABEL[status]}</Badge>;
}

export function Chip({ children }: { children: React.ReactNode }) {
  return <span className="rounded bg-gray-100 px-1.5 py-0.5 text-xs whitespace-nowrap text-gray-500">{children}</span>;
}

export function Modal({
  title,
  onClose,
  children,
  width = "max-w-lg",
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  width?: string;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        className={`max-h-[90vh] w-full overflow-y-auto rounded-2xl bg-white p-6 shadow-xl ${width}`}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-bold">{title}</h2>
          <button onClick={onClose} aria-label="닫기" className="text-xl leading-none text-gray-400 hover:text-gray-700">
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** 페이지 번호는 백엔드와 같이 0부터 시작한다 */
export function Pagination({
  page,
  totalPages,
  totalLabel,
  onChange,
}: {
  page: number;
  totalPages: number;
  totalLabel: string;
  onChange: (page: number) => void;
}) {
  // 현재 페이지 주변 5개만 보여준다
  const first = Math.max(0, Math.min(page - 2, totalPages - 5));
  const pages = Array.from({ length: Math.min(5, totalPages) }, (_, i) => first + i);
  return (
    <div className="flex items-center justify-between border-t border-gray-100 px-4 py-3 text-sm text-gray-500">
      <span>{totalLabel}</span>
      {totalPages > 1 && (
        <div className="flex items-center gap-1">
          <PageButton disabled={page === 0} onClick={() => onChange(page - 1)}>‹</PageButton>
          {pages.map((p) => (
            <PageButton key={p} active={p === page} onClick={() => onChange(p)}>
              {p + 1}
            </PageButton>
          ))}
          <PageButton disabled={page >= totalPages - 1} onClick={() => onChange(page + 1)}>›</PageButton>
        </div>
      )}
    </div>
  );
}

function PageButton({
  active,
  disabled,
  onClick,
  children,
}: {
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className={`h-8 min-w-8 rounded-md px-2 text-sm disabled:opacity-30 ${
        active ? "bg-brand-500 font-semibold text-white" : "text-gray-600 hover:bg-gray-100"
      }`}
    >
      {children}
    </button>
  );
}

export function EmptyRow({ colSpan, children }: { colSpan: number; children: React.ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-16 text-center text-sm text-gray-400">
        {children}
      </td>
    </tr>
  );
}

export function ErrorText({ children }: { children: React.ReactNode }) {
  if (!children) return null;
  return <p className="mt-2 text-sm text-red-600">{children}</p>;
}

export function Tabs<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="inline-flex rounded-lg bg-gray-100 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={`rounded-md px-3.5 py-1.5 text-sm ${
            value === o.value ? "bg-white font-semibold text-gray-900 shadow-sm" : "text-gray-500"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
