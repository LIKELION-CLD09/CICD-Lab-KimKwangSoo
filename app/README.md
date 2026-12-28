# 프로젝트명 : 사내 회의실 · 공용 장비 예약 관리 시스템
[멋사 클라우드 9기] Part 2 개인 실전 프로젝트 - 사내 회의실/공용 장비 예약 관리 (김광수)

## 사용 기술 스택
`Java 21` · `Spring Boot 4.2.0` · `MySQL 8.4` · `JPA` · `Docker` · `TypeScript` · `Next.js (Static Export)` · `Nginx` · `GitHub`

## 시연 영상 링크
https://youtu.be/Mq7OYwu1ByU

## UI 설계서
https://www.figma.com/design/xoBXdhV4m9sCvv2BphwLjJ/%EB%9D%BC%EC%9D%B4%EC%96%B8-%EC%98%88%EC%95%BD---%ED%99%94%EB%A9%B4-%EC%84%A4%EA%B3%84?node-id=0-1&t=iYR9fTnoSqvchNcz-1

## 서비스 내용
### 일반 직원
- 회원가입
- 로그인
- 가용 회의실 · 장비 목록 및 상세 정보 조회
- 예약 신청
- 자신의 예약 목록 및 상세 조회
- 이용 시작 전 본인 예약 취소
### 총무 관리자
- 회의실 · 장비 신규 등록 및 정보 수정
- 회으실 · 장비 상태 변경 및 비활성화
- 예약 승인 및 반려(사유 입력)
- 실제 반납 완료
- 미방문 처리
- 전체 예약 현황 조회

## 인증 방식
#### 다중 기기 동시 로그인을 막기 위해 세션 기반 인증 사용
- 이메일 중복 가입 차단
- 비밀번호 단방향 암호화 해시 적용
- 미인증 사용자 자원 조회 및 예약 등 접근 차단(401 Unauthorized)
- 일반 직원의 관리자 전용 기능 사용 차단(403 Forbidden)

## 시스템 아키텍처
![시스템 아키텍처](docs/images/SystemArchitecture.png)
- 외부에 여는 포트는 **frontend의 80(또는 443)** 하나뿐이다. backend와 mysql은 Compose 내부 네트워크에서만 접근한다.
- 시간대는 모든 컨테이너를 `Asia/Seoul`로 맞춘다 (`TZ`, JDBC `connectionTimeZone`).
## 패키지 구조
```
src/main/java/com/lionbook/project
├── common            # 공통 응답·예외 처리·역할
│   └── exception
├── config            # Spring Security 설정
├── controller        # REST API 엔드포인트
├── domain            # JPA 엔티티
├── dto               # 요청·응답 DTO
├── repository        # 데이터 접근 계층
├── security          # 인증·인가 처리 (UserDetails, 401/403 JSON 응답, 세션 만료)
└── service           # 비즈니스 로직
```

## ERD
```mermaid
erDiagram
    users ||--o{ reservations : "신청"
    users ||--o{ reservations : "처리(관리자)"
    equipments ||--o{ reservations : "대상"
    meeting_rooms ||--o{ reservations : "대상"
    reservations ||--o{ reservation_histories : "상태 변경 이력"
    users ||--o{ reservation_histories : "처리자"

    users {
        bigint id PK
        varchar login_id UK
        varchar password
        varchar employee_no UK
        varchar name
        varchar role "USER | ADMIN"
        datetime created_at
        datetime updated_at
    }
    equipments {
        bigint id PK
        varchar type "LAPTOP | PROJECTOR | CAMERA | TEST_DEVICE | MICROPHONE | OTHER"
        varchar name
        varchar asset_no UK "관리번호"
        varchar description
        varchar status "AVAILABLE | MAINTENANCE | UNAVAILABLE"
        boolean is_deleted "soft delete, 기본값 false"
        datetime created_at
        datetime updated_at "is_deleted=true이면 삭제 시각"
    }
    meeting_rooms {
        bigint id PK
        varchar name
        varchar location
        int capacity
        varchar status "AVAILABLE | MAINTENANCE | UNAVAILABLE"
        boolean is_deleted "soft delete, 기본값 false"
        datetime created_at
        datetime updated_at "is_deleted=true이면 삭제 시각"
    }
    reservations {
        bigint id PK
        varchar resource_type "EQUIPMENT | ROOM"
        bigint equipment_id FK "nullable"
        bigint room_id FK "nullable"
        bigint user_id FK
        varchar purpose
        datetime start_at
        datetime end_at
        varchar status "PENDING | APPROVED | RETURN_REQUESTED | REJECTED | CANCELED | RETURNED | NO_SHOW"
        varchar reject_reason
        varchar return_note
        bigint processed_by FK "nullable"
        datetime processed_at
        bigint version "낙관적 락"
        datetime created_at
        datetime updated_at
    }
    reservation_histories {
        bigint id PK
        bigint reservation_id FK
        varchar from_status "nullable, 신청 시 NULL"
        varchar to_status
        bigint actor_id FK "상태를 바꾼 사용자(직원 또는 관리자)"
        varchar note "nullable, 반려 사유·반납 비고"
        datetime created_at
    }
```

