package com.lionbook.project.repository;

import com.lionbook.project.domain.ReservationHistory;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ReservationHistoryRepository extends JpaRepository<ReservationHistory, Long> {

    @EntityGraph(attributePaths = "actor")
    List<ReservationHistory> findByReservationIdOrderByIdAsc(Long reservationId);
}
