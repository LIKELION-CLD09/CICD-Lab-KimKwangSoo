# COPY 경로는 app/ 기준이므로 빌드 컨텍스트를 app으로 지정한다
# 예: (저장소 루트에서) docker build -t my-app:v1 app

# 1단계: Gradle로 실행 jar 빌드
# jar는 아키텍처와 무관하므로 러너 네이티브로 빌드해 arm64 에뮬레이션(QEMU)을 피한다
FROM --platform=$BUILDPLATFORM eclipse-temurin:21-jdk AS build
WORKDIR /app

# 빌드 설정만 먼저 복사해 의존성을 받아 두면, 소스만 바뀐 경우 이 레이어를 캐시로 재사용한다
COPY gradlew settings.gradle build.gradle ./
COPY gradle gradle
RUN chmod +x gradlew && ./gradlew dependencies --no-daemon > /dev/null

COPY src src
RUN ./gradlew bootJar -x test --no-daemon

# 2단계: JRE만 있는 이미지에서 jar 실행
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/build/libs/*.jar app.jar

ARG APP_VERSION=v1
ENV APP_VERSION=${APP_VERSION}

# LocalDateTime.now()가 서버 시간대를 따르므로, 컨테이너 기본값(UTC) 대신 한국 시간으로 고정
ENV JAVA_TOOL_OPTIONS="-Duser.timezone=Asia/Seoul"
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
