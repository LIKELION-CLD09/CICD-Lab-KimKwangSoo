export type Role = "USER" | "ADMIN";
export type ResourceType = "EQUIPMENT" | "ROOM";
export type ResourceStatus = "AVAILABLE" | "MAINTENANCE" | "UNAVAILABLE";
export type EquipmentType = "LAPTOP" | "PROJECTOR" | "CAMERA" | "TEST_DEVICE" | "MICROPHONE" | "OTHER";
export type ReservationStatus =
  | "PENDING"
  | "APPROVED"
  | "RETURN_REQUESTED"
  | "REJECTED"
  | "CANCELED"
  | "RETURNED"
  | "NO_SHOW";

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  errorCode: string | null;
  message: string | null;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface Me {
  userId: number;
  loginId: string;
  name: string;
  employeeNo: string;
  role: Role;
}

export interface Equipment {
  id: number;
  type: EquipmentType;
  name: string;
  assetNo: string;
  description: string | null;
}

export interface EquipmentAdmin extends Equipment {
  status: ResourceStatus;
  activeReservationCount: number;
  createdAt: string;
}

export interface RoomAdmin {
  id: number;
  name: string;
  location: string;
  capacity: number;
  status: ResourceStatus;
  activeReservationCount: number;
  createdAt: string;
}

export interface ReservationSlot {
  startAt: string;
  endAt: string;
  status: ReservationStatus;
  mine: boolean;
  purpose: string | null;
}

export interface RoomTimeline {
  roomId: number;
  name: string;
  location: string;
  capacity: number;
  status: ResourceStatus;
  slots: ReservationSlot[];
}

interface ReservationTarget {
  id: number;
  resourceType: ResourceType;
  resourceId: number;
  resourceName: string;
  assetNo: string | null;
  location: string | null;
  capacity: number | null;
  startAt: string;
  endAt: string;
  status: ReservationStatus;
}

export interface MyReservation extends ReservationTarget {
  purpose: string;
  rejectReason: string | null;
}

export interface AdminReservation extends ReservationTarget {
  createdAt: string;
  userName: string;
  employeeNo: string;
}

export interface ReservationHistory {
  fromStatus: ReservationStatus | null;
  toStatus: ReservationStatus;
  actorName: string;
  note: string | null;
  createdAt: string;
}

export interface ReservationDetail extends AdminReservation {
  equipmentType: EquipmentType | null;
  resourceStatus: ResourceStatus;
  purpose: string;
  rejectReason: string | null;
  returnNote: string | null;
  loginId: string;
  histories: ReservationHistory[];
}

export interface ReservationSummary {
  pendingCount: number;
  returnRequestedCount: number;
  overdueCount: number;
  todayCount: number;
}
