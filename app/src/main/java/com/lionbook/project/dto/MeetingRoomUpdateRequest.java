package com.lionbook.project.dto;

import com.lionbook.project.common.Status;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;

@Schema(description = "회의실 상태 변경 요청")
@Getter
public class MeetingRoomUpdateRequest {

    @Schema(description = "회의실 상태 (AVAILABLE: 사용 가능, MAINTENANCE: 점검중, UNAVAILABLE: 사용 불가)", example = "MAINTENANCE")
    @NotNull(message = "변경할 상태를 선택해주세요.")
    private Status status;
}
