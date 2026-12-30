import { defineConfig, devices } from "@playwright/test";

/**
 * E2E 명세 설정. `npm run build` 후 `npm run test:e2e`로 실행한다.
 * 이 저장소의 실제 수동 브라우저 QA는 ego lite로 진행했고, 이 명세는 CI용으로 남겨 둔다.
 */
export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 90_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  retries: 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: "http://127.0.0.1:4320",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  webServer: {
    command: "npm run preview -- --port 4320",
    url: "http://127.0.0.1:4320",
    reuseExistingServer: true,
    timeout: 60_000,
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
