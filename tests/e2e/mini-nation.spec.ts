import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const MINE = "#n=1.4821.expression.education.majority.4-6-2.neighbor";
const FRIEND_SAME_SEED = "#n=1.4821.health.help.deliberation.6-3-3.tax";
const FRIEND_OTHER_SEED = "#n=1.777.health.help.deliberation.6-3-3.tax";

async function startNation(page: Page, seed = "4821"): Promise<void> {
  await page.goto("/#/home");
  await page.locator("#seed-input").fill(seed);
  await page.locator("#seed-input").press("Tab");
  await page.locator("#nation-name").fill("미리내 나라");
  await page.locator("#preamble").fill("서로의 사정을 듣는 나라");
  await page.locator("#start-building").click();
  await expect(page).toHaveURL(/#\/builder$/);
}

async function chooseConstitution(page: Page): Promise<void> {
  for (const label of [
    'label[for="right-expression"]',
    'label[for="right-education"]',
    'label[for="decision-majority"]',
    'label[for="duty-neighbor"]',
  ]) {
    await page.locator(label).click();
    await expect(page.locator("#start-nation")).toBeVisible();
  }
  await page.locator('[data-budget-plus="educationCulture"]').click();
  await page.locator('[data-budget-plus="educationCulture"]').click();
  await page.locator('[data-budget-minus="safetyEnvironment"]').click();
  await page.locator('[data-budget-minus="safetyEnvironment"]').click();
}

async function finishAllEpisodes(page: Page): Promise<void> {
  for (let episode = 1; episode <= 6; episode += 1) {
    await expect(page.locator(".episode-top .kicker")).toContainText(`에피소드 ${episode} / 6`);
    await expect(page.locator(".explanation-list li")).toHaveCount(3);
    await expect(page.locator(".reaction-item").first()).toBeVisible();
    await page.locator("#next-episode").click();
  }
  await expect(page).toHaveURL(/#\/result$/);
  await expect(page.locator(".result-hero")).toBeVisible();
}

test.describe("마이크로 국가 헌법 놀이터", () => {
  test("홈 → 헌법 빌더 → 6개 에피소드 → 결과 → 성찰 → 비교 전체 흐름", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await startNation(page);

    // 조건 미충족: 시작 버튼 비활성 + 이유 안내
    await expect(page.locator("#start-nation")).toBeDisabled();
    await expect(page.locator("#builder-ready-hint")).toContainText("권리 2개");

    await chooseConstitution(page);
    await expect(page.locator("#constitution-code")).toHaveText(MINE);
    await expect(page.locator("#start-nation")).toBeEnabled();
    await expect(page.locator(".summary-article")).toHaveCount(5);
    await expect(page.locator(".summary-article").nth(3)).toContainText("합계 12/12칸");

    // 코드 복사
    await page.locator("#copy-code").click();
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(MINE);

    // 예산 합계가 12가 아니면 시작 불가
    await page.locator('[data-budget-plus="living"]').click();
    await expect(page.locator("#start-nation")).toBeDisabled();
    await expect(page.locator("#builder-ready-hint")).toContainText("예산 12칸");
    await page.locator('[data-budget-minus="living"]').click();
    await expect(page.locator("#start-nation")).toBeEnabled();

    await page.locator("#start-nation").click();
    await expect(page).toHaveURL(/#\/episode$/);

    // 에피소드 1: 사건·작동 설명·반응·지표 변화
    await expect(page.locator(".episode-top .kicker")).toContainText("에피소드 1 / 6");
    await expect(page.locator("#main-content h1")).toBeFocused();
    await expect(page.locator(".event-situation")).not.toBeEmpty();
    await expect(page.locator(".indicator-panel .metric-tile")).toHaveCount(4);

    await finishAllEpisodes(page);

    // 결과 화면
    await expect(page.locator(".result-title")).toContainText("미리내 나라");
    await expect(page.locator(".result-section .metric-tile")).toHaveCount(4);
    await expect(page.locator(".scene-card")).toHaveCount(3);
    await expect(page.locator(".result-citizen-card")).toHaveCount(6);
    await expect(page.locator(".balance-good li")).toHaveCount(2);
    await expect(page.locator(".balance-tension li")).toHaveCount(2);
    await expect(page.locator("[data-reflection]")).toHaveCount(3);
    await expect(page.locator(".history-table tbody tr")).toHaveCount(4);
    await expect(page.locator(".line-chart")).toBeVisible();

    // 성찰 저장 + 새로고침 복원
    await page.locator('[data-reflection="0"]').fill("표현의 자유");
    await page.locator('[data-reflection="1"]').fill("안전·환경 예산을 늘리고 싶어요");
    await page.locator('[data-reflection="2"]').fill("숙의 합의 헌법과 비교하고 싶어요");
    await page.reload();
    await expect(page.locator('[data-reflection="0"]')).toHaveValue("표현의 자유");
    await expect(page.locator(".result-citizen-card")).toHaveCount(6);

    // A4 인쇄 시트
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".print-sheet")).toBeVisible();
    await expect(page.locator(".screen-only")).toBeHidden();
    await expect(page.locator(".print-doc .print-clauses li")).toHaveCount(5);
    await expect(page.locator(".print-doc .print-citizen")).toHaveCount(6);
    await expect(page.locator(".print-doc")).toContainText("현실 정치·국가를 평가하지 않습니다");
    await expect(page.locator(".print-doc")).toContainText("표현의 자유");
    await page.emulateMedia({ media: "screen" });

    // 비교 화면: 같은 시드
    await page.locator("#go-compare").click();
    await expect(page).toHaveURL(/#\/compare$/);
    await expect(page.locator("#base-title")).toContainText("미리내 나라");
    await page.locator("#compare-code").fill(FRIEND_SAME_SEED);
    await page.locator("#compare-submit").click();
    await expect(page.locator(".compare-banner")).toContainText("같은 시드 4821로 비교했어요");
    await expect(page.locator(".compare-table")).toHaveCount(4);
    await expect(page.locator(".compare-citizen-table tbody tr")).toHaveCount(18);
    await expect(page.locator(".compare-scene-table tbody tr")).toHaveCount(6);
    await expect(page.locator(".compare-summary li").first()).not.toBeEmpty();

    // 다른 시드: 경고 + 재실행
    await page.locator("#compare-code").fill(FRIEND_OTHER_SEED);
    await page.locator("#compare-submit").click();
    await expect(page.locator(".compare-banner-warn")).toContainText("시드가 달라 사건이 조금 달라요");
    await expect(page.locator(".compare-table")).toHaveCount(2);
    await page.locator("#rerun-same-seed").click();
    await expect(page.locator(".compare-banner")).toContainText("같은 시드 777로 비교했어요");
    await expect(page.locator(".compare-table")).toHaveCount(4);
  });

  test("헌법 코드를 새 컨텍스트에서 열면 같은 시드·조항·결과를 재현한다", async ({ browser }) => {
    const first = await browser.newContext();
    const pageA = await first.newPage();
    await pageA.goto(`/#n=${MINE.slice(3)}`);
    await expect(pageA).toHaveURL(/#\/episode$/);
    await expect(pageA.locator(".episode-top .kicker")).toContainText("에피소드 1 / 6");
    const titleA = await pageA.locator("#main-content h1").textContent();
    const metricsA = await pageA.locator(".indicator-panel .metric-tile").allTextContents();
    const stateA = await pageA.evaluate(() => JSON.parse(localStorage.getItem("mini-nation:v1:state") ?? "{}"));
    await first.close();

    const second = await browser.newContext();
    const pageB = await second.newPage();
    await pageB.goto(`/#n=${MINE.slice(3)}`);
    await expect(pageB).toHaveURL(/#\/episode$/);
    await expect(pageB.locator("#main-content h1")).toHaveText(titleA ?? "");
    await expect(pageB.locator(".indicator-panel .metric-tile")).toHaveText(metricsA);
    const stateB = await pageB.evaluate(() => JSON.parse(localStorage.getItem("mini-nation:v1:state") ?? "{}"));
    expect(stateB.seed).toBe(stateA.seed);
    expect(stateB.constitution).toEqual(stateA.constitution);
    expect(stateB.results).toEqual(stateA.results);
    await second.close();
  });

  test("잘못된 헌법 코드는 상태를 만들지 않고 홈에서 안내한다", async ({ page }) => {
    await page.goto("/#n=1.1000000.expression.expression.king.99-0-0.none");
    await expect(page).toHaveURL(/#\/home$/);
    await expect(page.locator(".flash-banner")).toContainText("헌법 코드가 올바르지 않아요");
    expect(await page.evaluate(() => localStorage.getItem("mini-nation:v1:state"))).toBeNull();
  });

  test("같은 시드로 다른 헌법 만들기 → 시민은 유지, 결과는 달라진다", async ({ page }) => {
    await page.goto("/#/home");
    await startNation(page);
    await chooseConstitution(page);
    await page.locator("#start-nation").click();
    await finishAllEpisodes(page);
    const firstIndicators = await page.locator(".result-section .metric-tile .metric-value").allTextContents();

    await page.locator("#same-seed-again").click();
    await expect(page).toHaveURL(/#\/builder$/);
    await expect(page.locator("#start-nation")).toBeDisabled();
    // 같은 시드의 시민 미리보기가 그대로다.
    await expect(page.locator(".builder-citizens .citizen-name")).toHaveCount(6);
    await page.locator('label[for="right-health"]').click();
    await page.locator('label[for="right-help"]').click();
    await page.locator('label[for="decision-deliberation"]').click();
    await page.locator('[data-preset="care"]').click();
    await page.locator('label[for="duty-tax"]').click();
    await expect(page.locator("#constitution-code")).toHaveText(
      "#n=1.4821.health.help.deliberation.6-3-3.tax",
    );
    await page.locator("#start-nation").click();
    await finishAllEpisodes(page);
    const secondIndicators = await page.locator(".result-section .metric-tile .metric-value").allTextContents();
    expect(secondIndicators).not.toEqual(firstIndicators);
  });

  test("기록 최대 5개, 삭제 2차 확인, 데이터 전체 삭제 2차 확인", async ({ page }) => {
    await page.goto("/#/home");
    // 저장 기록 6개를 직접 넣어 로더가 최신 5개만 유지하는지 확인한다.
    await page.evaluate((code) => {
      const runs = Array.from({ length: 6 }, (_, index) => ({
        id: `seed-run-${index}`,
        date: "2026-12-30T10:00:00.000Z",
        seed: 1000 + index,
        constitution: code.replace("4821", String(1000 + index)),
        nationName: `테스트 나라 ${index}`,
        indicators: { freedom: 60, equality: 60, security: 60, participation: 60 },
        topScene: "장면",
        reflection: [],
      }));
      localStorage.setItem("mini-nation:v1:runs", JSON.stringify(runs));
    }, MINE);
    await page.reload();
    await expect(page.locator(".run-item")).toHaveCount(5);
    await expect(page.locator(".runs-panel .count-badge")).toHaveText("5/5");

    await page.locator("[data-delete-run]").first().click();
    await expect(page.locator("dialog.modal[open]")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator("dialog.modal[open]")).toHaveCount(0);
    await page.locator("[data-delete-run]").first().click();
    await page.locator('[data-dialog-value="delete"]').click();
    await expect(page.locator(".run-item")).toHaveCount(4);

    await page.goto("/#/settings");
    await expect(page.locator("h1")).toHaveText("설정");
    await page.locator("#delete-all-data").click();
    await expect(page.locator("dialog.modal[open]")).toBeVisible();
    await page.locator('[data-dialog-value="next"]').click();
    await expect(page.locator("dialog.modal[open] .modal-title")).toHaveText("정말 모두 삭제할까요?");
    await page.locator('[data-dialog-value="delete"]').click();
    await expect(page).toHaveURL(/#\/home$/);
    expect(await page.evaluate(() => localStorage.getItem("mini-nation:v1:runs"))).toBeNull();
    await expect(page.locator(".run-item")).toHaveCount(0);
  });

  test("인쇄: 결과 요약과 조항 카드 21장(페이지당 8장)", async ({ page }) => {
    await page.goto("/#/cards");
    await expect(page.locator("h1")).toHaveText("조항 카드 21장");
    await expect(page.locator(".cards-pages-preview .clause-print-card")).toHaveCount(21);
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".cards-print-sheet .cards-page")).toHaveCount(3);
    await expect(page.locator(".cards-print-sheet .cards-page").first().locator(".clause-print-card")).toHaveCount(8);
    await expect(page.locator(".cards-print-sheet .cards-page").nth(1).locator(".clause-print-card")).toHaveCount(8);
    await expect(page.locator(".cards-print-sheet .cards-page").nth(2).locator(".clause-print-card")).toHaveCount(5);
    await expect(page.locator(".cards-print-sheet")).toContainText("기대");
    await expect(page.locator(".cards-print-sheet")).toContainText("부담");
    await expect(page.locator(".cards-print-sheet")).toContainText("시민 투표+대표자 위임");
    await page.emulateMedia({ media: "screen" });
  });

  test("Phase 4: 시나리오 팩·확장 조항·3개 비교 보드·회의 기록 카드·교사용 편집", async ({ page }) => {
    const extendedCode = "#n=2.4821.future.connection.delegation.4-4-4.tax.rebuild";
    await page.goto(`/${extendedCode}`);
    await expect(page).toHaveURL(/#\/episode$/);
    await expect(page.locator(".episode-top .kicker")).toContainText("임시 거처");
    await expect(page.locator("#main-content h1")).toHaveText("첫 시민회의 — 함께 쓰는 부엌");
    await expect(page.locator(".explanation-list li").first()).toContainText("시민 투표+대표자 위임");

    // 6개 에피소드 완료 후 3개 비교 보드
    await finishAllEpisodes(page);
    await expect(page.locator(".result-hero .kicker")).toContainText("재난 이후 재건");
    await page.locator("#go-compare").click();
    await expect(page).toHaveURL(/#\/compare$/);
    await page.locator("#compare-code").fill("#n=1.4821.health.help.deliberation.6-3-3.tax");
    await page.locator("#compare-submit").click();
    await expect(page.locator(".compare-banner-warn")).toContainText("시나리오 팩이 달라");
    await page.locator("#rerun-same-seed").click();
    await expect(page.locator(".compare-banner")).toContainText("같은 시드 4821로 비교했어요");
    await page.locator("#compare-code-third").fill("#n=2.4821.forget.nature.lottery.6-3-3.tax.newtech");
    await page.locator("#compare-third-submit").click();
    await expect(page.locator(".three-way-board")).toBeVisible();
    await expect(page.locator(".three-way-table")).toHaveCount(2);
    await expect(page.locator(".three-way-table").first().locator("tbody tr")).toHaveCount(4);
    await expect(page.locator(".three-way-table").nth(1).locator("tbody tr")).toHaveCount(5);
    await expect(page.locator(".three-way-table").nth(1)).toContainText("시민 투표+대표자 위임");

    // 모둠 회의 기록 카드
    await page.goto("/#/meeting-card");
    await expect(page.locator("h1")).toHaveText("모둠 회의 기록 카드");
    await expect(page.locator("#meeting-preview .meeting-article-head")).toHaveCount(5);
    await page.locator("#meeting-group").fill("3모둠");
    await page.locator("#meeting-reason-0").fill("미래 세대를 먼저 생각했어요.");
    await expect(page.locator("#meeting-preview")).toContainText("3모둠의 헌법 회의");
    await expect(page.locator("#meeting-preview")).toContainText("미래 세대를 먼저 생각했어요.");
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".meeting-print-sheet .meeting-doc")).toContainText("3모둠");
    await page.emulateMedia({ media: "screen" });

    // 교사용 조항 편집: 문구 적용·검증 오류·되돌리기
    await page.goto("/#/teacher");
    await expect(page.locator("h1")).toHaveText("교사용 조항 편집");
    await expect(page.locator(".status-badge")).toHaveText("기본 문구 사용 중");
    await page.locator("#teacher-json").evaluate((element) => {
      const textarea = element as HTMLTextAreaElement;
      const pack = JSON.parse(textarea.value) as {
        cards: { kind: string; id: string; title: string }[];
      };
      const expression = pack.cards.find((card) => card.kind === "right" && card.id === "expression")!;
      expression.title = "생각을 말할 권리";
      textarea.value = JSON.stringify(pack);
    });
    await page.locator("#teacher-apply").click();
    await expect(page.locator(".status-badge")).toHaveText("편집한 문구 적용 중");
    await page.locator("#teacher-json").evaluate((element) => {
      const textarea = element as HTMLTextAreaElement;
      const pack = JSON.parse(textarea.value) as { cards: { kind: string; id: string }[] };
      pack.cards = pack.cards.filter((card) => !(card.kind === "right" && card.id === "future"));
      textarea.value = JSON.stringify(pack);
    });
    await page.locator("#teacher-apply").click();
    await expect(page.locator("#teacher-errors")).toBeVisible();
    await expect(page.locator("#teacher-errors")).toContainText("카드가 빠졌어요");
    await page.goto("/#/builder");
    await expect(page.locator('label[for="right-expression"] .option-title')).toHaveText("생각을 말할 권리");
    await page.goto("/#/teacher");
    await page.locator("#teacher-reset").click();
    await page.locator('[data-dialog-value="reset"]').click();
    await expect(page.locator(".status-badge")).toHaveText("기본 문구 사용 중");
  });

  test("오프라인 새로고침 후에도 동작하고 외부 요청이 없다", async ({ page, context }) => {
    const external: string[] = [];
    page.on("request", (request) => {
      const url = request.url();
      if (url.startsWith("http") && !url.startsWith("http://127.0.0.1:4320")) external.push(url);
    });
    await page.goto("/#/home");
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload();
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
    await context.setOffline(true);
    await page.reload();
    await expect(page.locator(".home-hero")).toBeVisible();
    await page.locator("#random-seed").click();
    await expect(page.locator("#citizen-preview .citizen-card")).toHaveCount(6);
    await page.locator("#start-building").click();
    await expect(page).toHaveURL(/#\/builder$/);
    await expect(page.locator("#rights-hint")).toBeVisible();
    expect(external).toEqual([]);
    await context.setOffline(false);
  });

  test("접근성: 건너뛰기 링크, 키보드 카드 선택, 모달 포커스 가둠·Esc, 320px 가로 스크롤 없음", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto("/#/home");
    await expect(page.locator(".home-hero")).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1),
    ).toBe(true);

    await page.keyboard.press("Tab");
    await expect(page.locator(".skip-link")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("#main-content")).toBeFocused();
    await expect(page).toHaveURL(/#\/home$/);

    await page.locator('header [data-action="open-guide"]').click();
    await expect(page.locator("dialog.modal[open]")).toBeVisible();
    for (let index = 0; index < 8; index += 1) {
      await page.keyboard.press("Tab");
      expect(await page.evaluate(() => !!document.querySelector("dialog.modal[open]")?.contains(document.activeElement))).toBe(true);
    }
    await page.keyboard.press("Escape");
    await expect(page.locator("dialog.modal[open]")).toHaveCount(0);

    await page.locator("#start-building").click();
    await expect(page).toHaveURL(/#\/builder$/);
    await page.locator("#right-expression").focus();
    await page.keyboard.press("Space");
    await expect(page.locator("#right-expression")).toBeChecked();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1),
    ).toBe(true);

    await page.goto("/#/cards");
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1),
    ).toBe(true);
    await page.goto("/#/settings");
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1),
    ).toBe(true);
  });
});


