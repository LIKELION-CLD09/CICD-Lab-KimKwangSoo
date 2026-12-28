package com.lionbook.project.common.exception;

/**
 * DTO 어노테이션으로는 확인할 수 없는 입력값 규칙을 서비스에서 검증하다 실패했을 때 던진다. (HTTP 400)
 *
 * <p>예) 시작 일시가 종료 일시보다 늦거나, 이미 지난 시각으로 예약하는 경우
 *
 * <p>@Valid 검증 실패와 같은 "VALIDATION_ERROR" code로 응답해,
 * 프론트엔드가 검증 위치(DTO/서비스)와 상관없이 같은 방식으로 처리할 수 있게 한다.
 */
public class ValidationException extends RuntimeException {
    public ValidationException(String message) {
        super(message);
    }
}
