package com.lionbook.project.repository;

import com.lionbook.project.common.Status;
import com.lionbook.project.domain.MeetingRoom;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface MeetingRoomRepository extends JpaRepository<MeetingRoom, Long> {

    @Query("select m from MeetingRoom m where m.isDeleted = false " +
            "and (:status is null or m.status = :status) " +
            "and (:keyword is null or m.name like concat('%', :keyword, '%')) " +
            "order by m.id")
    List<MeetingRoom> search(@Param("status") Status status, @Param("keyword") String keyword);

    // 같은 회의실에 대한 동시 예약 신청이 겹침 확인을 동시에 통과하지 못하도록 행을 잠금
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select m from MeetingRoom m where m.id = :id")
    Optional<MeetingRoom> findByIdForUpdate(@Param("id") Long id);
}
