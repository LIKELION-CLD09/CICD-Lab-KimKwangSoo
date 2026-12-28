package com.lionbook.project.dto;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.lionbook.project.common.ReservationStatus;
import com.lionbook.project.domain.Reservation;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Getter;

import java.time.LocalDateTime;

@Schema(description = "타임라인의 예약 시간대 (회의실·장비 공통)")
@Getter
public class ReservationSlotResponse {

    @Schema(description = "사용 시작 일시", example = "2026-12-08T14:00:00")
    private final LocalDateTime startAt;
    @Schema(description = "사용 종료 일시", example = "2026-12-08T15:00:00")
    private final LocalDateTime endAt;
    @Schema(description = "예약 상태 (PENDING: 신청 대기, APPROVED: 승인, RETURN_REQUESTED: 반납 확인 대기)", example = "APPROVED")
    private final ReservationStatus status;
    @Schema(description = "로그인한 사용자 본인의 예약 여부", example = "true")
    private final boolean mine;
    @Schema(description = "사용 목적 (본인 예약일 때만, 다른 사람 예약이면 null)", example = "주간 스프린트 회의")
    private final String purpose;

    @JsonCreator(mode = JsonCreator.Mode.DISABLED)
    public ReservationSlotResponse(Reservation r, Long userId) {
        this.startAt = r.getStartAt();
        this.endAt = r.getEndAt();
        this.status = r.getStatus();
        this.mine = r.getUser().getId().equals(userId);
        this.purpose = mine ? r.getPurpose() : null;
    }
}
