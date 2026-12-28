package com.lionbook.project.controller;

import com.lionbook.project.common.ApiResponse;
import com.lionbook.project.dto.LoginRequest;
import com.lionbook.project.dto.MeResponse;
import com.lionbook.project.dto.SignupRequest;
import com.lionbook.project.security.CustomUserDetails;
import com.lionbook.project.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Pattern;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.session.SessionAuthenticationStrategy;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "인증", description = "아이디 중복 확인/회원가입/로그인/내 정보 조회")
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final UserService userService;
    private final AuthenticationManager authenticationManager;
    private final SessionAuthenticationStrategy sessionAuthenticationStrategy;
    private final SecurityContextRepository securityContextRepository;

    @Operation(summary = "아이디 중복 확인", description = "사용 가능한 아이디면 true, 이미 사용 중이면 false")
    @GetMapping("/check-login-id")
    public ApiResponse<Boolean> checkLoginId(
            @RequestParam("value")
            @Pattern(regexp = "^[a-z0-9]{4,20}$", message = "아이디는 영문 소문자와 숫자 4~20자로 입력해 주세요.")
            String loginId) {
        return ApiResponse.ok(userService.isLoginIdAvailable(loginId));
    }

    @Operation(summary = "회원가입", description = "일반 직원(USER) 권한으로 가입. 아이디 또는 사번이 이미 등록되어 있으면 409")
    @PostMapping("/signup")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<Long> signup(@Valid @RequestBody SignupRequest req) {
        return ApiResponse.ok(userService.signup(req));
    }

    @Operation(summary = "로그인", description = "성공 시 세션 쿠키(JSESSIONID)를 발급하고 사용자 ID를 반환. 같은 계정으로 먼저 로그인한 기기의 세션은 만료. 아이디 또는 비밀번호가 틀리면 401")
    @PostMapping("/login")
    public ApiResponse<Long> login(@Valid @RequestBody LoginRequest loginRequest,
                                   HttpServletRequest request, HttpServletResponse response) {
        Authentication authentication = authenticationManager.authenticate(
                UsernamePasswordAuthenticationToken.unauthenticated(loginRequest.loginId(), loginRequest.password()));

        sessionAuthenticationStrategy.onAuthentication(authentication, request, response);

        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        securityContextRepository.saveContext(context, request, response);

        CustomUserDetails user = (CustomUserDetails) authentication.getPrincipal();
        return ApiResponse.ok(user.getUserId());
    }

    @Operation(summary = "내 정보 조회", description = "로그인한 사용자의 정보와 권한. 프론트 라우트 가드·헤더 표시용. 로그인하지 않았으면 401")
    @GetMapping("/me")
    public ApiResponse<MeResponse> me(@AuthenticationPrincipal CustomUserDetails user) {
        return ApiResponse.ok(new MeResponse(
                user.getUserId(), user.getLoginId(), user.getName(), user.getEmployeeNo(), user.getRole()));
    }
}
