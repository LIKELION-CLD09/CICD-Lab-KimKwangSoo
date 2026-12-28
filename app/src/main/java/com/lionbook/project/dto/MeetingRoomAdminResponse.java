package com.lionbook.project.dto;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.lionbook.project.common.Status;
import com.lionbook.project.domain.MeetingRoom;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Getter;

import java.time.LocalDateTime;

@Schema(description = "관리자 회의실 목록 조회 응답")
@Getter
public class MeetingRoomAdminResponse {

    @Schema(description = "회의실 ID", example = "1")
    private final Long id;
    @Schema(description = "회의실 명칭", example = "회의실 A")
    private final String name;
    @Schema(description = "위치 (층)", example = "3층 동편")
    private final String location;
    @Schema(description = "수용 인원", example = "8")
    private final int capacity;
    @Schema(description = "회의실 상태 (AVAILABLE: 사용 가능, MAINTENANCE: 점검중, UNAVAILABLE: 사용 불가)", example = "AVAILABLE")
    private final Status status;
    @Schema(description = "진행 중 예약 수 (종료 전 PENDING·APPROVED·RETURN_REQUESTED 예약)", example = "3")
    private final long activeReservationCount;
    @Schema(description = "등록 일시", example = "2024-02-01T10:00:00")
    private final LocalDateTime createdAt;

    @JsonCreator(mode = JsonCreator.Mode.DISABLED)
    public MeetingRoomAdminResponse(MeetingRoom m, long activeReservationCount) {
        this.id = m.getId();
        this.name = m.getName();
        this.location = m.getLocation();
        this.capacity = m.getCapacity();
        this.status = m.getStatus();
        this.activeReservationCount = activeReservationCount;
        this.createdAt = m.getCreatedAt();
    }
}
