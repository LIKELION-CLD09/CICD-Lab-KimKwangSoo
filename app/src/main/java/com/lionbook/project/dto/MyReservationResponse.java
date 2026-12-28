package com.lionbook.project.dto;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.lionbook.project.common.ReservationStatus;
import com.lionbook.project.common.ResourceType;
import com.lionbook.project.domain.Equipment;
import com.lionbook.project.domain.MeetingRoom;
import com.lionbook.project.domain.Reservation;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Getter;

import java.time.LocalDateTime;

@Schema(description = "내 예약 내역 조회 응답")
@Getter
public class MyReservationResponse {

    @Schema(description = "예약 ID", example = "1")
    private final Long id;
    @Schema(description = "예약 대상 유형 (EQUIPMENT: 장비, ROOM: 회의실)", example = "EQUIPMENT")
    private final ResourceType resourceType;
    @Schema(description = "예약 대상 ID (장비 ID 또는 회의실 ID)", example = "3")
    private final Long resourceId;
    @Schema(description = "예약 대상 이름 (장비명 또는 회의실 명칭)", example = "맥북 프로 14 #03")
    private final String resourceName;
    @Schema(description = "관리번호 (장비일 때만, 회의실이면 null)", example = "EQ-NB-003")
    private final String assetNo;
    @Schema(description = "위치 (회의실일 때만, 장비면 null)", example = "3층 동편")
    private final String location;
    @Schema(description = "수용 인원 (회의실일 때만, 장비면 null)", example = "8")
    private final Integer capacity;
    @Schema(description = "사용 목적", example = "고객사 시연")
    private final String purpose;
    @Schema(description = "사용 시작 일시", example = "2026-12-07T09:00:00")
    private final LocalDateTime startAt;
    @Schema(description = "사용 종료 일시", example = "2026-12-07T18:00:00")
    private final LocalDateTime endAt;
    @Schema(description = "예약 상태 (PENDING: 신청 대기, APPROVED: 승인, RETURN_REQUESTED: 반납 확인 대기, REJECTED: 반려, CANCELED: 취소, RETURNED: 반납 완료, NO_SHOW: 미방문)", example = "APPROVED")
    private final ReservationStatus status;
    @Schema(description = "반려 사유 (반려일 때만)", example = "전사 행사로 사용 불가")
    private final String rejectReason;

    @JsonCreator(mode = JsonCreator.Mode.DISABLED)
    public MyReservationResponse(Reservation r) {
        this.id = r.getId();
        this.resourceType = r.getResourceType();
        this.purpose = r.getPurpose();
        this.startAt = r.getStartAt();
        this.endAt = r.getEndAt();
        this.status = r.getStatus();
        this.rejectReason = r.getRejectReason();

        Equipment e = r.getEquipment();
        MeetingRoom m = r.getRoom();
        this.resourceId = (e != null) ? e.getId() : m.getId();
        this.resourceName = (e != null) ? e.getName() : m.getName();
        this.assetNo = (e != null) ? e.getAssetNo() : null;
        this.location = (m != null) ? m.getLocation() : null;
        this.capacity = (m != null) ? m.getCapacity() : null;
    }
}
