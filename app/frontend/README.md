# 라이언 예약 프론트엔드

Next.js(App Router) 정적 빌드. 빌드 결과(`out/`)를 Nginx가 서빙하고, `/api`는 Nginx가 백엔드로 프록시한다.

## 개발 실행

백엔드(`app/`, 8080)를 먼저 띄운 뒤:

```bash
npm install
npm run dev   # http://localhost:3000
```

개발 서버에서는 `next.config.ts`의 rewrites가 `/api/*`를 `http://localhost:8080`으로 넘긴다.

## 빌드

```bash
npm run build   # out/ 에 정적 파일 생성
```

정적 빌드라 동적 라우트를 쓰지 않는다. 상세 화면은 `/admin/reservations/detail?id=1`처럼 쿼리스트링으로 받는다.
Nginx에서는 `try_files $uri $uri.html $uri/ /404.html;`로 `/login` → `login.html`을 찾게 해야 한다.
