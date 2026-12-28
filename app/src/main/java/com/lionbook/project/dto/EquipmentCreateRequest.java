package com.lionbook.project.dto;

import com.lionbook.project.common.EquipmentType;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;

@Schema(description = "장비 등록 요청")
@Getter
public class EquipmentCreateRequest {

    @Schema(description = "장비 유형 (LAPTOP: 노트북, PROJECTOR: 빔프로젝터, CAMERA: DSLR 카메라, TEST_DEVICE: 테스트 단말기, MICROPHONE: 회의용 마이크, OTHER: 기타)", example = "LAPTOP")
    @NotNull(message = "장비 유형을 선택해주세요.")
    private EquipmentType type;

    @Schema(description = "장비명", example = "맥북 프로 14 #01")
    @NotBlank(message = "장비의 이름을 입력해주세요.")
    @Size(max=100)
    private String name;

    @Schema(description = "관리번호", example = "EQ-NB-001")
    @NotBlank(message = "장비의 관리번호를 입력해주세요.")
    @Size(max=30)
    private String assetNo;

    @Schema(description = "장비 설명", example = "M3 Pro · 18GB")
    @Size(max=255)
    private String description;
}
