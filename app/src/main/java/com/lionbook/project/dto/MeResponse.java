package com.lionbook.project.dto;

import com.lionbook.project.common.Role;
import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "내 정보 조회 응답")
public record MeResponse(

        @Schema(description = "사용자 ID", example = "1")
        Long userId,

        @Schema(description = "아이디", example = "lion01")
        String loginId,

        @Schema(description = "이름", example = "김사자")
        String name,

        @Schema(description = "사번", example = "20240001")
        String employeeNo,

        @Schema(description = "권한 (USER: 일반 직원, ADMIN: 총무 관리자)", example = "USER")
        Role role
) {
}
