#!/bin/bash
# Blue-Green 긴급 롤백 스크립트 (macOS용)
# 사용법: ./rollback-bg.sh

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
INC_FILE="${SCRIPT_DIR}/nginx/service-env.inc"
NGINX_CONTAINER="bg-nginx"

RED=$'\033[31m'
GREEN=$'\033[32m'
YELLOW=$'\033[33m'
MAGENTA=$'\033[35m'
CYAN=$'\033[36m'
GRAY=$'\033[90m'
RESET=$'\033[0m'

if [ ! -f "$INC_FILE" ]; then
    echo "${RED}Nginx 설정 파일을 찾을 수 없습니다: ${INC_FILE}${RESET}" >&2
    exit 1
fi

# 1. 현재 활성 슬롯과 이전(복구 대상) 슬롯 판별
CURRENT_CONFIG="$(cat "$INC_FILE")"
if [[ "$CURRENT_CONFIG" == *app-blue* ]]; then
    CURRENT_SLOT="blue"
    PREV_SLOT="green"
    PREV_PORT=8082
else
    CURRENT_SLOT="green"
    PREV_SLOT="blue"
    PREV_PORT=8081
fi

CURRENT_CONTAINER="app-${CURRENT_SLOT}"
PREV_CONTAINER="app-${PREV_SLOT}"

echo "${MAGENTA}==========================================${RESET}"
echo "${MAGENTA} [긴급 롤백 시작]${RESET}"
echo " - 장애 슬롯 (정지 대상) : ${CURRENT_CONTAINER}"
echo " - 복구 슬롯 (전환 대상) : ${PREV_CONTAINER}"
echo "${MAGENTA}==========================================${RESET}"

# 2. 이전 슬롯 컨테이너 존재 확인 및 재시작
EXISTS="$(docker ps -a --filter "name=^/${PREV_CONTAINER}$" --format '{{.Names}}')"
if [ -z "$EXISTS" ]; then
    echo "${RED}[실패] 복구할 이전 컨테이너(${PREV_CONTAINER})가 존재하지 않습니다.${RESET}"
    exit 1
fi

printf '\n%s\n' "${YELLOW}[1/3] 이전 정상 컨테이너(${PREV_CONTAINER}) 기동 중...${RESET}"
docker start "$PREV_CONTAINER" >/dev/null

# 3. 이전 슬롯 헬스체크 확인
echo "${YELLOW}[2/3] ${PREV_CONTAINER} 상태 확인 중...${RESET}"
HEALTH_URL="http://localhost:${PREV_PORT}/actuator/health"
IS_HEALTHY=false

for ((i = 1; i <= 15; i++)); do
    sleep 1
    STATUS="$(curl -fsS --max-time 2 "$HEALTH_URL" 2>/dev/null | jq -r '.status' 2>/dev/null || true)"
    if [ "$STATUS" = "UP" ]; then
        echo "${GREEN}  -> 복구 슬롯 준비 완료 (${i}초 소요, status=UP)${RESET}"
        IS_HEALTHY=true
        break
    fi
    echo "${GRAY}  -> 대기 중 (${i}초)...${RESET}"
done

if [ "$IS_HEALTHY" != true ]; then
    echo "${RED}[실패] 이전 슬롯(${PREV_CONTAINER}) 헬스체크에 실패해 롤백을 중단합니다.${RESET}"
    exit 1
fi

# 4. Nginx 트래픽 즉시 복원 및 장애 슬롯 정지
echo "${YELLOW}[3/3] Nginx 트래픽을 ${PREV_CONTAINER} 로 즉시 되돌리는 중...${RESET}"
echo "set \$service_url http://${PREV_CONTAINER}:8080;" > "$INC_FILE"

# Docker Desktop(macOS)은 호스트에서 바꾼 파일의 크기를 컨테이너에 늦게 반영할 수 있어,
# 직후의 nginx -t가 pread() 오류로 실패한다. 새 내용이 보이고 검증을 통과할 때까지 재시도한다
NGINX_READY=false
for ((i = 1; i <= 10; i++)); do
    if docker exec "$NGINX_CONTAINER" grep -q "${PREV_CONTAINER}:" /etc/nginx/conf.d/service-env.inc \
        && NGINX_TEST="$(docker exec "$NGINX_CONTAINER" nginx -t 2>&1)"; then
        NGINX_READY=true
        break
    fi
    sleep 1
done

if [ "$NGINX_READY" != true ] || ! docker exec "$NGINX_CONTAINER" nginx -s reload; then
    echo "${NGINX_TEST:-}"
    # 트래픽이 아직 현재 슬롯으로 가고 있으므로, 설정 파일도 실제 상태에 맞춰 되돌리고 현재 슬롯은 정지하지 않는다
    printf '%s\n' "$CURRENT_CONFIG" > "$INC_FILE"
    echo "${RED}[오류] Nginx 리로드 실패! 설정을 되돌리고 롤백을 중단합니다.${RESET}"
    exit 1
fi

# reload는 비동기라 직후에는 이전 슬롯이 응답할 수 있으므로, 새 슬롯이 응답할 때까지 확인한 뒤 이전 슬롯을 정지한다
SWITCHED=false
for ((i = 1; i <= 10; i++)); do
    RESPONSE="$(curl -fsS --max-time 3 http://localhost/api/version 2>/dev/null || true)"
    if [ "$(jq -r '.color' <<<"$RESPONSE" 2>/dev/null || true)" = "$PREV_SLOT" ]; then
        SWITCHED=true
        break
    fi
    sleep 1
done

if [ "$SWITCHED" != true ]; then
    echo "${RED}[오류] 새 슬롯의 응답을 확인하지 못했습니다. ${CURRENT_CONTAINER}는 정지하지 않고 남겨둡니다.${RESET}"
    exit 1
fi
VERIFY="$(jq -r '"color=\(.color), version=\(.version)"' <<<"$RESPONSE")"

docker stop "$CURRENT_CONTAINER" >/dev/null 2>&1 || true
printf '\n%s\n' "${CYAN}[롤백 완료] 현재 서비스 응답: ${VERIFY}${RESET}"
