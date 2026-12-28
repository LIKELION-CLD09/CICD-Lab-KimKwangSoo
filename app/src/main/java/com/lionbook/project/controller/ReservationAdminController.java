package com.lionbook.project.controller;

import com.lionbook.project.common.ApiResponse;
import com.lionbook.project.common.ReservationStatus;
import com.lionbook.project.common.ResourceType;
import com.lionbook.project.dto.AdminReservationResponse;
import com.lionbook.project.dto.PageResponse;
import com.lionbook.project.dto.ReservationDetailResponse;
import com.lionbook.project.dto.ReservationRejectRequest;
import com.lionbook.project.dto.ReservationSummaryResponse;
import com.lionbook.project.dto.ReturnCompleteRequest;
import com.lionbook.project.security.CustomUserDetails;
import com.lionbook.project.service.ReservationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;

@Tag(name = "관리자 예약", description = "예약 목록·요약·상세 조회/승인/반려/반납 완료/미방문 처리")
@RestController
@RequestMapping("/api/admin/reservations")
@RequiredArgsConstructor
public class ReservationAdminController {

    private final ReservationService reservationService;

    @Operation(summary = "전체 예약 목록 조회", description = "장비·회의실 예약 전체를 조회. resourceType·status로 필터링하고, userName은 신청자 이름 부분 일치, from·to(yyyy-MM-ddTHH:mm:ss)를 함께 주면 사용 기간이 그 범위와 겹치는 예약만 반환(지난 기간도 조회 가능). from·to 중 하나만 주거나 from이 to보다 늦으면 400. page는 0부터 시작 (기본 10개, 최신 신청순)")
    @GetMapping
    public ApiResponse<PageResponse<AdminReservationResponse>> getReservations(
            @RequestParam(required = false) ResourceType resourceType,
            @RequestParam(required = false) ReservationStatus status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime to,
            @RequestParam(required = false) String userName,
            @ParameterObject @PageableDefault(size = 10, sort = "id", direction = Sort.Direction.DESC) Pageable pageable) {
        return ApiResponse.ok(reservationService.getAdminList(resourceType, status, from, to, userName, pageable));
    }

    @Operation(summary = "예약 요약 건수 조회", description = "예약 관리 화면 상단 카드용. 승인 대기(PENDING), 반납 확인 대기(RETURN_REQUESTED), 반납 지연(APPROVED이면서 종료 일시가 지남), 오늘 이용(사용 기간이 오늘에 걸치면서 APPROVED) 건수를 반환")
    @GetMapping("/summary")
    public ApiResponse<ReservationSummaryResponse> getSummary() {
        return ApiResponse.ok(reservationService.getSummary());
    }

    @Operation(summary = "예약 상세 조회", description = "예약 대상(장비·회의실 정보와 현재 상태), 신청자(이름·사번·아이디), 사용 정보와 처리 이력(오래된 순)을 함께 반환. 같은 대상의 그날 예약 현황은 장비 예약 현황·회의실 예약 현황 API를 사용. 예약이 없으면 404")
    @GetMapping("/{id}")
    public ApiResponse<ReservationDetailResponse> getReservation(@PathVariable Long id) {
        return ApiResponse.ok(reservationService.getDetail(id));
    }

    @Operation(summary = "예약 승인", description = "신청 대기(PENDING) 상태이면서 종료 전인 예약만 승인(APPROVED)되고, 그 외에는 409. 이미 사용 시간이 시작된 예약도 종료 전이면 승인 가능. 예약이 없으면 404")
    @PostMapping("/{id}/approve")
    public ApiResponse<Void> approveReservation(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        reservationService.approve(id, user.getUserId());
        return ApiResponse.ok(null);
    }

    @Operation(summary = "예약 반려", description = "신청 대기(PENDING) 상태인 예약만 반려(REJECTED)되고, 그 외에는 409. 반려 사유는 필수(없으면 400)이며 예약과 처리 이력에 함께 저장. 예약이 없으면 404")
    @PostMapping("/{id}/reject")
    public ApiResponse<Void> rejectReservation(
            @PathVariable Long id,
            @RequestBody @Valid ReservationRejectRequest req,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        reservationService.reject(id, user.getUserId(), req.getReason());
        return ApiResponse.ok(null);
    }

    @Operation(summary = "반납 완료", description = "반납 확인 대기(RETURN_REQUESTED) 상태인 예약만 반납 완료(RETURNED)되고, 그 외에는 409. 기타사항(note)은 선택이며 요청 본문을 생략해도 됨. 입력하면 예약과 처리 이력에 함께 저장. 예약이 없으면 404")
    @PostMapping("/{id}/return-complete")
    public ApiResponse<Void> completeReturn(
            @PathVariable Long id,
            @RequestBody(required = false) @Valid ReturnCompleteRequest req,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        reservationService.completeReturn(id, user.getUserId(), req != null ? req.getNote() : null);
        return ApiResponse.ok(null);
    }

    @Operation(summary = "미방문 처리", description = "승인(APPROVED) 상태이면서 사용 시작 일시가 지난 예약만 미방문(NO_SHOW)으로 바뀌고, 그 외에는 409. 예약이 없으면 404")
    @PostMapping("/{id}/no-show")
    public ApiResponse<Void> noShowReservation(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        reservationService.noShow(id, user.getUserId());
        return ApiResponse.ok(null);
    }
}
