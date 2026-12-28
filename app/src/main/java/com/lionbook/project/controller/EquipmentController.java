package com.lionbook.project.controller;

import com.lionbook.project.common.ApiResponse;
import com.lionbook.project.common.EquipmentType;
import com.lionbook.project.dto.EquipmentResponse;
import com.lionbook.project.dto.PageResponse;
import com.lionbook.project.dto.ReservationSlotResponse;
import com.lionbook.project.security.CustomUserDetails;
import com.lionbook.project.service.EquipmentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Tag(name = "장비", description = "예약 가능한 장비 조회/장비 예약 현황 조회")
@RestController
@RequestMapping("/api/equipment")
@RequiredArgsConstructor
public class EquipmentController {

    private final EquipmentService equipmentService;

    @Operation(summary = "예약 가능한 장비 목록 조회", description = "비활성화되지 않은 사용 가능(AVAILABLE) 장비만 조회. type·name(장비명 부분 일치)으로 필터링하고, from·to(yyyy-MM-ddTHH:mm:ss)를 함께 주면 그 시간대에 신청 대기·승인·반납 확인 대기 예약이 없는 장비만 반환. from·to 중 하나만 주거나, from이 to보다 늦거나, from이 이미 지난 시각이면 400. page는 0부터 시작 (기본 10개, 등록순)")
    @GetMapping
    public ApiResponse<PageResponse<EquipmentResponse>> getAvailableEquipments(
            @RequestParam(required = false) EquipmentType type,
            @RequestParam(required = false) String name,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime to,
            @ParameterObject @PageableDefault(size = 10, sort = "id", direction = Sort.Direction.ASC) Pageable pageable) {
        return ApiResponse.ok(equipmentService.getAvailableList(type, name, from, to, pageable));
    }

    @Operation(summary = "장비 예약 현황 조회", description = "date(yyyy-MM-dd) 하루에 걸친 해당 장비의 신청 대기·승인·반납 확인 대기 예약 시간대를 시작 일시순으로 반환. 다른 사람 예약은 purpose를 비워 시간·상태만 보여줌. 장비가 없거나 비활성화되었으면 404, date가 없거나 형식이 틀리면 400")
    @GetMapping("/{id}/reservations")
    public ApiResponse<List<ReservationSlotResponse>> getEquipmentTimeline(
            @PathVariable Long id,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @AuthenticationPrincipal CustomUserDetails user) {
        return ApiResponse.ok(equipmentService.getTimeline(id, date, user.getUserId()));
    }
}
