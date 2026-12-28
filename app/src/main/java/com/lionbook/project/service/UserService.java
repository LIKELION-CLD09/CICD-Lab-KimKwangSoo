package com.lionbook.project.service;

import com.lionbook.project.common.exception.DuplicateException;
import com.lionbook.project.domain.User;
import com.lionbook.project.dto.SignupRequest;
import com.lionbook.project.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public boolean isLoginIdAvailable(String loginId) {
        return !userRepository.existsByLoginId(loginId);
    }

    @Transactional
    public Long signup(SignupRequest request) {
        if (!request.password().equals(request.passwordConfirm())) {
            throw new IllegalArgumentException("비밀번호가 일치하지 않습니다.");
        }
        if (userRepository.existsByLoginId(request.loginId())) {
            throw new DuplicateException("이미 사용 중인 아이디입니다.");
        }
        if (userRepository.existsByEmployeeNo(request.employeeNo())) {
            throw new DuplicateException("이미 등록된 사번입니다.");
        }

        User user = User.builder()
                .loginId(request.loginId())
                .password(passwordEncoder.encode(request.password()))
                .employeeNo(request.employeeNo())
                .name(request.name())
                .build();

        try {
            return userRepository.saveAndFlush(user).getId();
        } catch (DataIntegrityViolationException e) {
            throw new DuplicateException("이미 사용 중인 아이디 또는 사번입니다.");
        }
    }
}
