package com.lionbook.project.controller;

import com.lionbook.project.common.ApiResponse;
import com.lionbook.project.dto.RoomTimelineResponse;
import com.lionbook.project.security.CustomUserDetails;
import com.lionbook.project.service.MeetingRoomService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

@Tag(name = "회의실", description = "회의실 예약 현황 조회")
@RestController
@RequestMapping("/api/rooms")
@RequiredArgsConstructor
public class MeetingRoomController {

    private final MeetingRoomService meetingRoomService;

    @Operation(summary = "회의실 예약 현황 조회", description = "date(yyyy-MM-dd) 하루 동안 비활성화되지 않은 모든 회의실과 그날에 걸친 예약 시간대를 함께 반환. 신청 대기·승인·반납 확인 대기 예약만 시간대로 표시하고, 다른 사람 예약은 purpose를 비워 시간·상태만 보여줌. date가 없거나 형식이 틀리면 400")
    @GetMapping("/reservations")
    public ApiResponse<List<RoomTimelineResponse>> getTimeline(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ApiResponse.ok(meetingRoomService.getRoomTimelineList(date, user.getUserId()));
    }
}