test.describe("개선 단계: 수업 도구·접근성·영어", () => {
  test("수업 진행 모드: 타이머·단계 체크·역할 이름이 로컬에 저장된다", async ({ page }) => {
    await page.goto("/#/class-mode");
    await expect(page.locator("h1")).toHaveText("수업 진행 모드");
    await expect(page.locator("#timer-display")).toHaveText("00:00");
    await page.locator("#timer-toggle").click();
    await expect(page.locator("#timer-toggle")).toHaveText("일시정지");
    await expect(page.locator("#timer-display")).not.toHaveText("00:00", { timeout: 4000 });
    await page.locator("#timer-toggle").click();
    await expect(page.locator("#timer-toggle")).toHaveText("타이머 시작");

    await page.locator("#lesson-done-0").check();
    await expect(page.locator("#lesson-done-0")).toBeChecked();
    await page.locator("#lesson-role-0").fill("하람");
    await page.reload();
    await expect(page.locator("h1")).toHaveText("수업 진행 모드");
    await expect(page.locator("#lesson-done-0")).toBeChecked();
    await expect(page.locator("#lesson-role-0")).toHaveValue("하람");
    await expect(page.locator("#timer-display")).not.toHaveText("00:00");
  });

  test("에피소드 메모·비교 워크시트·우리 반 헌법·수업안 인쇄", async ({ page }) => {
    await page.goto("/#n=2.4821.future.connection.delegation.4-4-4.tax.rebuild");
    await expect(page.locator(".episode-top .kicker")).toContainText("에피소드 1 / 6");
    await page.locator('[data-episode-note="satisfied"]').fill("하람");
    await page.locator('[data-episode-note="uneasy"]').fill("나루");
    await page.locator('[data-episode-note="note"]').fill("질문이 좋았어요.");
    await finishAllEpisodes(page);
    await expect(page.locator("#result-notes-title")).toHaveText("에피소드별 모둠 메모");
    await expect(page.locator(".notes-table")).toContainText("질문이 좋았어요.");

    await page.locator("#go-compare").click();
    await expect(page).toHaveURL(/#\/compare$/);
    await page.locator("#compare-code").fill("#n=2.4821.connection.nature.majority.6-3-3.neighbor.rebuild");
    await page.locator("#compare-submit").click();
    await expect(page.locator(".compare-banner")).toContainText("같은 시드 4821로 비교했어요");
    await page.locator("#compare-code-third").fill("#n=2.4821.forget.future.lottery.6-3-3.tax.rebuild");
    await page.locator("#compare-third-submit").click();
    await expect(page.locator(".three-way-board")).toBeVisible();
    await expect(page.locator(".three-way-gaps")).toContainText("세 헌법 평균");

    await page.locator('a[href="#/worksheet"]').first().click();
    await expect(page).toHaveURL(/#\/worksheet$/);
    await expect(page.locator("h1")).toHaveText("모둠 비교 워크시트");
    await expect(page.locator(".worksheet-preview .worksheet-table")).toHaveCount(4);
    await expect(page.locator(".worksheet-preview .worksheet-questions li")).toHaveCount(4);
    await expect(page.locator(".worksheet-preview .worksheet-citizen-table tbody tr")).toHaveCount(6);
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".print-sheet .worksheet-doc")).toBeVisible();
    await expect(page.locator(".screen-only")).toBeHidden();
    await page.emulateMedia({ media: "screen" });

    await page.goto("/#/class-charter");
    await expect(page.locator("h1")).toHaveText("우리 반 헌법 활동지");
    await page.locator("#charter-class").fill("6학년 3반");
    await page.locator("#charter-right1").fill("누구나 의견을 말해요");
    await page.locator("#charter-decision").fill("숙의 합의");
    await page.locator("#charter-duty").fill("끝까지 들어요");
    await page.locator("#charter-promise").fill("매일 아침 인사해요");
    await expect(page.locator("#charter-preview")).toContainText("6학년 3반 헌법");
    await page.locator("#charter-budgetLesson").fill("12");
    await expect(page.locator("#print-charter")).toBeDisabled();
    await expect(page.locator("#charter-total-status")).toContainText("12칸에 맞춰");
    await page.locator("#charter-budgetLesson").fill("4");
    await page.locator("#charter-budgetLesson").blur();
    await expect(page.locator("#print-charter")).toBeEnabled();
    await expect(page.locator("#charter-preview .charter-budget-total")).toContainText("12/12");
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".charter-print-sheet .charter-doc")).toContainText("숙의 합의");
    await page.emulateMedia({ media: "screen" });

    await page.goto("/#/lesson-kit");
    await expect(page.locator("h1")).toHaveText("수업안·평가 루브릭");
    await expect(page.locator(".lesson-kit-preview .kit-rubric tbody tr")).toHaveCount(4);
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".lesson-kit-print-sheet .lesson-kit-doc")).toBeVisible();
    await page.emulateMedia({ media: "screen" });

    await page.goto("/#/settings");
    await expect(page.locator("#export-backup")).toBeVisible();
    await expect(page.locator("#import-backup")).toBeVisible();
  });

  test("영어 모드: 설정에서 English를 고르면 홈·에피소드·새 도구가 영어로 표시된다", async ({ page }) => {
    await page.goto("/#/settings");
    await page.locator('label[for="language-en"]').click();
    await expect(page.locator("html")).toHaveAttribute("lang", "en", { timeout: 15000 });
    await expect(page.locator("h1")).toHaveText("Settings", { timeout: 15000 });
    await page.locator('a[href="#/home"]').first().click();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator(".hero-lead")).toContainText("Build a constitution", { timeout: 15000 });
    await expect(page.locator("#start-building")).toContainText("Create a new nation");

    await page.goto("/#n=2.4821.future.connection.delegation.4-4-4.tax.rebuild");
    await expect(page.locator("#main-content h1")).toHaveText("First Citizens’ Meeting — Shared Kitchen", { timeout: 15000 });
    await expect(page.locator(".explanation-list li").first()).toContainText("Process satisfaction");
    await expect(page.locator(".explanation-list li").first()).not.toContainText("시민 투표");
    await expect(page.locator("#episode-note-title")).toHaveText("Who was satisfied and who was uneasy?");

    await page.goto("/#/class-mode");
    await expect(page.locator("#main-content h1")).toHaveText("Class mode");
    await expect(page.locator("#timer-toggle")).toContainText("Start timer");
    await page.goto("/#/class-charter");
    await expect(page.locator("#main-content h1")).toHaveText("Our class constitution");
    await expect(page.locator("#charter-preview .charter-title")).toContainText("Our class Constitution");
  });

  test("자동 접근성 검사: 홈·헌법 빌더·설정에서 심각·치명 위반이 없다", async ({ page }) => {
    const seriousViolations = async () => {
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      return results.violations
        .filter((violation) => violation.impact === "serious" || violation.impact === "critical")
        .map((violation) => ({
          id: violation.id,
          impact: violation.impact,
          help: violation.help,
          targets: violation.nodes.slice(0, 4).map((node) => node.target.join(" ")),
        }));
    };
    for (const [route, ready] of [
      ["/#/home", ".home-hero"],
      ["/#/builder", "#start-nation"],
      ["/#/settings", "#delete-all-data"],
    ] as const) {
      await page.goto(route);
      await expect(page.locator(ready)).toBeVisible();
      expect(await seriousViolations(), route).toEqual([]);
    }
  });
});
