package com.lionbook.project.controller;

import com.lionbook.project.config.SecurityConfig;
import com.lionbook.project.security.JsonAccessDeniedHandler;
import com.lionbook.project.security.JsonAuthenticationEntryPoint;
import com.lionbook.project.security.JsonSessionExpiredStrategy;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(VersionController.class)
// @WebMvcTest는 SecurityConfig를 스캔하지 않아 기본 보안(전체 인증 필요)이 걸리므로, 실제 공개 설정으로 검증하도록 직접 불러온다
@Import({SecurityConfig.class, JsonAuthenticationEntryPoint.class,
        JsonAccessDeniedHandler.class, JsonSessionExpiredStrategy.class})
class VersionControllerTest {

    @Autowired
    private MockMvc mockMvc;

    // SecurityConfig의 AuthenticationManager 생성에 필요하지만, 실제 구현은 DB가 있어야 해서 대체한다
    @MockitoBean
    private UserDetailsService userDetailsService;

    // CI가 /api/version 응답 형식이 깨지는 것을 막아준다
    @Test
    void versionEndpointReturnsOkAndVersionField() throws Exception {
        mockMvc.perform(get("/api/version"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").exists())
                .andExpect(jsonPath("$.message").exists());
    }
}
