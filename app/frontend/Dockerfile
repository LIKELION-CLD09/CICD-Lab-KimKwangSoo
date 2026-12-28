# 1단계: Next.js 정적 빌드(out/)
FROM node:22-alpine AS build
WORKDIR /app

# package 파일만 먼저 복사해 설치하면, 소스만 바뀐 경우 npm ci 레이어를 캐시로 재사용한다
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# 2단계: Nginx가 정적 파일을 서빙하고 /api는 백엔드로 프록시
FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/out /usr/share/nginx/html
EXPOSE 80
