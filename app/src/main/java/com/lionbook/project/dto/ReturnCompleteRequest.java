package com.lionbook.project.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Size;
import lombok.Getter;

@Schema(description = "반납 완료 처리 요청")
@Getter
public class ReturnCompleteRequest {

    @Schema(description = "기타사항 (파손·분실 등, 선택, 최대 255자)", example = "충전기 케이블 피복 손상")
    @Size(max = 255, message = "기타사항은 255자 이하로 입력해주세요.")
    private String note;
}
