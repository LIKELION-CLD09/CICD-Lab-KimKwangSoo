package com.lionbook.project.dto;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.lionbook.project.common.Status;
import com.lionbook.project.domain.MeetingRoom;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Getter;

import java.util.List;

@Schema(description = "회의실 예약 현황(타임라인) 조회 응답")
@Getter
public class RoomTimelineResponse {

    @Schema(description = "회의실 ID", example = "1")
    private final Long roomId;
    @Schema(description = "회의실 명칭", example = "회의실 A")
    private final String name;
    @Schema(description = "위치 (층)", example = "3층")
    private final String location;
    @Schema(description = "수용 인원", example = "8")
    private final int capacity;
    @Schema(description = "회의실 상태 (AVAILABLE: 사용 가능, MAINTENANCE: 점검중, UNAVAILABLE: 사용 불가)", example = "AVAILABLE")
    private final Status status;
    @Schema(description = "조회 날짜에 걸친 예약 시간대 목록 (시작 일시순, 예약이 없으면 빈 배열)")
    private final List<ReservationSlotResponse> slots;

    @JsonCreator(mode = JsonCreator.Mode.DISABLED)
    public RoomTimelineResponse(MeetingRoom m, List<ReservationSlotResponse> slots) {
        this.roomId = m.getId();
        this.name = m.getName();
        this.location = m.getLocation();
        this.capacity = m.getCapacity();
        this.status = m.getStatus();
        this.slots = slots;
    }
}
