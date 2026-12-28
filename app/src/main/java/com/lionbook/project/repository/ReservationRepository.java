package com.lionbook.project.repository;

import com.lionbook.project.common.ReservationStatus;
import com.lionbook.project.common.ResourceType;
import com.lionbook.project.domain.Reservation;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ReservationRepository extends JpaRepository<Reservation, Long> {

    long countByStatus(ReservationStatus status);

    @EntityGraph(attributePaths = {"equipment", "room", "user"})
    @Query("select r from Reservation r where r.id = :id")
    Optional<Reservation> findDetailById(@Param("id") Long id);

    // from·to가 주어지면 사용 기간이 그 범위와 겹치는 예약만 조회 (예약 신청의 겹침 조건과 같음)
    @EntityGraph(attributePaths = {"equipment", "room", "user"})
    @Query("select r from Reservation r " +
            "where (:resourceType is null or r.resourceType = :resourceType) " +
            "and (:status is null or r.status = :status) " +
            "and (:userName is null or r.user.name like concat('%', :userName, '%')) " +
            "and (:from is null or (r.startAt < :to and r.endAt > :from))")
    Page<Reservation> searchAdmin(@Param("resourceType") ResourceType resourceType,
                                  @Param("status") ReservationStatus status,
                                  @Param("userName") String userName,
                                  @Param("from") LocalDateTime from,
                                  @Param("to") LocalDateTime to,
                                  Pageable pageable);

    long countByStatusAndEndAtBefore(ReservationStatus status, LocalDateTime now);

    // 사용 기간이 [from, to)와 겹치는 예약 수: startAt < to and endAt > from
    long countByStatusAndStartAtBeforeAndEndAtAfter(ReservationStatus status, LocalDateTime to, LocalDateTime from);

    @Query("select r.equipment.id, count(r) from Reservation r " +
            "where r.equipment.id in :equipmentIds and r.status in :statuses and r.endAt > :now " +
            "group by r.equipment.id")
    List<Object[]> countActiveByEquipmentIds(@Param("equipmentIds") Collection<Long> equipmentIds,
                                             @Param("statuses") Collection<ReservationStatus> statuses,
                                             @Param("now") LocalDateTime now);

    @Query("select r.room.id, count(r) from Reservation r " +
            "where r.room.id in :roomIds and r.status in :statuses and r.endAt > :now " +
            "group by r.room.id")
    List<Object[]> countActiveByRoomIds(@Param("roomIds") Collection<Long> roomIds,
                                        @Param("statuses") Collection<ReservationStatus> statuses,
                                        @Param("now") LocalDateTime now);

    // 경계가 맞닿는 예약(10~12시 다음 12~14시)은 겹치지 않도록 등호 없이 비교
    @Query("select count(r) > 0 from Reservation r " +
            "where r.equipment.id = :equipmentId and r.status in :statuses " +
            "and r.startAt < :endAt and r.endAt > :startAt")
    boolean existsOverlapByEquipment(@Param("equipmentId") Long equipmentId,
                                     @Param("statuses") Collection<ReservationStatus> statuses,
                                     @Param("startAt") LocalDateTime startAt,
                                     @Param("endAt") LocalDateTime endAt);

    @Query("select count(r) > 0 from Reservation r " +
            "where r.room.id = :roomId and r.status in :statuses " +
            "and r.startAt < :endAt and r.endAt > :startAt")
    boolean existsOverlapByRoom(@Param("roomId") Long roomId,
                                @Param("statuses") Collection<ReservationStatus> statuses,
                                @Param("startAt") LocalDateTime startAt,
                                @Param("endAt") LocalDateTime endAt);

    // 현재 예약: 아직 끝나지 않았거나, 끝났어도 반납 처리가 남은(ongoing 상태) 예약
    // 지난 예약: 그 나머지 (현재와 겹치지 않도록 정확히 반대 조건)
    // 목록에 장비·회의실 이름을 함께 보여주므로 N+1을 막기 위해 대상을 함께 조회
    @EntityGraph(attributePaths = {"equipment", "room"})
    @Query("select r from Reservation r where r.user.id = :userId " +
            "and (:resourceType is null or r.resourceType = :resourceType) " +
            "and (:status is null or r.status = :status) " +
            "and (:period is null " +
            "  or (:period = 'current' and (r.endAt > :now or r.status in :ongoing)) " +
            "  or (:period = 'past' and r.endAt <= :now and r.status not in :ongoing))")
    Page<Reservation> searchMine(@Param("userId") Long userId,
                                 @Param("period") String period,
                                 @Param("resourceType") ResourceType resourceType,
                                 @Param("status") ReservationStatus status,
                                 @Param("ongoing") Collection<ReservationStatus> ongoing,
                                 @Param("now") LocalDateTime now,
                                 Pageable pageable);

    @Query("select r from Reservation r " +
            "where r.equipment.id = :equipmentId and r.status in :statuses " +
            "and r.startAt < :to and r.endAt > :from " +
            "order by r.startAt")
    List<Reservation> findEquipmentSlots(@Param("equipmentId") Long equipmentId,
                                         @Param("statuses") Collection<ReservationStatus> statuses,
                                         @Param("from") LocalDateTime from,
                                         @Param("to") LocalDateTime to);

    @Query("select r from Reservation r " +
            "where r.room.id in :roomIds and r.status in :statuses " +
            "and r.startAt < :to and r.endAt > :from " +
            "order by r.startAt")
    List<Reservation> findRoomSlots(@Param("roomIds") Collection<Long> roomIds,
                                    @Param("statuses") Collection<ReservationStatus> statuses,
                                    @Param("from") LocalDateTime from,
                                    @Param("to") LocalDateTime to);
}
