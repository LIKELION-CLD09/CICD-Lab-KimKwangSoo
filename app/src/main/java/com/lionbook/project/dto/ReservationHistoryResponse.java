package com.lionbook.project.dto;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.lionbook.project.common.ReservationStatus;
import com.lionbook.project.domain.ReservationHistory;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Getter;

import java.time.LocalDateTime;

@Schema(description = "예약 처리 이력")
@Getter
public class ReservationHistoryResponse {

    @Schema(description = "변경 전 상태 (예약 신청 이력이면 null)", example = "PENDING")
    private final ReservationStatus fromStatus;
    @Schema(description = "변경 후 상태", example = "APPROVED")
    private final ReservationStatus toStatus;
    @Schema(description = "상태를 바꾼 사용자 이름 (신청·취소·반납 신청은 직원, 그 외는 관리자)", example = "총무팀 관리자")
    private final String actorName;
    @Schema(description = "메모 (반려 사유 또는 반납 기타사항, 없으면 null)", example = "충전기 케이블 피복 손상")
    private final String note;
    @Schema(description = "처리 일시", example = "2026-12-06T15:21:00")
    private final LocalDateTime createdAt;

    @JsonCreator(mode = JsonCreator.Mode.DISABLED)
    public ReservationHistoryResponse(ReservationHistory h) {
        this.fromStatus = h.getFromStatus();
        this.toStatus = h.getToStatus();
        this.actorName = h.getActor().getName();
        this.note = h.getNote();
        this.createdAt = h.getCreatedAt();
    }
}
