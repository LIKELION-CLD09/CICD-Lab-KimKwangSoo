package com.lionbook.project.dto;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.lionbook.project.common.EquipmentType;
import com.lionbook.project.common.ReservationStatus;
import com.lionbook.project.common.ResourceType;
import com.lionbook.project.common.Status;
import com.lionbook.project.domain.Equipment;
import com.lionbook.project.domain.MeetingRoom;
import com.lionbook.project.domain.Reservation;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Getter;

import java.time.LocalDateTime;
import java.util.List;

@Schema(description = "관리자 예약 상세 조회 응답")
@Getter
public class ReservationDetailResponse {

    @Schema(description = "예약 ID (예약 번호)", example = "1042")
    private final Long id;
    @Schema(description = "신청 일시", example = "2026-12-06T15:21:00")
    private final LocalDateTime createdAt;
    @Schema(description = "예약 대상 유형 (EQUIPMENT: 장비, ROOM: 회의실)", example = "EQUIPMENT")
    private final ResourceType resourceType;
    @Schema(description = "예약 대상 ID (장비 ID 또는 회의실 ID)", example = "2")
    private final Long resourceId;
    @Schema(description = "예약 대상 이름 (장비명 또는 회의실 명칭)", example = "맥북 프로 14 #02")
    private final String resourceName;
    @Schema(description = "장비 유형 (장비일 때만, 회의실이면 null. LAPTOP: 노트북, PROJECTOR: 빔프로젝터, CAMERA: DSLR 카메라, TEST_DEVICE: 테스트 단말기, MICROPHONE: 회의용 마이크, OTHER: 기타)", example = "LAPTOP")
    private final EquipmentType equipmentType;
    @Schema(description = "관리번호 (장비일 때만, 회의실이면 null)", example = "EQ-NB-002")
    private final String assetNo;
    @Schema(description = "위치 (회의실일 때만, 장비면 null)", example = "5층")
    private final String location;
    @Schema(description = "수용 인원 (회의실일 때만, 장비면 null)", example = "12")
    private final Integer capacity;
    @Schema(description = "예약 대상의 현재 상태 (AVAILABLE: 사용 가능, MAINTENANCE: 점검중, UNAVAILABLE: 사용 불가)", example = "AVAILABLE")
    private final Status resourceStatus;
    @Schema(description = "사용 목적", example = "신규 입사자 온보딩 교육 자료 시연")
    private final String purpose;
    @Schema(description = "사용 시작 일시", example = "2026-12-09T09:00:00")
    private final LocalDateTime startAt;
    @Schema(description = "사용 종료 일시", example = "2026-12-09T18:00:00")
    private final LocalDateTime endAt;
    @Schema(description = "예약 상태 (PENDING: 신청 대기, APPROVED: 승인, RETURN_REQUESTED: 반납 확인 대기, REJECTED: 반려, CANCELED: 취소, RETURNED: 반납 완료, NO_SHOW: 미방문)", example = "PENDING")
    private final ReservationStatus status;
    @Schema(description = "반려 사유 (반려일 때만)", example = "전사 행사로 해당 시간 사용 불가")
    private final String rejectReason;
    @Schema(description = "반납 기타사항 (반납 완료 시 입력한 경우만)", example = "충전기 케이블 피복 손상")
    private final String returnNote;
    @Schema(description = "신청자 이름", example = "박지민")
    private final String userName;
    @Schema(description = "신청자 사번", example = "20230412")
    private final String employeeNo;
    @Schema(description = "신청자 아이디", example = "jimin.park")
    private final String loginId;
    @Schema(description = "처리 이력 (오래된 순)")
    private final List<ReservationHistoryResponse> histories;

    @JsonCreator(mode = JsonCreator.Mode.DISABLED)
    public ReservationDetailResponse(Reservation r, List<ReservationHistoryResponse> histories) {
        this.id = r.getId();
        this.createdAt = r.getCreatedAt();
        this.resourceType = r.getResourceType();
        this.purpose = r.getPurpose();
        this.startAt = r.getStartAt();
        this.endAt = r.getEndAt();
        this.status = r.getStatus();
        this.rejectReason = r.getRejectReason();
        this.returnNote = r.getReturnNote();
        this.userName = r.getUser().getName();
        this.employeeNo = r.getUser().getEmployeeNo();
        this.loginId = r.getUser().getLoginId();
        this.histories = histories;

        Equipment e = r.getEquipment();
        MeetingRoom m = r.getRoom();
        this.resourceId = (e != null) ? e.getId() : m.getId();
        this.resourceName = (e != null) ? e.getName() : m.getName();
        this.equipmentType = (e != null) ? e.getType() : null;
        this.assetNo = (e != null) ? e.getAssetNo() : null;
        this.location = (m != null) ? m.getLocation() : null;
        this.capacity = (m != null) ? m.getCapacity() : null;
        this.resourceStatus = (e != null) ? e.getStatus() : m.getStatus();
    }
}
