package com.lionbook.project.dto;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.lionbook.project.common.EquipmentType;
import com.lionbook.project.domain.Equipment;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Getter;

@Schema(description = "예약 가능한 장비 목록 조회 응답")
@Getter
public class EquipmentResponse {

    @Schema(description = "장비 ID", example = "1")
    private final Long id;
    @Schema(description = "장비 유형 (LAPTOP: 노트북, PROJECTOR: 빔프로젝터, CAMERA: DSLR 카메라, TEST_DEVICE: 테스트 단말기, MICROPHONE: 회의용 마이크, OTHER: 기타)", example = "LAPTOP")
    private final EquipmentType type;
    @Schema(description = "장비명", example = "맥북 프로 14 #01")
    private final String name;
    @Schema(description = "관리번호", example = "EQ-NB-001")
    private final String assetNo;
    @Schema(description = "장비 설명", example = "M3 Pro · 18GB · 충전기 포함")
    private final String description;

    @JsonCreator(mode = JsonCreator.Mode.DISABLED)
    public EquipmentResponse(Equipment e) {
        this.id = e.getId();
        this.type = e.getType();
        this.name = e.getName();
        this.assetNo = e.getAssetNo();
        this.description = e.getDescription();
    }
}