테이블별 컬럼 정의와 제약 조건·인덱스는 [docs/erd.md](docs/erd.md)에 정리했다.

## API 목록
### 인증

| Method | URI | 설명 | 권한 |
| --- | --- | --- | --- |
| POST | `/api/auth/signup` | 회원가입 | 누구나 |
| POST | `/api/auth/login` | 로그인 | 누구나 |
| POST | `/api/auth/logout` | 로그아웃 | 로그인 |
| GET | `/api/auth/me` | 내 정보·권한 (프론트 라우트 가드용) | 로그인 |
| GET | `/api/auth/check-login-id?value=` | 아이디 중복 확인 | 누구나 |

### 직원용 조회·예약

| Method | URI | 설명 |
| --- | --- | --- |
| GET | `/api/equipment?type=&name=&from=&to=&page=&size=` | 예약 가능한 장비 목록 (사용 가능 상태만, 기간을 주면 그 시간에 비어 있는 것만, `name`으로 장비명 검색. `from`·`to`는 함께 입력하고 `from`은 현재 이후). 응답 `{ content: [{ id, type, name, assetNo, description }], page, size, totalElements, totalPages }` (`page`는 0부터, 기본 10개·등록순) |
| GET | `/api/equipment/{id}/reservations?date=` | 장비의 그날 예약된 시간대 (예약 신청 모달·관리자 예약 상세의 타임라인 표시용). 응답 `[{ startAt, endAt, status, mine, purpose }]` (회의실 예약 현황의 `slots`와 같은 형식) |
| GET | `/api/rooms/reservations?date=` | 그날 모든 회의실의 예약된 시간대 (회의실 타임라인 한 번에 조회). 회의실 정보도 함께 반환해 이 API 하나로 화면을 그림. 응답 `[{ roomId, name, location, capacity, status, slots: [{ startAt, endAt, status, mine, purpose }] }]`, 다른 사람 예약은 `purpose`를 비워 시간·상태만 보여줌. `status`는 회의실 상태(AVAILABLE·MAINTENANCE·UNAVAILABLE)로, 점검중·사용 불가 회의실도 목록에 포함 |
| POST | `/api/reservations` | 예약 신청 `{ resourceType, resourceId, purpose, startAt, endAt }` |
| GET | `/api/reservations/me?period=current|past&resourceType=&status=&page=&size=` | 내 예약 내역. 응답은 장비 목록과 같은 `PageResponse` 형식 (`page`는 0부터, 기본 10개) |
| POST | `/api/reservations/{id}/cancel` | 예약 취소 |
| POST | `/api/reservations/{id}/return-request` | 반납 신청 |

### 관리자 (`/api/admin/**`, `ADMIN`)

