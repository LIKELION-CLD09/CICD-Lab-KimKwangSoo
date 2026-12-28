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
## 2. 테이블 정의

### 2.1 users

| 컬럼 | 타입 | NULL | 키 | 설명 |
| --- | --- | --- | --- | --- |
| id | BIGINT | N | PK | AUTO_INCREMENT |
| login_id | VARCHAR(50) | N | UK | 로그인 아이디 |
| password | VARCHAR(100) | N |  | BCrypt 해시 |
| employee_no | VARCHAR(20) | N | UK | 사번 |
| name | VARCHAR(50) | N |  | 이름 |
| role | VARCHAR(10) | N |  | `USER` | `ADMIN` |
| created_at | DATETIME | N |  |  |
| updated_at | DATETIME | N |  |  |

### 2.2 equipments

| 컬럼 | 타입 | NULL | 키 | 설명 |
| --- | --- | --- | --- | --- |
| id | BIGINT | N | PK | AUTO_INCREMENT |
| type | VARCHAR(30) | N |  | `LAPTOP`(노트북) | `PROJECTOR`(빔프로젝터) | `CAMERA`(DSLR 카메라) | `TEST_DEVICE`(테스트 단말기) | `MICROPHONE`(회의용 마이크) | `OTHER`(기타) |
| name | VARCHAR(100) | N |  | 장비명 |
| asset_no | VARCHAR(30) | N | UK | 관리번호 |
| description | VARCHAR(255) | Y |  | 설명 |
| status | VARCHAR(20) | N |  | `AVAILABLE` | `MAINTENANCE` | `UNAVAILABLE`, 기본값 `AVAILABLE` |
| is_deleted | BOOLEAN | N |  | soft delete, 기본값 false |
| created_at | DATETIME | N |  |  |
| updated_at | DATETIME | N |  | is_deleted=true이면 삭제 시각 |

### 2.3 meeting_rooms

| 컬럼 | 타입 | NULL | 키 | 설명 |
| --- | --- | --- | --- | --- |
| id | BIGINT | N | PK | AUTO_INCREMENT |
| name | VARCHAR(100) | N |  | 회의실명 |
| location | VARCHAR(100) | N |  | 위치 (예: 3층 동편) |
| capacity | INT | N |  | 수용 인원 |
| status | VARCHAR(20) | N |  | 장비와 동일 |
| is_deleted | BOOLEAN | N |  | soft delete, 기본값 false |
| created_at | DATETIME | N |  |  |
| updated_at | DATETIME | N |  | is_deleted=true이면 삭제 시각 |

### 2.4 reservations

| 컬럼 | 타입 | NULL | 키 | 설명 |
| --- | --- | --- | --- | --- |
| id | BIGINT | N | PK | AUTO_INCREMENT |
| resource_type | VARCHAR(20) | N |  | `EQUIPMENT` | `ROOM` |
| equipment_id | BIGINT | Y | FK → equipments.id | resource_type=EQUIPMENT일 때만 |
| room_id | BIGINT | Y | FK → meeting_rooms.id | resource_type=ROOM일 때만 |
| user_id | BIGINT | N | FK → users.id | 신청자 |
| purpose | VARCHAR(255) | N |  | 사용 목적 |
| start_at | DATETIME | N |  | 시작 일시 |
| end_at | DATETIME | N |  | 종료 일시 |
| status | VARCHAR(20) | N |  | `PENDING` · `APPROVED` · `RETURN_REQUESTED` · `REJECTED` · `CANCELED` · `RETURNED` · `NO_SHOW` |
| reject_reason | VARCHAR(255) | Y |  | 반려 사유 |
| return_note | VARCHAR(255) | Y |  | 반납 비고 |
| processed_by | BIGINT | Y | FK → users.id | 마지막으로 처리한 관리자 |
| processed_at | DATETIME | Y |  | 마지막 처리 시각 |
| version | BIGINT | N |  | 낙관적 락 |
| created_at | DATETIME | N |  | 신청일 |
| updated_at | DATETIME | N |  |  |

### 2.5 reservation_histories (신규)

| 컬럼 | 타입 | NULL | 키 | 설명 |
| --- | --- | --- | --- | --- |
| id | BIGINT | N | PK | AUTO_INCREMENT |
| reservation_id | BIGINT | N | FK → reservations.id | 대상 예약 |
| from_status | VARCHAR(20) | Y |  | 변경 전 상태. 예약 신청 시 NULL |
| to_status | VARCHAR(20) | N |  | 변경 후 상태 |
| actor_id | BIGINT | N | FK → users.id | 상태를 바꾼 사용자. 신청·취소·반납 신청은 직원, 승인·반려·반납 완료·미방문은 관리자 |
| note | VARCHAR(255) | Y |  | 반려 사유·반납 비고를 그 시점 값으로 남김 |
| created_at | DATETIME | N |  | 상태가 바뀐 시각 |

---

## 3. 제약 조건과 인덱스

```sql
-- reservations: 장비·회의실 중 정확히 하나만 지정
CONSTRAINT chk_reservation_target CHECK (
  (resource_type = 'EQUIPMENT' AND equipment_id IS NOT NULL AND room_id IS NULL) OR
  (resource_type = 'ROOM'      AND room_id IS NOT NULL      AND equipment_id IS NULL)
)
```

| 테이블 | 인덱스 | 용도 |
| --- | --- | --- |
| reservations | `(equipment_id, start_at, end_at)` | 장비 시간대 중복 확인 |
| reservations | `(room_id, start_at, end_at)` | 회의실 시간대 중복 확인 |
| reservations | `(user_id, start_at)` | 내 예약 내역 |
| reservations | `(status, start_at)` | 관리자 목록 필터 |
| reservation_histories | `(reservation_id, created_at)` | 예약 상세의 처리 이력 |

---

## 4. 설계 메모

- **처리 이력:** `reservations`의 `processed_by`·`processed_at`은 마지막 처리만 남기므로, 상태가 바뀔 때마다 `reservation_histories`에 한 행을 추가한다. 상태 변경과 같은 트랜잭션에서 저장하고, 이력 행은 수정·삭제하지 않는다.
- **soft delete:** 비활성 장비·회의실은 목록·예약 화면에서 숨기되, 예약 이력에서는 이름을 보여줘야 하므로 이력 조회용 쿼리는 따로 둔다.
- **Enum 저장:** `@Enumerated(EnumType.STRING)`.
- **시간대:** 모든 DATETIME은 `Asia/Seoul` 기준.