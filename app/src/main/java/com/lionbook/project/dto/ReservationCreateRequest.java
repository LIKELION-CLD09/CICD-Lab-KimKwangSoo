package com.lionbook.project.dto;

import com.lionbook.project.common.ResourceType;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import java.time.LocalDateTime;

@Schema(description = "예약 신청 요청")
@Getter
public class ReservationCreateRequest {

    @Schema(description = "예약 대상 유형 (EQUIPMENT: 장비, ROOM: 회의실)", example = "EQUIPMENT")
    @NotNull(message = "예약 유형을 선택해주세요.")
    private ResourceType resourceType;

    @Schema(description = "예약 대상 ID (resourceType에 따라 장비 ID 또는 회의실 ID)", example = "1")
    @NotNull(message = "예약 대상의 id를 입력해주세요.")
    private Long resourceId;

    @Schema(description = "사용 목적", example = "고객사 미팅 시연")
    @NotBlank(message = "대여 혹은 예약 목적을 입력해주세요.")
    @Size(max=255)
    private String purpose;

    @Schema(description = "사용 시작 일시", example = "2030-01-15T10:00:00")
    @NotNull(message = "시작 일시 입력해주세요.")
    private LocalDateTime startAt;

    @Schema(description = "사용 종료 일시 (시작 일시보다 늦어야 함)", example = "2030-01-15T12:00:00")
    @NotNull(message = "종료 일시를 입력해주세요.")
    private LocalDateTime endAt;
}
