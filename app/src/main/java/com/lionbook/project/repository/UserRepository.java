package com.lionbook.project.repository;

import com.lionbook.project.common.Role;
import com.lionbook.project.domain.User;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserRepository extends JpaRepository<User, Long> {

    boolean existsByLoginId(String loginId);

    boolean existsByEmployeeNo(String employeeNo);

    boolean existsByRole(Role role);

    Optional<User> findByLoginId(String loginId);
}
