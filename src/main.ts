import "./styles/main.css";
import "./styles/print.css";

import { registerSW } from "virtual:pwa-register";
import { currentRoute } from "./app/router";
import { showUpdateNotice } from "./app/update-notice";
import {
  applySettingsToDocument,
  dismissFlash,
  initStore,
  setFlash,
  startNationFromCode,
  store,
} from "./app/store";
import type { AppRoute } from "./ui/shell";
import { renderBuilder } from "./ui/builder";
import { renderCards } from "./ui/cards-view";
import { renderClassCharter } from "./ui/class-charter";
import { renderClassMode } from "./ui/class-mode";
import { renderCompare } from "./ui/compare-view";
import { renderEpisode } from "./ui/episode-view";
import { renderHome } from "./ui/home";
import { renderLessonKit } from "./ui/lesson-kit";
import { renderMeetingCard } from "./ui/meeting-card";
import { renderResult } from "./ui/result-view";
import { renderSettings } from "./ui/settings";
import { renderTeacher } from "./ui/teacher";
import { renderWorksheet } from "./ui/worksheet";

const PAGE_TITLES: Record<AppRoute, string> = {
  home: "홈",
  builder: "헌법 만들기",
  episode: "30일 시뮬레이션",
  result: "30일 결과",
  compare: "헌법 비교",
  cards: "조항 카드 인쇄",
  settings: "설정",
  meeting: "모둠 회의 기록 카드",
  teacher: "교사용 조항 편집",
  "class-mode": "수업 진행 모드",
  worksheet: "모둠 비교 워크시트",
  "class-charter": "우리 반 헌법 활동지",
  "lesson-kit": "수업안·평가 루브릭",
};

const appRoot = document.getElementById("app");
if (!appRoot) throw new Error("앱 루트를 찾지 못했어요.");
const app: HTMLElement = appRoot;

initStore();

let hasRenderedOnce = false;

function renderRoute(route: AppRoute, options: { focus?: boolean; flash?: string | null } = {}): void {
  const flash = options.flash ?? store.flash;
  if (flash) dismissFlash();
  const pageOptions = { flash };
  switch (route) {
    case "home":
      renderHome(app, pageOptions);
      break;
    case "builder":
      renderBuilder(app, pageOptions);
      break;
    case "episode":
      renderEpisode(app, pageOptions);
      break;
    case "result":
      renderResult(app, pageOptions);
      break;
    case "compare":
      renderCompare(app, pageOptions);
      break;
    case "cards":
      renderCards(app, pageOptions);
      break;
    case "settings":
      renderSettings(app, pageOptions);
      break;
    case "meeting":
      renderMeetingCard(app, pageOptions);
      break;
    case "teacher":
      renderTeacher(app, pageOptions);
      break;
    case "class-mode":
      renderClassMode(app, pageOptions);
      break;
    case "worksheet":
      renderWorksheet(app, pageOptions);
      break;
    case "class-charter":
      renderClassCharter(app, pageOptions);
      break;
    case "lesson-kit":
      renderLessonKit(app, pageOptions);
      break;
  }
  document.title = `${PAGE_TITLES[route]} · 마이크로 국가 헌법 놀이터`;
  if (options.focus ?? hasRenderedOnce) {
    // 라우트가 바뀌면 새 화면의 제목으로 포커스를 옮겨 스크린리더 사용자가 변화를 바로 알게 한다.
    const heading = app.querySelector<HTMLElement>("#main-content h1");
    if (heading) {
      heading.setAttribute("tabindex", "-1");
      heading.focus({ preventScroll: true });
    }
    window.scrollTo(0, 0);
  }
  hasRenderedOnce = true;
}

function handleLocation(options: { initial?: boolean } = {}): void {
  const hash = location.hash;
  // 건너뛰기 링크 해시가 직접 열린 경우에도 빈 화면이 되지 않도록 홈으로 되돌린다.
  if (hash === "#main-content") {
    history.replaceState(null, "", "#/home");
    if (!hasRenderedOnce) renderRoute("home", { focus: false });
    else document.getElementById("main-content")?.focus({ preventScroll: true });
    return;
  }
  if (hash.startsWith("#n=")) {
    const result = startNationFromCode(hash);
    if (result.ok) {
      history.replaceState(null, "", "#/episode");
      setFlash("공유받은 헌법으로 새 나라를 시작했어요. 같은 시드·같은 헌법이면 같은 결과가 나와요.");
      renderRoute("episode", { focus: true });
    } else {
      history.replaceState(null, "", "#/home");
      setFlash("헌법 코드가 올바르지 않아요. 코드를 다시 확인해 주세요.");
      renderRoute("home", { focus: true });
    }
    return;
  }
  if (!hash || hash === "#" || hash === "#/") {
    history.replaceState(null, "", "#/home");
  }
  const route = currentRoute();
  renderRoute(route, { focus: options.initial ? false : true });
}

window.addEventListener("hashchange", () => handleLocation());

// 건너뛰기 링크는 해시 라우터를 바꾸지 않고 본문으로 포커스만 옮긴다.
// (링크는 #app 바깥에 있으므로 화면을 다시 그릴 때마다 새로 붙이지 않고 여기서 한 번만 연결한다.)
document.querySelector<HTMLAnchorElement>(".skip-link")?.addEventListener("click", (event) => {
  event.preventDefault();
  const main = document.getElementById("main-content");
  if (main) {
    main.focus({ preventScroll: true });
    main.scrollIntoView({ block: "start" });
  }
});

if (typeof window.matchMedia === "function") {
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const onThemeChange = () => {
    if (store.settings.theme === "system") applySettingsToDocument();
  };
  if (typeof media.addEventListener === "function") {
    media.addEventListener("change", onThemeChange);
  }
}

handleLocation({ initial: true });

// 서비스 워커: 첫 방문 뒤 오프라인에서도 전체 흐름이 동작하도록 빌드 산출물을 미리 캐시한다.
// 새 버전이 준비되면 자동으로 덮어쓰지 않고 배너로 알려 사용자가 새로고침하게 한다.
try {
  let updateSW: ((reloadPage?: boolean) => Promise<void>) | undefined;
  updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      showUpdateNotice(() => updateSW?.(true) ?? Promise.resolve());
    },
  });
} catch {
  // 서비스 워커를 지원하지 않는 브라우저에서도 앱은 그대로 동작한다.
}
