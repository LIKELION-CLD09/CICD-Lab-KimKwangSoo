## API 설계 (초안)

공통: Base URL `/api`, JSON, 오류 응답 형식 `{ "code": "RESERVATION_TIME_CONFLICT", "message": "..." }`

### 1 인증

| Method | URI | 설명 | 권한 |
| --- | --- | --- | --- |
| POST | `/api/auth/signup` | 회원가입 | 누구나 |
| POST | `/api/auth/login` | 로그인 | 누구나 |
| POST | `/api/auth/logout` | 로그아웃 | 로그인 |
| GET | `/api/auth/me` | 내 정보·권한 (프론트 라우트 가드용) | 로그인 |
| GET | `/api/auth/check-login-id?value=` | 아이디 중복 확인 | 누구나 |

### 2 직원용 조회·예약

| Method | URI | 설명 |
| --- | --- | --- |
| GET | `/api/equipment?type=&name=&from=&to=&page=&size=` | 예약 가능한 장비 목록 (사용 가능 상태만, 기간을 주면 그 시간에 비어 있는 것만, `name`으로 장비명 검색. `from`·`to`는 함께 입력하고 `from`은 현재 이후). 응답 `{ content: [{ id, type, name, assetNo, description }], page, size, totalElements, totalPages }` (`page`는 0부터, 기본 10개·등록순) |
| GET | `/api/equipment/{id}/reservations?date=` | 장비의 그날 예약된 시간대 (예약 신청 모달·관리자 예약 상세의 타임라인 표시용). 응답 `[{ startAt, endAt, status, mine, purpose }]` (회의실 예약 현황의 `slots`와 같은 형식) |
| GET | `/api/rooms/reservations?date=` | 그날 모든 회의실의 예약된 시간대 (회의실 타임라인 한 번에 조회). 회의실 정보도 함께 반환해 이 API 하나로 화면을 그림. 응답 `[{ roomId, name, location, capacity, status, slots: [{ startAt, endAt, status, mine, purpose }] }]`, 다른 사람 예약은 `purpose`를 비워 시간·상태만 보여줌. `status`는 회의실 상태(AVAILABLE·MAINTENANCE·UNAVAILABLE)로, 점검중·사용 불가 회의실도 목록에 포함 |
| POST | `/api/reservations` | 예약 신청 `{ resourceType, resourceId, purpose, startAt, endAt }` |
| GET | `/api/reservations/me?period=current|past&resourceType=&status=&page=&size=` | 내 예약 내역. 응답은 장비 목록과 같은 `PageResponse` 형식 (`page`는 0부터, 기본 10개) |
| POST | `/api/reservations/{id}/cancel` | 예약 취소 |
| POST | `/api/reservations/{id}/return-request` | 반납 신청 |

### 3 관리자 (`/api/admin/**`, `ADMIN`만)

| Method | URI | 설명 |
| --- | --- | --- |
| POST | `/api/admin/equipment` | 장비 등록 `{ type, name, assetNo, description }` (`assetNo` 중복 시 409) |
| GET | `/api/admin/equipment?type=&status=&keyword=&page=&size=` | 전체 장비 목록 (비활성화 장비 제외). `type`·`status`는 enum 값(`LAPTOP`, `AVAILABLE` 등), `keyword`는 장비명·관리번호 부분 일치, `page`는 0부터, 기본 10개·최신 등록순. 응답 `{ content: [{ id, assetNo, name, description, type, status, activeReservationCount, createdAt }], page, size, totalElements, totalPages }`. `activeReservationCount`는 종료 전 `PENDING`·`APPROVED`·`RETURN_REQUESTED` 예약 수 |
| PATCH | `/api/admin/equipment/{id}/status` | 장비 상태 변경 `{ status }` |
| DELETE | `/api/admin/equipment/{id}` | 장비 비활성화 (soft delete) |
| POST | `/api/admin/rooms` | 회의실 등록 `{ name, location, capacity }` (`capacity`는 1 이상) |
| GET | `/api/admin/rooms?status=&keyword=` | 전체 회의실 목록 (비활성화 회의실 제외). `status`는 enum 값(`AVAILABLE` 등), `keyword`는 회의실명 부분 일치. 페이징 없이 등록순으로 전체 반환. 응답 `[{ id, name, location, capacity, status, activeReservationCount, createdAt }]`. `activeReservationCount`는 장비와 같은 기준 |
| PATCH | `/api/admin/rooms/{id}/status` | 회의실 상태 변경 `{ status }` |
| DELETE | `/api/admin/rooms/{id}` | 회의실 비활성화 (soft delete) |
| GET | `/api/admin/reservations?resourceType=&status=&from=&to=&userName=&page=&size=` | 전체 예약 목록. `from`·`to`는 사용 기간과 겹치는 예약(함께 입력), `userName`은 신청자 이름 부분 일치. 응답 `{ content: [{ id, createdAt, resourceType, resourceId, resourceName, assetNo, location, capacity, userName, employeeNo, startAt, endAt, status }], page, size, totalElements, totalPages }` (`page`는 0부터, 기본 10개·최신 신청순) |
| GET | `/api/admin/reservations/summary` | 목록 상단 요약 건수 `{ pendingCount, returnRequestedCount, overdueCount, todayCount }` (반납 지연 = `APPROVED`이면서 종료 시각이 지남, 오늘 이용 = 사용 기간이 오늘에 걸치면서 `APPROVED`) |
| GET | `/api/admin/reservations/{id}` | 예약 상세. 응답에 대상 `resourceName, equipmentType, assetNo, location, capacity, resourceStatus`, 신청자 `userName, employeeNo, loginId`, `purpose, startAt, endAt, status, rejectReason, returnNote`와 처리 이력 `histories: [{ fromStatus, toStatus, actorName, note, createdAt }]` 포함 (`reservation_histories`) |
| POST | `/api/admin/reservations/{id}/approve` | 승인 |
| POST | `/api/admin/reservations/{id}/reject` | 반려 `{ reason }` (필수) |
| POST | `/api/admin/reservations/{id}/return-complete` | 반납 완료 `{ note }` |
| POST | `/api/admin/reservations/{id}/no-show` | 미방문 처리 |

> 상태를 바꾸는 동작은 `PATCH /status` 하나로 묶지 않고 **동작별 엔드포인트**로 나눴다. 동작마다 필요한 입력값(반려 사유, 반납 비고)과 검증 규칙이 다르기 때문이다.
>