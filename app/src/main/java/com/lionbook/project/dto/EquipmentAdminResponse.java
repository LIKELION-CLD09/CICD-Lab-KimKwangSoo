package com.lionbook.project.dto;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.lionbook.project.common.EquipmentType;
import com.lionbook.project.common.Status;
import com.lionbook.project.domain.Equipment;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Getter;

import java.time.LocalDateTime;

@Schema(description = "관리자 장비 목록 조회 응답")
@Getter
public class EquipmentAdminResponse {

    @Schema(description = "장비 ID", example = "1")
    private final Long id;
    @Schema(description = "장비 유형 (LAPTOP: 노트북, PROJECTOR: 빔프로젝터, CAMERA: DSLR 카메라, TEST_DEVICE: 테스트 단말기, MICROPHONE: 회의용 마이크, OTHER: 기타)", example = "LAPTOP")
    private final EquipmentType type;
    @Schema(description = "장비명", example = "맥북 프로 14 #01")
    private final String name;
    @Schema(description = "관리번호", example = "EQ-NB-001")
    private final String assetNo;
    @Schema(description = "장비 설명", example = "M3 Pro · 18GB")
    private final String description;
    @Schema(description = "장비 상태 (AVAILABLE: 사용 가능, MAINTENANCE: 점검중, UNAVAILABLE: 사용 불가)", example = "AVAILABLE")
    private final Status status;
    @Schema(description = "진행 중 예약 수 (종료 전 PENDING·APPROVED·RETURN_REQUESTED 예약)", example = "2")
    private final long activeReservationCount;
    @Schema(description = "등록 일시", example = "2025-03-02T10:00:00")
    private final LocalDateTime createdAt;

    @JsonCreator(mode = JsonCreator.Mode.DISABLED)
    public EquipmentAdminResponse(Equipment e, long activeReservationCount) {
        this.id = e.getId();
        this.type = e.getType();
        this.name = e.getName();
        this.assetNo = e.getAssetNo();
        this.description = e.getDescription();
        this.status = e.getStatus();
        this.activeReservationCount = activeReservationCount;
        this.createdAt = e.getCreatedAt();
    }
}
