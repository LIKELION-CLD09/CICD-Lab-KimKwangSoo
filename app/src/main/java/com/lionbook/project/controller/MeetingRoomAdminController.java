package com.lionbook.project.controller;

import com.lionbook.project.common.ApiResponse;
import com.lionbook.project.common.Status;
import com.lionbook.project.dto.MeetingRoomAdminResponse;
import com.lionbook.project.dto.MeetingRoomCreateRequest;
import com.lionbook.project.dto.MeetingRoomUpdateRequest;
import com.lionbook.project.service.MeetingRoomService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "관리자 회의실", description = "회의실 등록/상태 변경/조회/비활성화")
@RestController
@RequestMapping("/api/admin/rooms")
@RequiredArgsConstructor
public class MeetingRoomAdminController {

    private final MeetingRoomService meetingRoomService;

    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "회의실 등록", description = "처음 상태는 AVAILABLE로 등록")
    @PostMapping
    public ApiResponse<Long> createMeetingRoom(@RequestBody @Valid MeetingRoomCreateRequest req) {
        return ApiResponse.ok(meetingRoomService.create(req));
    }

    @Operation(summary = "회의실 목록 조회", description = "비활성화된 회의실은 제외. status·keyword(회의실명)로 필터링하고, 페이징 없이 등록순으로 전체 반환")
    @GetMapping
    public ApiResponse<List<MeetingRoomAdminResponse>> getMeetingRooms(
            @RequestParam(required = false) Status status,
            @RequestParam(required = false) String keyword) {
        return ApiResponse.ok(meetingRoomService.getAdminList(status, keyword));
    }

    @Operation(summary = "회의실 상태 변경", description = "비활성화된 회의실은 404")
    @PatchMapping("/{id}/status")
    public ApiResponse<Void> updateMeetingRoom(@RequestBody @Valid MeetingRoomUpdateRequest req, @PathVariable Long id) {
        meetingRoomService.update(req, id);
        return ApiResponse.ok(null);
    }

    @Operation(summary = "회의실 비활성화", description = "Soft Delete로 isDeleted만 true로 변경")
    @DeleteMapping("/{id}")
    public ApiResponse<Void> deleteMeetingRoom(@PathVariable Long id) {
        meetingRoomService.delete(id);
        return ApiResponse.ok(null);
    }
}
