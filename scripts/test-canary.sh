#!/bin/bash
# Canary 트래픽 분배 비율 확인 스크립트 (macOS용)
# 사용법: ./test-canary.sh [요청 횟수=100] [URL=http://localhost/api/version]
# 예시:   ./test-canary.sh 200

set -uo pipefail

COUNT="${1:-100}"
URL="${2:-http://localhost/api/version}"

v1=0
v2=0
err=0

printf '\033[36m[%s] 로 총 %s 회 요청을 전송합니다...\033[0m\n' "$URL" "$COUNT"

for ((i = 1; i <= COUNT; i++)); do
    # 실패해도 루프를 계속 돌며 Error로 집계해야 하므로 curl 실패를 빈 응답으로 처리
    resp="$(curl -s --max-time 3 "$URL" || true)"
    # message 필드에 "v2" 문자열이 하드코딩돼 있어 단순 포함 검사는 v1 응답도 v2로 오판하므로 version 필드로만 판별
    if [[ "$resp" == *'"version":"v2"'* ]]; then
        ((v2++))
    elif [[ "$resp" == *'"version":"v1"'* ]]; then
        ((v1++))
    else
        ((err++))
    fi
done

# bash는 정수 연산만 지원하므로 소수점 비율은 awk로 계산
v1_pct="$(awk -v n="$v1" -v t="$COUNT" 'BEGIN { printf "%.1f", n / t * 100 }')"
v2_pct="$(awk -v n="$v2" -v t="$COUNT" 'BEGIN { printf "%.1f", n / t * 100 }')"

echo "----------------------------------------"
printf '\033[32mv1 (Stable) : %3d 회 (%s%%)\033[0m\n' "$v1" "$v1_pct"
printf '\033[33mv2 (Canary) : %3d 회 (%s%%)\033[0m\n' "$v2" "$v2_pct"
printf '\033[31mError       : %3d 회\033[0m\n' "$err"
echo "----------------------------------------"
