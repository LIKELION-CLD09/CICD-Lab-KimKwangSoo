package com.lionbook.project.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Getter;

@Schema(description = "관리자 예약 요약 건수 조회 응답")
@Getter
@AllArgsConstructor
public class ReservationSummaryResponse {

    @Schema(description = "승인 대기 건수 (PENDING)", example = "5")
    private final long pendingCount;
    @Schema(description = "반납 확인 대기 건수 (RETURN_REQUESTED)", example = "3")
    private final long returnRequestedCount;
    @Schema(description = "반납 지연 건수 (APPROVED이면서 사용 종료 일시가 지남)", example = "1")
    private final long overdueCount;
    @Schema(description = "오늘 이용 건수 (사용 기간이 오늘에 걸치면서 APPROVED)", example = "12")
    private final long todayCount;
}
