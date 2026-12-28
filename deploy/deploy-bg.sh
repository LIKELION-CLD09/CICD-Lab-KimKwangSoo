#!/bin/bash
# Blue-Green 무중단 배포 스크립트 (macOS용)
# 사용법: ./deploy-bg.sh <이미지 태그> [이미지 이름] [최대 재시도 횟수] [재시도 간격(초)]
# 예시:   ./deploy-bg.sh v2

set -euo pipefail

if [ $# -lt 1 ]; then
    echo "사용법: $0 <이미지 태그> [이미지 이름=my-app] [최대 재시도=15] [재시도 간격(초)=2]" >&2
    exit 1
fi

IMAGE_TAG="$1"
IMAGE_NAME="${2:-my-app}"
MAX_RETRIES="${3:-15}"
RETRY_INTERVAL_SEC="${4:-2}"

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
INC_FILE="${SCRIPT_DIR}/nginx/service-env.inc"
ENV_FILE="${SCRIPT_DIR}/../app/.env"
NETWORK_NAME="bg-net"
DB_CONTAINER="mysql"
NGINX_CONTAINER="bg-nginx"
FULL_IMAGE="${IMAGE_NAME}:${IMAGE_TAG}"

RED=$'\033[31m'
GREEN=$'\033[32m'
YELLOW=$'\033[33m'
CYAN=$'\033[36m'
GRAY=$'\033[90m'
RESET=$'\033[0m'

if [ ! -f "$INC_FILE" ]; then
    echo "${RED}Nginx 설정 파일을 찾을 수 없습니다: ${INC_FILE}${RESET}" >&2
    exit 1
fi

# 1. 현재 활성 슬롯 감지
CURRENT_CONFIG="$(cat "$INC_FILE")"
if [[ "$CURRENT_CONFIG" == *app-blue* ]]; then
    ACTIVE_SLOT="blue"
    IDLE_SLOT="green"
    IDLE_PORT=8082
else
    ACTIVE_SLOT="green"
    IDLE_SLOT="blue"
    IDLE_PORT=8081
fi

ACTIVE_CONTAINER="app-${ACTIVE_SLOT}"
IDLE_CONTAINER="app-${IDLE_SLOT}"

echo "${CYAN}==========================================${RESET}"
echo "${CYAN} [Blue-Green 자동 무중단 배포 시작]${RESET}"
echo " - 배포 이미지  : ${FULL_IMAGE}"
echo " - 현재 활성    : ${ACTIVE_CONTAINER}"
echo " - 배포 대상    : ${IDLE_CONTAINER} (포트 ${IDLE_PORT})"
echo "${CYAN}==========================================${RESET}"

# 2. 유휴 슬롯에 새 이미지 컨테이너 기동
printf '\n%s\n' "${YELLOW}[1/4] 기존 유휴 컨테이너 정리 및 새 버전 기동 중...${RESET}"
docker rm -f "$IDLE_CONTAINER" >/dev/null 2>&1 || true

if ! docker run -d \
    --name "$IDLE_CONTAINER" \
    --network "$NETWORK_NAME" \
    -p "${IDLE_PORT}:8080" \
    --env-file "$ENV_FILE" \
    -e "DB_HOST=${DB_CONTAINER}" \
    -e "APP_COLOR=${IDLE_SLOT}" \
    -e "APP_VERSION=${IMAGE_TAG}" \
    "$FULL_IMAGE" >/dev/null; then
    echo "${RED}[실패] 컨테이너 실행에 실패했습니다. 기존 서비스(${ACTIVE_CONTAINER})를 유지합니다.${RESET}"
    exit 1
fi

# 3. 헬스체크 폴링 (/actuator/health)
printf '\n%s\n' "${YELLOW}[2/4] ${IDLE_CONTAINER} 헬스체크 진행 중 (최대 ${MAX_RETRIES}회)...${RESET}"
HEALTH_URL="http://localhost:${IDLE_PORT}/actuator/health"
IS_HEALTHY=false

for ((i = 1; i <= MAX_RETRIES; i++)); do
    sleep "$RETRY_INTERVAL_SEC"
    STATUS="$(curl -fsS --max-time 2 "$HEALTH_URL" 2>/dev/null | jq -r '.status' 2>/dev/null || true)"
    if [ "$STATUS" = "UP" ]; then
        echo "${GREEN}  -> 시도 ${i}/${MAX_RETRIES}: 헬스체크 통과 (status=UP)${RESET}"
        IS_HEALTHY=true
        break
    fi
    echo "${GRAY}  -> 시도 ${i}/${MAX_RETRIES}: 아직 준비 중...${RESET}"
done

# 헬스체크 실패 시 배포 자동 중단 및 실패 컨테이너 정리
if [ "$IS_HEALTHY" != true ]; then
    printf '\n%s\n' "${RED}[차단] ${IDLE_CONTAINER} 헬스체크 실패! 트래픽을 전환하지 않고 배포를 중단합니다.${RESET}"
    echo "${RED}실패 컨테이너 로그 (최근 20줄):${RESET}"
    docker logs --tail 20 "$IDLE_CONTAINER" || true
    docker rm -f "$IDLE_CONTAINER" >/dev/null 2>&1 || true
    echo "${YELLOW}기존 활성 슬롯(${ACTIVE_CONTAINER})이 중단 없이 계속 서비스됩니다.${RESET}"
    exit 1
fi

# 4. Nginx 트래픽 전환
# sed -i는 파일을 새로 만들어 교체하므로 단일 파일 bind mount가 끊길 수 있어, 기존 파일에 덮어쓴다
printf '\n%s\n' "${YELLOW}[3/4] Nginx 트래픽을 ${IDLE_CONTAINER} 로 전환 중...${RESET}"
echo "set \$service_url http://${IDLE_CONTAINER}:8080;" > "$INC_FILE"

# Docker Desktop(macOS)은 호스트에서 바꾼 파일의 크기를 컨테이너에 늦게 반영할 수 있어,
# 직후의 nginx -t가 pread() 오류로 실패한다. 새 내용이 보이고 검증을 통과할 때까지 재시도한다
NGINX_READY=false
for ((i = 1; i <= 10; i++)); do
    if docker exec "$NGINX_CONTAINER" grep -q "${IDLE_CONTAINER}:" /etc/nginx/conf.d/service-env.inc \
        && NGINX_TEST="$(docker exec "$NGINX_CONTAINER" nginx -t 2>&1)"; then
        NGINX_READY=true
        break
    fi
    sleep 1
done

if [ "$NGINX_READY" != true ] || ! docker exec "$NGINX_CONTAINER" nginx -s reload; then
    echo "${NGINX_TEST:-}"
    # 되돌리지 않으면 다음 배포 때 활성 슬롯을 반대로 감지해 서비스 중인 컨테이너를 삭제하게 된다
    printf '%s\n' "$CURRENT_CONFIG" > "$INC_FILE"
    echo "${RED}[오류] Nginx 설정 검증 또는 리로드 실패! 설정을 되돌리고 배포를 중단합니다.${RESET}"
    exit 1
fi
echo "${GREEN}  -> Nginx 무중단 리로드 완료!${RESET}"

# 5. 전환 검증 및 이전 슬롯 정지 (빠른 롤백을 위해 삭제 대신 stop 유지)
printf '\n%s\n' "${YELLOW}[4/4] 전환 결과 확인 및 이전 슬롯(${ACTIVE_CONTAINER}) 정지...${RESET}"
# reload는 비동기라 직후에는 이전 슬롯이 응답할 수 있으므로, 새 슬롯이 응답할 때까지 확인한 뒤 이전 슬롯을 정지한다
SWITCHED=false
for ((i = 1; i <= 10; i++)); do
    RESPONSE="$(curl -fsS --max-time 3 http://localhost/api/version 2>/dev/null || true)"
    if [ "$(jq -r '.color' <<<"$RESPONSE" 2>/dev/null || true)" = "$IDLE_SLOT" ]; then
        SWITCHED=true
        break
    fi
    sleep 1
done

if [ "$SWITCHED" != true ]; then
    echo "${RED}[오류] 새 슬롯의 응답을 확인하지 못했습니다. ${ACTIVE_CONTAINER}는 정지하지 않고 남겨둡니다.${RESET}"
    exit 1
fi
VERIFY="$(jq -r '"color=\(.color), version=\(.version), message=\(.message)"' <<<"$RESPONSE")"
echo "${GREEN}  -> 현재 서비스 응답: ${VERIFY}${RESET}"

docker stop "$ACTIVE_CONTAINER" >/dev/null 2>&1 || true
printf '\n%s\n' "${CYAN}[완료] 무중단 배포가 성공적으로 끝났습니다! (활성 슬롯: ${IDLE_CONTAINER})${RESET}"
