package com.lionbook.project.controller;

import com.lionbook.project.common.ApiResponse;
import com.lionbook.project.common.ReservationStatus;
import com.lionbook.project.common.ResourceType;
import com.lionbook.project.dto.MyReservationResponse;
import com.lionbook.project.dto.PageResponse;
import com.lionbook.project.dto.ReservationCreateRequest;
import com.lionbook.project.security.CustomUserDetails;
import com.lionbook.project.service.ReservationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Pattern;
import lombok.RequiredArgsConstructor;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@Tag(name = "예약", description = "장비·회의실 예약 신청/내역 조회/취소/반납 신청")
@RestController
@RequestMapping("/api/reservations")
@RequiredArgsConstructor
public class ReservationController {

    private final ReservationService reservationService;

    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "예약 신청", description = "신청 대기(PENDING) 상태로 등록. 시작 일시가 종료 일시보다 늦거나 이미 지난 시각이면 400, 대상이 없거나 비활성화되었으면 404, 대상이 사용 가능(AVAILABLE) 상태가 아니거나 신청 대기·승인·반납 확인 대기 중인 예약과 시간대가 겹치면 409")
    @PostMapping
    public ApiResponse<Long> createReservation(
            @RequestBody @Valid ReservationCreateRequest req,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ApiResponse.ok(reservationService.create(req, user.getUserId()));
    }

    @Operation(summary = "내 예약 내역 조회", description = "로그인한 사용자의 예약만 조회. period=current는 아직 끝나지 않았거나 반납 처리가 남은(APPROVED·RETURN_REQUESTED) 예약, period=past는 그 외 지난 예약, 생략하면 전체. resourceType·status로 필터링하고, page는 0부터 시작 (기본 10개, 사용 시작 일시 최신순)")
    @GetMapping("/me")
    public ApiResponse<PageResponse<MyReservationResponse>> getMyReservations(
            @RequestParam(required = false)
            @Pattern(regexp = "current|past", message = "period는 current 또는 past만 가능합니다.")
            String period,
            @RequestParam(required = false) ResourceType resourceType,
            @RequestParam(required = false) ReservationStatus status,
            @ParameterObject @PageableDefault(size = 10, sort = "startAt", direction = Sort.Direction.DESC) Pageable pageable,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ApiResponse.ok(reservationService.getMyList(user.getUserId(), period, resourceType, status, pageable));
    }

    @Operation(summary = "예약 취소", description = "본인 예약만 취소 가능(아니면 403). 신청 대기(PENDING)·승인(APPROVED) 상태이면서 시작 전인 예약만 취소되고, 그 외에는 409")
    @PostMapping("/{id}/cancel")
    public ApiResponse<Void> cancelReservation(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        reservationService.cancel(id, user.getUserId());
        return ApiResponse.ok(null);
    }

    @Operation(summary = "반납 신청", description = "본인 예약만 신청 가능(아니면 403). 승인(APPROVED) 상태이면서 이미 시작된 예약만 반납 확인 대기(RETURN_REQUESTED)로 바뀌고, 그 외에는 409. 시작 전 예약은 취소를 이용. 실제 반납 완료는 관리자가 처리")
    @PostMapping("/{id}/return-request")
    public ApiResponse<Void> requestReturn(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        reservationService.returnReservation(id, user.getUserId());
        return ApiResponse.ok(null);
    }
}
