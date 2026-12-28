## 1. 예약 시간대 중복 확인

### 문제

장비·회의실 예약 신청(`POST /api/reservations`) 시, 같은 대상에 이미 잡힌 예약과 시간이 겹치면 신청을 막아야 함. 요구사항: "예약 시간대 중복 및 상태에 따라 신청 불가"

처음에는 대상의 예약 목록을 전부 조회한 뒤 Java에서 하나씩 비교하려 했으나, 겹치는 경우가 생각보다 많음

- 기존 예약이 새 예약의 앞쪽에 걸치는 경우
- 기존 예약이 새 예약의 뒤쪽에 걸치는 경우
- 기존 예약이 새 예약 안에 들어가는 경우
- 기존 예약이 새 예약을 감싸는 경우

경우마다 조건을 따로 쓰면 빠뜨리기 쉬우며, 대상의 예약 전체를 메모리로 가져와야 해서 예약이 쌓일수록 느려지는 상황 발생

### 해결: 겹침 조건을 식 하나로 표현

두 구간 A(기존)와 B(신규)가 겹친다는 것은 **A가 B보다 먼저 시작하고, B가 A보다 먼저 시작한다**는 의미

```
A.startAt < B.endAt  AND  A.endAt > B.startAt
```

이 조건 하나로 위의 네 가지 경우를 모두 처리할 수 있으며, 새 예약이 10:00~12:00일 때의 결과는 다음과 같음

| 기존 예약 | 관계 | 결과 |
| --- | --- | --- |
| 09:00~11:00 | 앞쪽이 걸침 | 겹침 |
| 11:00~13:00 | 뒤쪽이 걸침 | 겹침 |
| 10:30~11:30 | 안에 들어감 | 겹침 |
| 09:00~13:00 | 감쌈 | 겹침 |
| 08:00~10:00 | 10시에 끝나고 10시에 시작 | 안 겹침 |
| 12:00~14:00 | 12시에 끝나고 12시에 시작 | 안 겹침 |

등호(`<=`) 없이 `<`, `>`로만 비교해, 10~12시 예약 바로 뒤에 12~14시 예약을 이어서 잡을 수 있도록 처리

### 비교 대상 예약의 범위

모든 예약이 아닌, **아직 시간대를 차지하고 있는 예약**만 비교 대상으로 지정

| 포함 (`ACTIVE_STATUSES`) | 제외 |
| --- | --- |
| `PENDING` 신청 대기 | `REJECTED` 반려 |
| `APPROVED` 승인 | `CANCELED` 취소 |
| `RETURN_REQUESTED` 반납 확인 대기 | `RETURNED` 반납 완료, `NO_SHOW` 미방문 |

`PENDING`을 제외하면 같은 시간대에 신청이 여러 건 쌓이고, 관리자가 하나를 승인하는 순간 나머지는 반려할 수밖에 없는 상황이 생기므로 비교 대상에 포함

### 구현

비교는 DB에서 처리하고 애플리케이션은 존재 여부(`boolean`)만 받도록 구현해, 예약을 메모리로 가져오지 않음

```java
// ReservationRepository
// 경계가 맞닿는 예약(10~12시 다음 12~14시)은 겹치지 않도록 등호 없이 비교
@Query("select count(r) > 0 from Reservation r " +
        "where r.equipment.id = :equipmentId and r.status in :statuses " +
        "and r.startAt < :endAt and r.endAt > :startAt")
boolean existsOverlapByEquipment(@Param("equipmentId") Long equipmentId,
                                 @Param("statuses") Collection<ReservationStatus> statuses,
                                 @Param("startAt") LocalDateTime startAt,
                                 @Param("endAt") LocalDateTime endAt);
```

회의실도 `r.room.id`로 같은 쿼리(`existsOverlapByRoom`)를 두고, 겹치면 `ConflictException`을 던져 **409 `CONFLICT`** "이미 예약된 시간대입니다."로 응답

---

## 2. 동시 예약 신청 (Race Condition)

### 문제

1번의 겹침 확인은 "먼저 확인하고(check), 그다음 저장(act)"하는 구조로, 요청이 하나씩 들어올 때는 문제가 없으나 두 직원이 **같은 장비의 같은 시간대를 거의 동시에** 신청하면 아래와 같은 상황 발생

```
시간 ──────────────────────────────────────────────▶
직원 A:  [겹침 확인: 없음] ─────── [INSERT] ── commit
직원 B:        [겹침 확인: 없음] ─────── [INSERT] ── commit
                      ↑ A가 아직 저장 전이라 B에게 보이지 않음
결과: 같은 장비, 같은 시간대에 예약 2건 (중복 예약)
```

두 트랜잭션 모두 "겹치는 예약 없음"을 확인한 뒤 저장하기 때문에, 1번의 검증이 있어도 중복 예약이 생기는 문제 발생

