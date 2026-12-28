import { api } from "@/lib/api-client";
import type {
  AdminReservation,
  Equipment,
  EquipmentAdmin,
  EquipmentType,
  Me,
  MyReservation,
  PageResponse,
  ReservationDetail,
  ReservationSlot,
  ReservationStatus,
  ReservationSummary,
  ResourceStatus,
  ResourceType,
  RoomAdmin,
  RoomTimeline,
} from "@/types/api";

export const authApi = {
  me: () => api.get<Me>("/api/auth/me"),
  login: (body: { loginId: string; password: string }) => api.post<number>("/api/auth/login", body),
  logout: () => api.post("/api/auth/logout"),
  signup: (body: { loginId: string; password: string; passwordConfirm: string; employeeNo: string; name: string }) =>
    api.post<number>("/api/auth/signup", body),
  checkLoginId: (value: string) => api.get<boolean>("/api/auth/check-login-id", { value }),
};

export const equipmentApi = {
  available: (params: { type?: EquipmentType | ""; name?: string; from?: string; to?: string; page: number }) =>
    api.get<PageResponse<Equipment>>("/api/equipment", params),
  timeline: (id: number, date: string) => api.get<ReservationSlot[]>(`/api/equipment/${id}/reservations`, { date }),
};

export const roomApi = {
  timeline: (date: string) => api.get<RoomTimeline[]>("/api/rooms/reservations", { date }),
};

export const reservationApi = {
  create: (body: { resourceType: ResourceType; resourceId: number; purpose: string; startAt: string; endAt: string }) =>
    api.post<number>("/api/reservations", body),
  mine: (params: { period?: "current" | "past"; resourceType?: ResourceType | ""; page?: number; size?: number; sort?: string }) =>
    api.get<PageResponse<MyReservation>>("/api/reservations/me", params),
  cancel: (id: number) => api.post(`/api/reservations/${id}/cancel`),
  requestReturn: (id: number) => api.post(`/api/reservations/${id}/return-request`),
};

export const adminReservationApi = {
  list: (params: {
    resourceType?: ResourceType | "";
    status?: ReservationStatus | "";
    from?: string;
    to?: string;
    userName?: string;
    page: number;
  }) => api.get<PageResponse<AdminReservation>>("/api/admin/reservations", params),
  summary: () => api.get<ReservationSummary>("/api/admin/reservations/summary"),
  detail: (id: number) => api.get<ReservationDetail>(`/api/admin/reservations/${id}`),
  approve: (id: number) => api.post(`/api/admin/reservations/${id}/approve`),
  reject: (id: number, reason: string) => api.post(`/api/admin/reservations/${id}/reject`, { reason }),
  completeReturn: (id: number, note: string) => api.post(`/api/admin/reservations/${id}/return-complete`, { note }),
  noShow: (id: number) => api.post(`/api/admin/reservations/${id}/no-show`),
};

export const adminEquipmentApi = {
  list: (params: { type?: EquipmentType | ""; status?: ResourceStatus | ""; keyword?: string; page: number }) =>
    api.get<PageResponse<EquipmentAdmin>>("/api/admin/equipment", params),
  create: (body: { type: EquipmentType; name: string; assetNo: string; description: string }) =>
    api.post<number>("/api/admin/equipment", body),
  updateStatus: (id: number, status: ResourceStatus) => api.patch(`/api/admin/equipment/${id}/status`, { status }),
  remove: (id: number) => api.delete(`/api/admin/equipment/${id}`),
};

export const adminRoomApi = {
  list: (params: { status?: ResourceStatus | ""; keyword?: string }) => api.get<RoomAdmin[]>("/api/admin/rooms", params),
  create: (body: { name: string; location: string; capacity: number }) => api.post<number>("/api/admin/rooms", body),
  updateStatus: (id: number, status: ResourceStatus) => api.patch(`/api/admin/rooms/${id}/status`, { status }),
  remove: (id: number) => api.delete(`/api/admin/rooms/${id}`),
};
