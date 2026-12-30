import { esc, qsa } from "../app/dom";
import { openGuideDialog } from "./guide";

export type AppRoute =
  | "home"
  | "builder"
  | "episode"
  | "result"
  | "compare"
  | "cards"
  | "settings"
  | "meeting"
  | "teacher"
  | "class-mode"
  | "worksheet"
  | "class-charter"
  | "lesson-kit";

export interface ShellOptions {
  route: AppRoute;
  mainHtml: string;
  flash?: string | null;
  printSheet?: string;
  bodyClass?: string;
}

const NAV_ITEMS: { route: AppRoute; href: string; label: string; action?: string }[] = [
  { route: "cards", href: "#/cards", label: "조항 카드" },
  { route: "home", href: "#/home", label: "수업 가이드", action: "guide" },
  { route: "settings", href: "#/settings", label: "설정" },
];

function navItem(item: (typeof NAV_ITEMS)[number], route: AppRoute): string {
  const current = item.route === route && !item.action ? ' aria-current="page"' : "";
  if (item.action === "guide") {
    return `<button type="button" class="nav-link" data-action="open-guide">${esc(item.label)}</button>`;
  }
  return `<a class="nav-link" href="${item.href}"${current}>${esc(item.label)}</a>`;
}

/**
 * 모든 화면의 공통 껍데기. 화면 본문은 .screen-only 안에, 인쇄 전용 내용은 .print-sheet에 둔다.
 */
export function renderShell(app: HTMLElement, options: ShellOptions): void {
  const { route, mainHtml, printSheet, bodyClass } = options;
  app.innerHTML = `
    <div class="screen-only ${bodyClass ?? ""}">
      <header class="site-header" role="banner">
        <div class="container header-inner">
          <a class="brand" href="#/home" aria-label="마이크로 국가 헌법 놀이터 홈">
            <span class="brand-mark" aria-hidden="true">MN</span>
            <span class="brand-text">
              <span class="brand-name">마이크로 국가 헌법 놀이터</span>
              <span class="brand-sub">MINI NATION</span>
            </span>
          </a>
          <nav class="site-nav" aria-label="주요 메뉴">
            ${NAV_ITEMS.map((item) => navItem(item, route)).join("")}
          </nav>
        </div>
      </header>
      ${
        options.flash
          ? `<div class="container"><div class="flash-banner" role="status">${esc(options.flash)}</div></div>`
          : ""
      }
      <main id="main-content" tabindex="-1" class="site-main">
        ${mainHtml}
      </main>
      <footer class="site-footer">
        <div class="container footer-inner">
          <p class="footer-disclaimer">가상의 나라·시민을 다루는 시민교육 시뮬레이션 · 현실 정치·국가를 평가하지 않습니다</p>
          <p class="footer-meta">서버·계정·광고 없음 · 나라 이름과 성찰은 이 기기에만 저장됩니다.</p>
        </div>
      </footer>
    </div>
    ${printSheet ? `<div class="print-sheet">${printSheet}</div>` : ""}
  `;

  // 수업 가이드를 여는 모든 버튼(헤더·홈·빈 비교 화면)을 여기서 한 번만 연결한다.
  qsa<HTMLElement>(app, '[data-action="open-guide"]').forEach((button) => {
    button.addEventListener("click", () => {
      void openGuideDialog();
    });
  });
}
