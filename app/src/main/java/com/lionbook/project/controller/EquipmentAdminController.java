package com.lionbook.project.controller;

import com.lionbook.project.common.ApiResponse;
import com.lionbook.project.common.EquipmentType;
import com.lionbook.project.common.Status;
import com.lionbook.project.dto.EquipmentAdminResponse;
import com.lionbook.project.dto.EquipmentCreateRequest;
import com.lionbook.project.dto.EquipmentUpdateRequest;
import com.lionbook.project.dto.PageResponse;
import com.lionbook.project.service.EquipmentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@Tag(name = "관리자 장비", description = "장비 등록/상태 변경/조회/비활성화")
@RestController
@RequestMapping("/api/admin/equipment")
@RequiredArgsConstructor
public class EquipmentAdminController {

    private final EquipmentService equipmentService;

    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "장비 등록", description = "처음 상태는 AVAILABLE로 등록. 이미 등록된 관리번호(비활성화된 장비 포함)면 409")
    @PostMapping
    public ApiResponse<Long> createEquipment(@RequestBody @Valid EquipmentCreateRequest req) {
        return ApiResponse.ok(equipmentService.create(req));
    }

    @Operation(summary = "장비 목록 조회", description = "비활성화된 장비는 제외. type·status·keyword(장비명 또는 관리번호)로 필터링하고, page는 0부터 시작 (기본 10개, 최신 등록순)")
    @GetMapping
    public ApiResponse<PageResponse<EquipmentAdminResponse>> getEquipments(
            @RequestParam(required = false) EquipmentType type,
            @RequestParam(required = false) Status status,
            @RequestParam(required = false) String keyword,
            @ParameterObject @PageableDefault(size = 10, sort = "id", direction = Sort.Direction.DESC) Pageable pageable) {
        return ApiResponse.ok(equipmentService.getAdminList(type, status, keyword, pageable));
    }

    @Operation(summary = "장비 상태 변경", description = "비활성화된 장비는 404")
    @PatchMapping("/{id}/status")
    public ApiResponse<Void> updateEquipment(@RequestBody @Valid EquipmentUpdateRequest req, @PathVariable Long id) {
        equipmentService.update(req, id);
        return ApiResponse.ok(null);
    }

    @Operation(summary = "장비 비활성화", description = "Soft Delete로 isDeleted만 true로 변경")
    @DeleteMapping("/{id}")
    public ApiResponse<Void> deleteEquipment(@PathVariable Long id) {
        equipmentService.delete(id);
        return ApiResponse.ok(null);
    }
}