| Method | URI | 설명 |
| --- | --- | --- |
| POST | `/api/admin/equipment` | 장비 등록 |
| GET | `/api/admin/equipment` | 전체 장비 목록 (페이징). 목록 항목에 `activeReservationCount`(종료 전 `PENDING`·`APPROVED`·`RETURN_REQUESTED` 예약 수) 포함 |
| PATCH | `/api/admin/equipment/{id}/status` | 장비 상태 변경 |
| DELETE | `/api/admin/equipment/{id}` | 장비 비활성화 (soft delete) |
| POST | `/api/admin/rooms` | 회의실 등록 |
| GET | `/api/admin/rooms` | 전체 회의실 목록 (페이징 없음). 목록 항목에 `activeReservationCount` 포함 |
| PATCH | `/api/admin/rooms/{id}/status` | 회의실 상태 변경 |
| DELETE | `/api/admin/rooms/{id}` | 회의실 비활성화 (soft delete) |
| GET | `/api/admin/reservations?resourceType=&status=&from=&to=&userName=&page=&size=` | 전체 예약 목록. `from`·`to`는 사용 기간과 겹치는 예약(함께 입력), `userName`은 신청자 이름 부분 일치. 응답 `{ content: [{ id, createdAt, resourceType, resourceId, resourceName, assetNo, location, capacity, userName, employeeNo, startAt, endAt, status }], page, size, totalElements, totalPages }` (`page`는 0부터, 기본 10개·최신 신청순) |
| GET | `/api/admin/reservations/summary` | 목록 상단 요약 건수 `{ pendingCount, returnRequestedCount, overdueCount, todayCount }` (반납 지연 = `APPROVED`이면서 종료 시각이 지남, 오늘 이용 = 사용 기간이 오늘에 걸치면서 `APPROVED`) |
| GET | `/api/admin/reservations/{id}` | 예약 상세. 응답에 대상 `resourceName, equipmentType, assetNo, location, capacity, resourceStatus`, 신청자 `userName, employeeNo, loginId`, `purpose, startAt, endAt, status, rejectReason, returnNote`와 처리 이력 `histories: [{ fromStatus, toStatus, actorName, note, createdAt }]` 포함 (`reservation_histories`) |
| POST | `/api/admin/reservations/{id}/approve` | 승인 |
| POST | `/api/admin/reservations/{id}/reject` | 반려 `{ reason }` (필수) |
| POST | `/api/admin/reservations/{id}/return-complete` | 반납 완료 `{ note }` |
| POST | `/api/admin/reservations/{id}/no-show` | 미방문 처리 |

## 오류 코드
모든 응답은 같은 형식을 사용한다. 실패하면 `success`가 `false`이고 `errorCode`와 `message`가 채워진다.
```json
{
  "success": false,
  "data": null,
  "errorCode": "NOT_FOUND",
  "message": "장비를 찾을 수 없습니다."
}
```

| HTTP 상태 | errorCode | 사용 상황 |
| --- | --- | --- |
| 400 | `BAD_REQUEST` | 요청 형식이 잘못됨 (JSON 파싱 실패, 파라미터 타입 불일치, 필수 쿼리 누락) |
| 400 | `VALIDATION_ERROR` | 입력값 검증 실패 (필수값 누락, 길이 초과, 형식 불일치) |
| 401 | `UNAUTHORIZED` | 로그인하지 않았거나 세션이 만료됨 |
| 401 | `LOGIN_FAILED` | 아이디 또는 비밀번호가 틀림 |
| 401 | `SESSION_EXPIRED` | 같은 계정으로 다른 기기에서 로그인해 기존 세션이 끊김 |
| 403 | `FORBIDDEN` | 권한 없음 (직원이 관리자 API 호출, 다른 사람의 예약 취소·반납 신청) |
| 403 | `CSRF_INVALID` | CSRF 토큰이 없거나 만료됨 |
| 404 | `NOT_FOUND` | 대상이 없음 (존재하지 않거나 비활성화된 장비·회의실·예약, 없는 경로) |
| 405 | `METHOD_NOT_ALLOWED` | 지원하지 않는 HTTP 메서드 |
| 409 | `DUPLICATE` | 중복된 값으로 생성 시도 (아이디·사번·장비 관리번호 중복) |
| 409 | `CONFLICT` | 현재 상태와 충돌 (시간대 중복 예약, 허용되지 않는 상태 변경, 낙관적 락 충돌) |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | 지원하지 않는 Content-Type |
| 500 | `INTERNAL_ERROR` | 처리하지 못한 서버 내부 오류 |

## 환경 변수
```
DB_USERNAME=lion_db
DB_PASWORD=1234

# 관리자 계정이 없을 때 서버 시작 시 이 값으로 생성
ADMIN_LOGIN_ID=admin
ADMIN_PASSWORD=admin1234
ADMIN_EMPLOYEE_NO=00000000
ADMIN_NAME=총무팀 관리자
```
## 실행 방법
### Docker Compose (MySQL + 백엔드 + 프론트엔드)
```bash
cp .env.example .env   # 값 수정
docker compose up -d --build
```
http://localhost 로 접속합니다. Nginx가 화면을 서빙하고 `/api`는 백엔드로 넘깁니다.

### 로컬 개발
```bash
cd project && ./gradlew bootRun      # 로컬 MySQL 필요, http://localhost:8080
cd frontend && npm install && npm run dev   # http://localhost:3000
```