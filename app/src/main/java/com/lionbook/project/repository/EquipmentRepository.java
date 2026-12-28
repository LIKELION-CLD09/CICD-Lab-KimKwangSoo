package com.lionbook.project.repository;

import com.lionbook.project.common.EquipmentType;
import com.lionbook.project.common.ReservationStatus;
import com.lionbook.project.common.Status;
import com.lionbook.project.domain.Equipment;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.Optional;

public interface EquipmentRepository extends JpaRepository<Equipment, Long> {
    boolean existsByAssetNo(String assetNo);

    // 같은 장비에 대한 동시 예약 신청이 겹침 확인을 동시에 통과하지 못하도록 행을 잠금
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select e from Equipment e where e.id = :id")
    Optional<Equipment> findByIdForUpdate(@Param("id") Long id);

    @Query("select e from Equipment e where e.isDeleted = false " +
            "and (:type is null or e.type = :type) " +
            "and (:status is null or e.status = :status) " +
            "and (:keyword is null or e.name like concat('%', :keyword, '%') or e.assetNo like concat('%', :keyword, '%'))")
    Page<Equipment> search(@Param("type") EquipmentType type,
                           @Param("status") Status status,
                           @Param("keyword") String keyword,
                           Pageable pageable);

    // from·to가 주어지면 그 시간대와 겹치는 진행 중 예약이 있는 장비를 제외 (경계가 맞닿는 예약은 겹치지 않도록 등호 없이 비교)
    @Query("select e from Equipment e where e.isDeleted = false and e.status = :available " +
            "and (:type is null or e.type = :type) " +
            "and (:name is null or e.name like concat('%', :name, '%')) " +
            "and (:from is null or not exists (" +
            "  select r from Reservation r where r.equipment = e and r.status in :statuses " +
            "  and r.startAt < :to and r.endAt > :from))")
    Page<Equipment> searchAvailable(@Param("available") Status available,
                                    @Param("type") EquipmentType type,
                                    @Param("name") String name,
                                    @Param("from") LocalDateTime from,
                                    @Param("to") LocalDateTime to,
                                    @Param("statuses") Collection<ReservationStatus> statuses,
                                    Pageable pageable);
}
