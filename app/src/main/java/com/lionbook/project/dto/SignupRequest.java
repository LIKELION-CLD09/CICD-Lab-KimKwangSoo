package com.lionbook.project.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

@Schema(description = "회원가입 요청")
public record SignupRequest(

        @Schema(description = "아이디 (영문 소문자·숫자 4~20자)", example = "lion01")
        @NotNull(message = "아이디를 입력해 주세요.")
        @Pattern(regexp = "^[a-z0-9]{4,20}$", message = "아이디는 영문 소문자와 숫자 4~20자로 입력해 주세요.")
        String loginId,

        @Schema(description = "비밀번호 (영문·숫자 포함 8~64자)", example = "lion1234!")
        @NotNull(message = "비밀번호를 입력해 주세요.")
        @Pattern(regexp = "^(?=.*[A-Za-z])(?=.*\\d)[\\x21-\\x7E]{8,64}$",
                message = "비밀번호는 영문과 숫자를 포함해 8~64자로 입력해 주세요.")
        String password,

        @Schema(description = "비밀번호 확인", example = "lion1234!")
        @NotBlank(message = "비밀번호 확인을 입력해 주세요.")
        String passwordConfirm,

        @Schema(description = "사번 (숫자 20자 이하)", example = "20240001")
        @NotNull(message = "사번을 입력해 주세요.")
        @Pattern(regexp = "^\\d{1,20}$", message = "사번은 숫자 20자 이하로 입력해 주세요.")
        String employeeNo,

        @Schema(description = "이름", example = "김사자")
        @NotBlank(message = "이름을 입력해 주세요.")
        @Size(max = 50, message = "이름은 50자 이하로 입력해 주세요.")
        String name
) {
}