### 고려한 방법

| 방법 | 판단 | 이유 |
| --- | --- | --- |
| `@Version` (낙관적 락) | ✗ | 예약 엔티티에 이미 있으나 **이미 있는 한 행을 동시에 수정**하는 경우만 막을 수 있고, 동시 신청은 서로 다른 새 행 두 개를 INSERT하는 상황이라 해결 불가 |
| DB 유니크 제약 | ✗ | "값이 같은지"만 판단할 수 있어 "시간 구간이 겹치는지"는 표현 불가 |
| `synchronized` | ✗ | 서버 인스턴스 하나 안에서만 동작하며, 장비가 달라도 모든 예약 신청이 한 줄로 대기하게 됨 |
| Redis 분산 락 | ✗ | 동작은 하지만 이 문제 하나 때문에 인프라를 추가하는 것은 과함 |
| **예약 대상 행에 비관적 락** | **✓ 채택** | DB만으로 해결 가능하며, 잠금이 **같은 장비·회의실**에만 걸림 |

### 해결: 예약 대상(장비·회의실) 행에 비관적 락

예약 신청 시 대상 장비(또는 회의실)를 `SELECT ... FOR UPDATE`로 조회해 해당 행을 잠금

```java
// EquipmentRepository
// 같은 장비에 대한 동시 예약 신청이 겹침 확인을 동시에 통과하지 못하도록 행을 잠금
@Lock(LockModeType.PESSIMISTIC_WRITE)
@Query("select e from Equipment e where e.id = :id")
Optional<Equipment> findByIdForUpdate(@Param("id") Long id);
```

신청 흐름은 하나의 `@Transactional` 안에서 다음 순서로 진행

```
1. 시간 검증 (시작 < 종료, 시작 > 현재)              → 400 VALIDATION_ERROR
2. 예약 대상을 잠금 조회 (findByIdForUpdate)         → 없거나 비활성화면 404
3. 대상 상태가 AVAILABLE인지 확인                    → 아니면 409 CONFLICT
4. 겹치는 예약 확인 (existsOverlapByEquipment)      → 겹치면 409 CONFLICT
5. 예약 저장 → commit 시 잠금 해제
```

적용 후 동시 신청 처리 흐름

```
직원 A:  [장비 잠금 획득] [겹침 확인: 없음] [INSERT] commit(잠금 해제)
직원 B:  [장비 잠금 대기 ...........................] [잠금 획득] [겹침 확인: A의 예약 있음] → 409
```

B는 A의 트랜잭션이 끝날 때까지 대기한 뒤 겹침을 확인하므로, A의 예약이 조회되어 409로 거부됨

### 이 방식을 고른 이유

- **추가 쿼리 없음**: 예약에 `equipment`를 연결하고 상태가 `AVAILABLE`인지 확인하려면 어차피 대상 조회가 필요하므로, 그 조회에 잠금만 추가
- **좁은 잠금 범위**: 같은 장비에 대한 신청끼리만 대기하며, 다른 장비나 회의실의 예약은 영향 없음
- **서버 확장에도 동작**: 잠금을 DB(MySQL InnoDB)가 관리하므로 서버를 여러 대로 늘려도 동일하게 동작

### 검증

같은 장비·같은 시간대에 신청 10건을 스레드 10개로 동시에 요청

|  | 결과 |
| --- | --- |
| 락 적용 후 | **1건 성공(201), 9건 `ConflictException`(409)** |

1번의 겹침 경우(앞·뒤 걸침, 포함, 감쌈, 경계 맞닿음, 다른 장비, 취소된 예약과 같은 시간대)도 모두 의도대로 동작하는 것을 확인

### 남은 고려 사항

- **반납 지연**: 종료 시각이 지났는데 아직 `APPROVED`인 예약은 겹침 조건에 걸리지 않아, 장비를 돌려받지 않았는데도 다음 예약이 가능한 상황이므로 정책 결정 필요
- **잠금 유지 시간**: 잠금이 트랜잭션 종료 시까지 유지되므로, 신청 트랜잭션 안에서 외부 API 호출 같은 오래 걸리는 작업은 지양

---

## 3. 동시 상태 변경 (낙관적 락 충돌)

### 문제

예약 취소처럼 기존 예약의 상태를 바꾸는 API가 생기면서, 같은 예약을 여러 요청이 동시에 수정하는 상황이 생길 수 있음. 예를 들어 직원이 예약을 취소하는 순간 관리자가 같은 예약을 승인하면 아래와 같이 됨

```
시간 ──────────────────────────────────────────────▶
직원:    [예약 조회: PENDING] ──── [CANCELED로 변경] ── commit
관리자:     [예약 조회: PENDING] ──── [APPROVED로 변경] ── commit
결과: 나중에 저장한 쪽이 앞의 결과를 덮어씀 (Lost Update)
```

