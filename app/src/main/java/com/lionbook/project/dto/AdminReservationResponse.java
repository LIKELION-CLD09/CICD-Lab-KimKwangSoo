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

@Schema(description = "관리자 전체 예약 목록 조회 응답")
@Getter
public class AdminReservationResponse {

    @Schema(description = "예약 ID", example = "1042")
    private final Long id;
    @Schema(description = "신청 일시", example = "2026-12-06T15:21:00")
    private final LocalDateTime createdAt;
    @Schema(description = "예약 대상 유형 (EQUIPMENT: 장비, ROOM: 회의실)", example = "EQUIPMENT")
    private final ResourceType resourceType;
    @Schema(description = "예약 대상 ID (장비 ID 또는 회의실 ID)", example = "2")
    private final Long resourceId;
    @Schema(description = "예약 대상 이름 (장비명 또는 회의실 명칭)", example = "맥북 프로 14 #02")
    private final String resourceName;
    @Schema(description = "관리번호 (장비일 때만, 회의실이면 null)", example = "EQ-NB-002")
    private final String assetNo;
    @Schema(description = "위치 (회의실일 때만, 장비면 null)", example = "5층")
    private final String location;
    @Schema(description = "수용 인원 (회의실일 때만, 장비면 null)", example = "12")
    private final Integer capacity;
    @Schema(description = "신청자 이름", example = "박지민")
    private final String userName;
    @Schema(description = "신청자 사번", example = "20230412")
    private final String employeeNo;
    @Schema(description = "사용 시작 일시", example = "2026-12-09T09:00:00")
    private final LocalDateTime startAt;
    @Schema(description = "사용 종료 일시", example = "2026-12-09T18:00:00")
    private final LocalDateTime endAt;
    @Schema(description = "예약 상태 (PENDING: 신청 대기, APPROVED: 승인, RETURN_REQUESTED: 반납 확인 대기, REJECTED: 반려, CANCELED: 취소, RETURNED: 반납 완료, NO_SHOW: 미방문)", example = "PENDING")
    private final ReservationStatus status;

    @JsonCreator(mode = JsonCreator.Mode.DISABLED)
    public AdminReservationResponse(Reservation r) {
        this.id = r.getId();
        this.createdAt = r.getCreatedAt();
        this.resourceType = r.getResourceType();
        this.userName = r.getUser().getName();
        this.employeeNo = r.getUser().getEmployeeNo();
        this.startAt = r.getStartAt();
        this.endAt = r.getEndAt();
        this.status = r.getStatus();

        Equipment e = r.getEquipment();
        MeetingRoom m = r.getRoom();
        this.resourceId = (e != null) ? e.getId() : m.getId();
        this.resourceName = (e != null) ? e.getName() : m.getName();
        this.assetNo = (e != null) ? e.getAssetNo() : null;
        this.location = (m != null) ? m.getLocation() : null;
        this.capacity = (m != null) ? m.getCapacity() : null;
    }
}
