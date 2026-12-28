package com.lionbook.project.service;

import com.lionbook.project.common.ReservationStatus;
import com.lionbook.project.common.ResourceType;
import com.lionbook.project.common.Status;
import com.lionbook.project.common.exception.ConflictException;
import com.lionbook.project.common.exception.ForbiddenException;
import com.lionbook.project.common.exception.NotFoundException;
import com.lionbook.project.common.exception.ValidationException;
import com.lionbook.project.domain.Equipment;
import com.lionbook.project.domain.MeetingRoom;
import com.lionbook.project.domain.Reservation;
import com.lionbook.project.domain.ReservationHistory;
import com.lionbook.project.domain.User;
import com.lionbook.project.dto.AdminReservationResponse;
import com.lionbook.project.dto.MyReservationResponse;
import com.lionbook.project.dto.PageResponse;
import com.lionbook.project.dto.ReservationCreateRequest;
import com.lionbook.project.dto.ReservationDetailResponse;
import com.lionbook.project.dto.ReservationHistoryResponse;
import com.lionbook.project.dto.ReservationSummaryResponse;
import com.lionbook.project.repository.EquipmentRepository;
import com.lionbook.project.repository.MeetingRoomRepository;
import com.lionbook.project.repository.ReservationHistoryRepository;
import com.lionbook.project.repository.ReservationRepository;
import com.lionbook.project.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ReservationService {

    // 반려·취소·반납 완료·미방문 예약은 시간대를 차지하지 않음
    private static final List<ReservationStatus> ACTIVE_STATUSES =
            List.of(ReservationStatus.PENDING, ReservationStatus.APPROVED, ReservationStatus.RETURN_REQUESTED);

    // 종료 시각이 지나도 반납 신청·반납 확인이 남아 있어 "현재 예약"에 계속 보여야 하는 상태
    private static final List<ReservationStatus> ONGOING_STATUSES =
            List.of(ReservationStatus.APPROVED, ReservationStatus.RETURN_REQUESTED);

    private final ReservationRepository reservationRepository;
    private final UserRepository userRepository;
    private final EquipmentRepository equipmentRepository;
    private final MeetingRoomRepository meetingRoomRepository;
    private final ReservationHistoryRepository reservationHistoryRepository;

    @Transactional
    public Long create(ReservationCreateRequest req, Long userId) {
        // 1. 사용 시작 일시가 사용 종료 일시보다 이른 시간인지 확인
        //    isBefore를 부정해 비교하므로 시작과 종료가 같은 0분짜리 예약도 함께 걸러짐
        if (!req.getStartAt().isBefore(req.getEndAt())) {
            throw new ValidationException("사용 시작 일시는 사용 종료 일시보다 이른 시간이어야 합니다.");
        }
        // 2. 시작 일시가 이미 지난 시간인지 확인
        //    현재 시각과 정확히 같은 경우도 이미 시작된 예약으로 보고 막음
        if (!req.getStartAt().isAfter(LocalDateTime.now())) {
            throw new ValidationException("사용 시작 일시는 현재 시각보다 늦은 시간이어야 합니다.");
        }

        Reservation.ReservationBuilder builder = Reservation.builder()
                .resourceType(req.getResourceType())
                // 세션 인증을 통과한 사용자라 존재 확인 없이 FK 연결용 참조만 가져옴
                .user(userRepository.getReferenceById(userId))
                .purpose(req.getPurpose())
                .startAt(req.getStartAt())
                .endAt(req.getEndAt());

        // 3. 예약 대상을 잠근 뒤, 겹치는 시간대의 예약이 존재하는지 확인(승인 대기중인 예약과도 겹치면 안됨)
        if (req.getResourceType() == ResourceType.EQUIPMENT) {
            // 행 잠금(SELECT ... FOR UPDATE)으로 조회해, 같은 장비에 동시에 들어온 신청은
            // 앞선 트랜잭션이 끝날 때까지 기다렸다가 겹침 확인을 하도록 순서를 강제함
            // 비활성화된 장비는 관리 목록에서 사라진 대상이라 없는 장비와 똑같이 404로 처리
            Equipment equipment = equipmentRepository.findByIdForUpdate(req.getResourceId())
                    .filter(e -> !e.isDeleted())
                    .orElseThrow(() -> new NotFoundException("장비를 찾을 수 없습니다."));
            // 점검중·사용 불가 장비는 존재하지만 지금 상태로는 예약할 수 없으므로 409
            if (equipment.getStatus() != Status.AVAILABLE) {
                throw new ConflictException("현재 예약할 수 없는 장비입니다.");
            }
            // 반려·취소 등 끝난 예약은 제외하고, 신청 대기 중인 예약까지 포함해 시간대가 겹치는지 확인
            if (reservationRepository.existsOverlapByEquipment(
                    equipment.getId(), ACTIVE_STATUSES, req.getStartAt(), req.getEndAt())) {
                throw new ConflictException("이미 예약된 시간대입니다.");
            }
            builder.equipment(equipment);
        } else {
            // 회의실도 장비와 같은 순서(잠금 조회 -> 상태 확인 -> 겹침 확인)로 검증
            MeetingRoom room = meetingRoomRepository.findByIdForUpdate(req.getResourceId())
                    .filter(m -> !m.isDeleted())
                    .orElseThrow(() -> new NotFoundException("회의실을 찾을 수 없습니다."));
            if (room.getStatus() != Status.AVAILABLE) {
                throw new ConflictException("현재 예약할 수 없는 회의실입니다.");
            }
            if (reservationRepository.existsOverlapByRoom(
                    room.getId(), ACTIVE_STATUSES, req.getStartAt(), req.getEndAt())) {
                throw new ConflictException("이미 예약된 시간대입니다.");
            }
            builder.room(room);
        }

        Reservation reservation = reservationRepository.save(builder.build());
        saveHistory(reservation, null, reservation.getUser(), null);
        return reservation.getId();
    }

    @Transactional(readOnly = true)
    public PageResponse<MyReservationResponse> getMyList(Long userId, String period, ResourceType resourceType,
                                                         ReservationStatus status, Pageable pageable) {
        return new PageResponse<>(reservationRepository.searchMine(
                userId, period, resourceType, status, ONGOING_STATUSES, LocalDateTime.now(), pageable)
                .map(MyReservationResponse::new));
    }

    @Transactional
    public void cancel(Long reservationId, Long userId) {
        Reservation reservation = checkReservation(reservationId, userId);
        if (reservation.getStatus() != ReservationStatus.PENDING
                && reservation.getStatus() != ReservationStatus.APPROVED) {
            throw new ConflictException("취소할 수 없는 예약입니다.");
        }
        if (!reservation.getStartAt().isAfter(LocalDateTime.now())) {
            throw new ConflictException("이미 시작된 예약은 취소할 수 없습니다.");
        }
        ReservationStatus fromStatus = reservation.getStatus();
        reservation.setStatus(ReservationStatus.CANCELED);
        saveHistory(reservation, fromStatus, reservation.getUser(), null);
    }

    @Transactional
    public void returnReservation(Long reservationId, Long userId) {
        Reservation reservation = checkReservation(reservationId, userId);
        if (reservation.getStatus() != ReservationStatus.APPROVED) {
            throw new ConflictException("반납 신청할 수 없는 예약입니다.");
        }
        if (reservation.getStartAt().isAfter(LocalDateTime.now())) {
            throw new ConflictException("아직 시작하지 않은 예약은 반납 신청할 수 없습니다. 취소를 이용해 주세요.");
        }
        ReservationStatus fromStatus = reservation.getStatus();
        reservation.setStatus(ReservationStatus.RETURN_REQUESTED);
        saveHistory(reservation, fromStatus, reservation.getUser(), null);
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminReservationResponse> getAdminList(ResourceType resourceType, ReservationStatus status,
                                                               LocalDateTime from, LocalDateTime to,
                                                               String userName, Pageable pageable) {
        // 기간 필터는 시작·종료가 모두 있어야 의미가 있으므로 하나만 오면 잘못된 요청으로 봄
        // 관리자는 지난 예약도 찾아봐야 하므로 지난 시각 조회는 허용
        if ((from == null) != (to == null)) {
            throw new ValidationException("조회 시작 일시와 조회 종료 일시는 함께 입력해야 합니다.");
        }
        if (from != null && !from.isBefore(to)) {
            throw new ValidationException("조회 시작 일시는 조회 종료 일시보다 이른 시간이어야 합니다.");
        }

        return new PageResponse<>(reservationRepository.searchAdmin(
                resourceType,
                status,
                StringUtils.hasText(userName) ? userName : null,
                from,
                to,
                pageable).map(AdminReservationResponse::new));
    }

    @Transactional(readOnly = true)
    public ReservationDetailResponse getDetail(Long reservationId) {
        Reservation reservation = reservationRepository.findDetailById(reservationId)
                .orElseThrow(() -> new NotFoundException("예약을 찾을 수 없습니다."));
        List<ReservationHistoryResponse> histories = reservationHistoryRepository
                .findByReservationIdOrderByIdAsc(reservationId).stream()
                .map(ReservationHistoryResponse::new)
                .toList();
        return new ReservationDetailResponse(reservation, histories);
    }

    @Transactional(readOnly = true)
    public ReservationSummaryResponse getSummary() {
        LocalDateTime now = LocalDateTime.now();
        LocalDate today = now.toLocalDate();
        return new ReservationSummaryResponse(
                reservationRepository.countByStatus(ReservationStatus.PENDING),
                reservationRepository.countByStatus(ReservationStatus.RETURN_REQUESTED),
                // 반납 지연: 승인 상태인데 사용 종료 일시가 지나 아직 반납 신청이 없는 예약
                reservationRepository.countByStatusAndEndAtBefore(ReservationStatus.APPROVED, now),
                reservationRepository.countByStatusAndStartAtBeforeAndEndAtAfter(
                        ReservationStatus.APPROVED, today.plusDays(1).atStartOfDay(), today.atStartOfDay()));
    }

    @Transactional
    public void approve(Long reservationId, Long adminId) {
        Reservation reservation = findReservation(reservationId);
        if (reservation.getStatus() != ReservationStatus.PENDING) {
            throw new ConflictException("승인할 수 없는 예약입니다.");
        }
        // 이미 사용 중인 예약은 승인할 수 있지만, 종료된 예약은 승인해도 쓸 수 없으므로 막음
        if (!reservation.getEndAt().isAfter(LocalDateTime.now())) {
            throw new ConflictException("이미 종료된 예약은 승인할 수 없습니다.");
        }
        process(reservation, ReservationStatus.APPROVED, adminId, null);
    }

    @Transactional
    public void reject(Long reservationId, Long adminId, String reason) {
        Reservation reservation = findReservation(reservationId);
        if (reservation.getStatus() != ReservationStatus.PENDING) {
            throw new ConflictException("반려할 수 없는 예약입니다.");
        }
        reservation.setRejectReason(reason);
        process(reservation, ReservationStatus.REJECTED, adminId, reason);
    }

    @Transactional
    public void completeReturn(Long reservationId, Long adminId, String note) {
        Reservation reservation = findReservation(reservationId);
        if (reservation.getStatus() != ReservationStatus.RETURN_REQUESTED) {
            throw new ConflictException("반납 신청된 예약만 반납 완료 처리할 수 있습니다.");
        }
        // 기타사항은 선택 입력이라 빈 문자열은 값이 없는 것으로 저장
        String returnNote = StringUtils.hasText(note) ? note : null;
        reservation.setReturnNote(returnNote);
        process(reservation, ReservationStatus.RETURNED, adminId, returnNote);
    }

    @Transactional
    public void noShow(Long reservationId, Long adminId) {
        Reservation reservation = findReservation(reservationId);
        if (reservation.getStatus() != ReservationStatus.APPROVED) {
            throw new ConflictException("미방문 처리할 수 없는 예약입니다.");
        }
        // 사용 시작 전에는 방문하지 않았다고 판단할 수 없으므로 시작 이후에만 허용
        if (reservation.getStartAt().isAfter(LocalDateTime.now())) {
            throw new ConflictException("아직 시작하지 않은 예약은 미방문 처리할 수 없습니다.");
        }
        process(reservation, ReservationStatus.NO_SHOW, adminId, null);
    }

    // 관리자 처리 공통: 상태 변경과 함께 마지막 처리자·처리 시각을 기록하고 이력을 남김
    private void process(Reservation reservation, ReservationStatus toStatus, Long adminId, String note) {
        ReservationStatus fromStatus = reservation.getStatus();
        User admin = userRepository.getReferenceById(adminId);
        reservation.setStatus(toStatus);
        reservation.setProcessedBy(admin);
        reservation.setProcessedAt(LocalDateTime.now());
        saveHistory(reservation, fromStatus, admin, note);
    }

    // 상태가 바뀔 때마다 같은 트랜잭션에서 이력을 남겨, 상태 변경과 이력이 어긋나지 않게 함
    // toStatus는 이미 바뀐 예약의 현재 상태를 그대로 사용
    private void saveHistory(Reservation reservation, ReservationStatus fromStatus, User actor, String note) {
        reservationHistoryRepository.save(ReservationHistory.builder()
                .reservation(reservation)
                .fromStatus(fromStatus)
                .toStatus(reservation.getStatus())
                .actor(actor)
                .note(note)
                .build());
    }

    private Reservation findReservation(Long reservationId) {
        return reservationRepository.findById(reservationId)
                .orElseThrow(() -> new NotFoundException("예약을 찾을 수 없습니다."));
    }

    private Reservation checkReservation(Long reservationId, Long userId) {
        Reservation reservation = reservationRepository.findById(reservationId)
                .orElseThrow(() -> new NotFoundException("예약을 찾을 수 없습니다."));
        if (!reservation.getUser().getId().equals(userId)) {
            throw new ForbiddenException("본인의 예약이 아닙니다.");
        }
        return reservation;
    }

}
