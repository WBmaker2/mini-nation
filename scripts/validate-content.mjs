#!/usr/bin/env node
/**
 * 콘텐츠 검증 스크립트.
 * TypeScript 데이터 모듈을 Vite의 SSR 로더로 불러와 한 번에 검사한다.
 * 사용법: npm run validate:content
 */
import { createServer } from "vite";

const server = await createServer({
  configFile: false,
  logLevel: "silent",
  appType: "custom",
  server: { middlewareMode: true, hmr: false },
});

try {
  const mod = await server.ssrLoadModule("/src/domain/content-check.ts");
  const errors = mod.validateContent();
  if (errors.length > 0) {
    console.error(`콘텐츠 검증 실패: ${errors.length}개 문제`);
    for (const error of errors) console.error(` - ${error}`);
    process.exitCode = 1;
  } else {
    console.log("콘텐츠 검증 통과: 조항 카드 21장(기본 16+확장 5) · 이벤트 144개(기본 18+시나리오 126) · 시나리오 8개 · 시민 6명 · 계수표");
  }
} finally {
  await server.close();
}
