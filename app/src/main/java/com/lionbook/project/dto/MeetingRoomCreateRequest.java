package com.lionbook.project.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.Getter;

@Schema(description = "회의실 등록 요청")
@Getter
public class MeetingRoomCreateRequest {

    @Schema(description = "회의실 명칭", example = "회의실 E")
    @NotBlank(message = "회의실 명칭을 입력해주세요.")
    @Size(max=100)
    private String name;

    @Schema(description = "위치 (층)", example = "5층 동편")
    @NotBlank(message = "회의실 위치를 입력해주세요.")
    @Size(max=100)
    private String location;

    @Schema(description = "수용 인원", example = "8")
    @NotNull(message = "수용 인원을 입력해주세요.")
    @Positive
    private Integer capacity;
}
