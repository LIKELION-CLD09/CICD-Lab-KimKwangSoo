package com.lionbook.project.service;

import com.lionbook.project.common.EquipmentType;
import com.lionbook.project.common.ReservationStatus;
import com.lionbook.project.common.Status;
import com.lionbook.project.common.exception.DuplicateException;
import com.lionbook.project.common.exception.NotFoundException;
import com.lionbook.project.common.exception.ValidationException;
import com.lionbook.project.domain.Equipment;
import com.lionbook.project.dto.EquipmentAdminResponse;
import com.lionbook.project.dto.EquipmentCreateRequest;
import com.lionbook.project.dto.EquipmentResponse;
import com.lionbook.project.dto.EquipmentUpdateRequest;
import com.lionbook.project.dto.PageResponse;
import com.lionbook.project.dto.ReservationSlotResponse;
import com.lionbook.project.repository.EquipmentRepository;
import com.lionbook.project.repository.ReservationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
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
public class EquipmentService {

    private static final List<ReservationStatus> ACTIVE_STATUSES =
            List.of(ReservationStatus.PENDING, ReservationStatus.APPROVED, ReservationStatus.RETURN_REQUESTED);

    private final EquipmentRepository equipmentRepository;
    private final ReservationRepository reservationRepository;

    @Transactional
    public Long create(EquipmentCreateRequest req) {
        if (equipmentRepository.existsByAssetNo(req.getAssetNo())) {
            throw new DuplicateException("이미 등록된 관리번호입니다.");
        }

        Equipment equipment = Equipment.builder()
                .type(req.getType())
                .name(req.getName())
                .assetNo(req.getAssetNo())
                .description(req.getDescription())
                .build();

        try {
            return equipmentRepository.saveAndFlush(equipment).getId();
        } catch (DataIntegrityViolationException e) {
            throw new DuplicateException("이미 등록된 관리번호입니다.");
        }
    }

    @Transactional(readOnly = true)
    public PageResponse<EquipmentAdminResponse> getAdminList(EquipmentType type, Status status, String keyword, Pageable pageable) {
        Page<Equipment> page = equipmentRepository.search(
                type,
                status,
                StringUtils.hasText(keyword) ? keyword : null,
                pageable);

        List<Long> ids = page.getContent().stream().map(Equipment::getId).toList();
        Map<Long, Long> counts = ids.isEmpty() ? Map.of()
                : reservationRepository.countActiveByEquipmentIds(ids, ACTIVE_STATUSES, LocalDateTime.now()).stream()
                .collect(Collectors.toMap(row -> (Long) row[0], row -> (Long) row[1]));

        return new PageResponse<>(page.map(e -> new EquipmentAdminResponse(e, counts.getOrDefault(e.getId(), 0L))));
    }

    @Transactional(readOnly = true)
    public PageResponse<EquipmentResponse> getAvailableList(EquipmentType type, String name,
                                                            LocalDateTime from, LocalDateTime to, Pageable pageable) {
        // 시간대 필터는 시작·종료가 모두 있어야 의미가 있으므로 하나만 오면 잘못된 요청으로 봄
        if ((from == null) != (to == null)) {
            throw new ValidationException("사용 시작 일시와 사용 종료 일시는 함께 입력해야 합니다.");
        }
        if (from != null && !from.isBefore(to)) {
            throw new ValidationException("사용 시작 일시는 사용 종료 일시보다 이른 시간이어야 합니다.");
        }
        // 지난 시각은 예약 신청도 불가능하므로 조회 단계에서 미리 막음
        if (from != null && !from.isAfter(LocalDateTime.now())) {
            throw new ValidationException("사용 시작 일시는 현재 시각보다 늦은 시간이어야 합니다.");
        }

        return new PageResponse<>(equipmentRepository.searchAvailable(
                Status.AVAILABLE,
                type,
                StringUtils.hasText(name) ? name : null,
                from,
                to,
                ACTIVE_STATUSES,
                pageable).map(EquipmentResponse::new));
    }

    @Transactional(readOnly = true)
    public List<ReservationSlotResponse> getTimeline(Long id, LocalDate date, Long userId) {
        checkEquipment(id);
        return reservationRepository.findEquipmentSlots(
                        id, ACTIVE_STATUSES, date.atStartOfDay(), date.plusDays(1).atStartOfDay()).stream()
                .map(r -> new ReservationSlotResponse(r, userId))
                .toList();
    }

    @Transactional
    public void update(EquipmentUpdateRequest req, Long id) {
        Equipment equipment = checkEquipment(id);
        equipment.setStatus(req.getStatus());
    }

    @Transactional
    public void delete(Long id) {
        checkEquipment(id).setDeleted(true);
    }

    private Equipment checkEquipment(Long id) {
        Equipment equipment = equipmentRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("장비를 찾을 수 없습니다."));
        if (equipment.isDeleted()) {
            throw new NotFoundException("장비를 찾을 수 없습니다.");
        }
        return equipment;
    }
}
