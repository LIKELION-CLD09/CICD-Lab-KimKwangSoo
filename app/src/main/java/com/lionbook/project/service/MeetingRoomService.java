package com.lionbook.project.service;

import com.lionbook.project.common.ReservationStatus;
import com.lionbook.project.common.Status;
import com.lionbook.project.common.exception.NotFoundException;
import com.lionbook.project.domain.MeetingRoom;
import com.lionbook.project.domain.Reservation;
import com.lionbook.project.dto.*;
import com.lionbook.project.repository.MeetingRoomRepository;
import com.lionbook.project.repository.ReservationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class MeetingRoomService {

    private static final List<ReservationStatus> ACTIVE_STATUSES =
            List.of(ReservationStatus.PENDING, ReservationStatus.APPROVED, ReservationStatus.RETURN_REQUESTED);

    private final MeetingRoomRepository meetingRoomRepository;
    private final ReservationRepository reservationRepository;

    @Transactional
    public Long create(MeetingRoomCreateRequest req) {
        MeetingRoom meetingRoom = MeetingRoom.builder()
                .name(req.getName())
                .location(req.getLocation())
                .capacity(req.getCapacity())
                .build();
        return meetingRoomRepository.save(meetingRoom).getId();
    }

    @Transactional(readOnly = true)
    public List<MeetingRoomAdminResponse> getAdminList(Status status, String keyword) {
        List<MeetingRoom> rooms = meetingRoomRepository.search(
                status,
                StringUtils.hasText(keyword) ? keyword : null);

        List<Long> ids = rooms.stream().map(MeetingRoom::getId).toList();
        Map<Long, Long> counts = ids.isEmpty() ? Map.of()
                : reservationRepository.countActiveByRoomIds(ids, ACTIVE_STATUSES, LocalDateTime.now()).stream()
                .collect(Collectors.toMap(row -> (Long) row[0], row -> (Long) row[1]));

        return rooms.stream()
                .map(m -> new MeetingRoomAdminResponse(m, counts.getOrDefault(m.getId(), 0L)))
                .toList();
    }

    @Transactional
    public void update(MeetingRoomUpdateRequest req, Long id) {
        MeetingRoom meetingRoom = checkMeetingRoom(id);
        meetingRoom.setStatus(req.getStatus());
    }

    @Transactional(readOnly = true)
    public List<RoomTimelineResponse> getRoomTimelineList(LocalDate date, Long userId) {
        List<MeetingRoom> rooms = meetingRoomRepository.search(null, null);
        List<Long> ids = rooms.stream().map(MeetingRoom::getId).toList();
        if (ids.isEmpty()) {
            return List.of();
        }
        LocalDateTime from = date.atStartOfDay();
        LocalDateTime to = date.plusDays(1).atStartOfDay();
        List<Reservation> reservations =
                reservationRepository.findRoomSlots(ids, ACTIVE_STATUSES, from, to);
        Map<Long, List<ReservationSlotResponse>> slotsByRoom = reservations.stream()
                .collect(Collectors.groupingBy(
                        r -> r.getRoom().getId(),
                        Collectors.mapping(r -> new ReservationSlotResponse(r, userId), Collectors.toList())));
        return rooms.stream()
                .map(m -> new RoomTimelineResponse(m, slotsByRoom.getOrDefault(m.getId(), List.of())))
                .toList();
    }

    @Transactional
    public void delete(Long id) {
        checkMeetingRoom(id).setDeleted(true);
    }

    private MeetingRoom checkMeetingRoom(Long id) {
        MeetingRoom meetingRoom = meetingRoomRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("회의실을 찾을 수 없습니다."));
        if (meetingRoom.isDeleted()) {
            throw new NotFoundException("회의실을 찾을 수 없습니다.");
        }
        return meetingRoom;
    }
}
