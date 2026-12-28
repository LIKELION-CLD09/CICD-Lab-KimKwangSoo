package com.lionbook.project.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;

@Schema(description = "예약 반려 요청")
@Getter
public class ReservationRejectRequest {

    @Schema(description = "반려 사유 (필수, 최대 255자)", example = "전사 행사로 해당 시간 사용 불가")
    @NotBlank(message = "반려 사유를 입력해주세요.")
    @Size(max = 255, message = "반려 사유는 255자 이하로 입력해주세요.")
    private String reason;
}
