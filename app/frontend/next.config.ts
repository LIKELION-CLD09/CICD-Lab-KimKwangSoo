import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

// 운영은 정적 빌드(out/)를 Nginx가 서빙하고 /api를 백엔드로 프록시하므로 같은 출처가 된다.
// 정적 빌드에서는 rewrites를 쓸 수 없어, 개발 서버에서만 /api를 로컬 백엔드로 넘겨 같은 출처를 흉내 낸다.
export default function config(phase: string): NextConfig {
  if (phase === PHASE_DEVELOPMENT_SERVER) {
    return {
      async rewrites() {
        return [{ source: "/api/:path*", destination: "http://localhost:8080/api/:path*" }];
      },
    };
  }
  return {
    output: "export",
    images: { unoptimized: true },
  };
}
