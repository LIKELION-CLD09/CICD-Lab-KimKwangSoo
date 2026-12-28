import type { EquipmentType, ReservationStatus, ResourceStatus, ResourceType } from "@/types/api";

export const RESOURCE_TYPE_LABEL: Record<ResourceType, string> = {
  EQUIPMENT: "장비",
  ROOM: "회의실",
};

export const EQUIPMENT_TYPE_LABEL: Record<EquipmentType, string> = {
  LAPTOP: "노트북",
  PROJECTOR: "빔프로젝터",
  CAMERA: "카메라",
  TEST_DEVICE: "테스트 기기",
  MICROPHONE: "마이크",
  OTHER: "기타",
};

export const RESOURCE_STATUS_LABEL: Record<ResourceStatus, string> = {
  AVAILABLE: "사용 가능",
  MAINTENANCE: "점검중",
  UNAVAILABLE: "사용 불가",
};

export const RESERVATION_STATUS_LABEL: Record<ReservationStatus, string> = {
  PENDING: "신청 대기",
  APPROVED: "승인",
  RETURN_REQUESTED: "반납 확인 대기",
  REJECTED: "반려",
  CANCELED: "취소",
  RETURNED: "반납 완료",
  NO_SHOW: "미방문",
};

/** 시간대를 차지하는(끝나지 않은) 예약 상태. 백엔드 ACTIVE_STATUSES와 같다 */
export const ACTIVE_STATUSES: ReservationStatus[] = ["PENDING", "APPROVED", "RETURN_REQUESTED"];
