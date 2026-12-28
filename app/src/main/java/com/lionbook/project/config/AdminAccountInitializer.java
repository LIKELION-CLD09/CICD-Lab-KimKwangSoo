package com.lionbook.project.config;

import com.lionbook.project.common.Role;
import com.lionbook.project.domain.User;
import com.lionbook.project.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

/**
 * 서버 시작 시 관리자 계정이 하나도 없으면 .env의 ADMIN_* 값으로 관리자 계정을 만든다.
 *
 * <p>관리자는 회원가입으로 만들 수 없으므로 첫 관리자를 이 방법으로 준비한다.
 * 관리자가 이미 있으면 아무것도 하지 않아, 서버를 다시 시작해도 계정이 중복으로 생기지 않는다.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class AdminAccountInitializer implements ApplicationRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${admin.login-id:}")
    private String loginId;
    @Value("${admin.password:}")
    private String password;
    @Value("${admin.employee-no:}")
    private String employeeNo;
    @Value("${admin.name:}")
    private String name;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (userRepository.existsByRole(Role.ADMIN)) {
            return;
        }
        if (!StringUtils.hasText(loginId) || !StringUtils.hasText(password)
                || !StringUtils.hasText(employeeNo) || !StringUtils.hasText(name)) {
            log.warn("관리자 계정이 없지만 .env에 ADMIN_LOGIN_ID, ADMIN_PASSWORD, ADMIN_EMPLOYEE_NO, ADMIN_NAME이 모두 설정되지 않아 생성하지 않습니다.");
            return;
        }
        // 같은 아이디·사번의 직원 계정을 관리자로 바꾸지 않도록, 겹치면 만들지 않고 알리기만 함
        if (userRepository.existsByLoginId(loginId) || userRepository.existsByEmployeeNo(employeeNo)) {
            log.warn("관리자 계정을 만들려 했지만 아이디({}) 또는 사번이 이미 사용 중이라 생성하지 않습니다.", loginId);
            return;
        }

        userRepository.save(User.builder()
                .loginId(loginId)
                .password(passwordEncoder.encode(password))
                .employeeNo(employeeNo)
                .name(name)
                .role(Role.ADMIN)
                .build());
        log.info("관리자 계정을 생성했습니다. (아이디: {})", loginId);
    }
}