두 요청 모두 "PENDING이라 처리 가능"이라는 검사를 통과한 뒤 저장하므로, 취소한 예약이 승인 상태로 바뀌거나 처리 이력에 취소와 승인이 함께 남는 문제 발생

`Reservation` 엔티티에는 처음부터 `@Version`을 두었으나, 충돌 시 발생하는 예외를 처리하지 않아 **500 `INTERNAL_ERROR`**로 응답되는 상황 확인

### 2번과의 차이

|  | 2. 동시 예약 신청 | 3. 동시 상태 변경 |
| --- | --- | --- |
| 상황 | 두 직원이 같은 시간대를 동시에 신청 | 같은 예약을 직원과 관리자가 동시에 처리 |
| DB 작업 | 서로 다른 새 행 **INSERT** | 같은 행 **UPDATE** |
| 해결 방식 | 비관적 락 (대상 행 잠금) | 낙관적 락 (`@Version`) |
| 선택 이유 | 막아야 할 행이 아직 없어 버전 비교 불가 | 충돌이 드물어 매번 잠금으로 대기시킬 필요 없음 |

2번에서 `@Version`으로는 해결할 수 없다고 판단한 이유가 "새 행 INSERT"였으며, 반대로 이미 있는 한 행을 동시에 수정하는 이번 문제에는 `@Version`이 적합함

### 해결: @Version 충돌을 409로 응답

JPA는 `@Version` 필드를 UPDATE 조건에 포함하고, 성공 시 버전을 1 올림

```sql
UPDATE reservations SET status = 'APPROVED', version = 2 WHERE id = 1 AND version = 1
```

먼저 저장한 요청이 버전을 2로 올리면, 나중 요청의 UPDATE는 `version = 1` 조건에 맞는 행이 없어 실패하고 JPA가 `ObjectOptimisticLockingFailureException`을 던짐

이 예외를 `GlobalExceptionHandler`에서 받아 API 명세에 정의한 **409 `CONFLICT`**로 응답하도록 처리

```java
// @Version 충돌: 같은 예약을 다른 요청(예: 직원 취소와 관리자 승인)이 먼저 바꿔 저장한 경우
@ExceptionHandler(OptimisticLockingFailureException.class)
public ResponseEntity<ApiResponse<Void>> handleOptimisticLock(OptimisticLockingFailureException e) {
    return ResponseEntity.status(HttpStatus.CONFLICT)
            .body(ApiResponse.fail("다른 요청으로 이미 변경되었습니다. 새로고침 후 다시 시도해 주세요.", "CONFLICT"));
}
```

Spring의 상위 타입인 `OptimisticLockingFailureException`으로 받아, JPA 구현체에 따라 달라지는 하위 예외를 모두 처리

적용 후 처리 흐름

```
직원:    [조회: version=1] ──── [UPDATE ... WHERE version=1] 성공 → version=2, 200
관리자:     [조회: version=1] ──── [UPDATE ... WHERE version=1] 대상 없음 → 409
```

나중 요청은 덮어쓰지 못하고 409를 받으므로, 화면을 새로고침해 바뀐 상태를 확인한 뒤 다시 처리하도록 유도

### 검증

트랜잭션 A가 예약을 조회한 뒤, 다른 트랜잭션이 먼저 `APPROVED`로 변경·커밋하고 A가 `CANCELED`로 저장하도록 재현

| 항목 | 결과 |
| --- | --- |
| A의 커밋 | `ObjectOptimisticLockingFailureException` 발생 |
| 응답 | **409 `CONFLICT`** |
| 최종 상태 | 먼저 저장된 `APPROVED`(version=1) 유지, 덮어쓰기 없음 |

## 회고

해당 프로젝트를 진행하면서 가장 큰 문제는 시간이었습니다. 예상보다 요구사항을 충족하기 위해 개발해야하는 기능의 양이 많았으며, 각종 상황에 대한 예외처리 로직 구현이 많았습니다.
또한, 문서화 과정에서 ERD, API 등에 대한 설계를 최대한 자세하게 작성했으나, 항상 그랬듯이 개발하는 과정에서 변경이 많이 발생했습니다.
해당 프로젝트의 경우 설계 내용이 구현 단계에서 달라지는 것이 개인 프로젝트여서 크게 지장가는 내용은 아니긴 하지만, 팀 프로젝트에서는 설계 단계에서 더욱 신경써서 구현을 최대한 순탄하게 하는 것이 중요할 것 같다고 느꼈습니다.
다음 팀 프로젝트를 진행하게 된다면 현실적인 범위의 설계와, 설계 내용에 변경이 최대한 발생하지 않게끔 진행하고 싶습니다.