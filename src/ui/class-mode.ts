import { qs, qsa } from "../app/dom";
import { store, updateLessonProgress } from "../app/store";
import { GROUP_ROLES } from "../data/guide";
import { L } from "../i18n";
import type { LessonProgress } from "../domain/types";
import { renderShell } from "./shell";

const TOTAL_SECONDS = 40 * 60;
const STEP_SECONDS = 10 * 60;

interface LessonStepView {
  title: string;
  titleEn: string;
  detail: string;
  detailEn: string;
  href: () => string;
  linkLabel: string;
  linkLabelEn: string;
  external?: boolean;
}

function lessonSteps(): LessonStepView[] {
  const stateHref = () => {
    if (store.state?.completed) return "#/result";
    if (store.state) return "#/episode";
    return "#/builder";
  };
  return [
    {
      title: "헌법 5조 설계",
      titleEn: "Design the 5 articles",
      detail: "권리 2개, 의사결정 1개, 예산 12칸, 책임·의무 1개를 고르고 예상 메모를 적어요.",
      detailEn: "Choose 2 rights, 1 decision rule, 12 budget blocks, and 1 responsibility—then write a prediction.",
      href: () => "#/builder",
      linkLabel: "헌법 빌더 열기",
      linkLabelEn: "Open builder",
    },
    {
      title: "30일 시뮬레이션",
      titleEn: "Run the 30 days",
      detail: "6개 에피소드의 사건·설명·반응·지표 변화를 읽고 ‘왜 이렇게 됐나요?’를 확인해요.",
      detailEn: "Read each episode's event, explanation, reactions, and changes—then open “Why did this happen?”.",
      href: stateHref,
      linkLabel: "시뮬레이션 이어서 하기",
      linkLabelEn: "Continue simulation",
    },
    {
      title: "코드 교환·비교",
      titleEn: "Share & compare",
      detail: "모둠 코드를 서로 바꿔 같은 시드에서 결과를 비교하고, 세 번째 헌법도 넣어 봐요.",
      detailEn: "Swap group codes, compare results on the same seed, and add a third constitution.",
      href: () => "#/compare",
      linkLabel: "헌법 비교 열기",
      linkLabelEn: "Open compare",
    },
    {
      title: "토론·성찰",
      titleEn: "Discuss & reflect",
      detail: "성찰 질문에 답하고 ‘우리 헌법에서 바꾸고 싶은 한 조항’을 근거와 함께 발표해요.",
      detailEn: "Answer the reflection questions and present one clause you would change, with reasons.",
      href: () => "#/result",
      linkLabel: "결과·성찰 보기",
      linkLabelEn: "Open results & reflection",
    },
  ];
}

function formatTime(totalSeconds: number): string {
  const safe = Math.max(0, Math.min(TOTAL_SECONDS, Math.floor(totalSeconds)));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function elapsedText(seconds: number): string {
  const step = Math.min(3, Math.floor(seconds / STEP_SECONDS));
  return L(`${step + 1}단계 진행 중`, `Step ${step + 1} in progress`);
}

let activeCleanup: (() => void) | null = null;

export function renderClassMode(app: HTMLElement, options: { flash?: string | null } = {}): void {
  activeCleanup?.();
  activeCleanup = null;
  const progress = store.lesson;
  const steps = lessonSteps();
  const stepIndex = Math.min(3, Math.floor(progress.elapsed / STEP_SECONDS));
  const done = new Set(progress.done);
  const elapsed = formatTime(progress.elapsed);
  const totalDone = progress.done.length;

  const mainHtml = `
    <div class="container class-mode-page">
      <div class="page-top">
        <a class="back-link" href="#/home"><span aria-hidden="true">←</span> ${L("홈", "Home")}</a>
        <div class="page-top-text">
          <p class="kicker">${L("40분 수업 진행 도우미 · 이 기기에서만 동작", "40-minute lesson helper · runs on this device only")}</p>
          <h1>${L("수업 진행 모드", "Class mode")}</h1>
          <p class="page-lead">${L("40분 타이머를 켜고 설계 10분 → 시뮬레이션 10분 → 비교 10분 → 토론 10분을 따라가요. 모둠 역할 이름과 단계 완료 표시는 이 기기에 저장돼요.", "Start the 40-minute timer and follow Design 10 → Simulate 10 → Compare 10 → Discuss 10. Group roles and step checkmarks are saved on this device.")}</p>
        </div>
      </div>

      <div class="class-mode-layout">
        <section class="panel timer-panel" aria-labelledby="timer-title">
          <div class="panel-head-row">
            <h2 id="timer-title">${L("40분 타이머", "40-minute timer")}</h2>
            <span class="panel-note">${L("10분씩 4단계", "4 steps × 10 minutes")}</span>
          </div>
          <p class="timer-display" id="timer-display" aria-live="off">${elapsed}</p>
          <progress id="timer-progress" class="timer-progress" max="${TOTAL_SECONDS}" value="${Math.min(TOTAL_SECONDS, Math.floor(progress.elapsed))}">${Math.floor(progress.elapsed)} / ${TOTAL_SECONDS}</progress>
          <p class="timer-step" id="timer-step" aria-live="polite">${elapsedText(progress.elapsed)}</p>
          <div class="timer-controls">
            <button type="button" class="btn btn-primary btn-large" id="timer-toggle">${progress.running ? L("일시정지", "Pause") : L("타이머 시작", "Start timer")}</button>
            <button type="button" class="btn btn-secondary" id="timer-reset">${L("처음부터", "Reset")}</button>
          </div>
          <p class="side-note">${L("타이머는 화면을 새로고침해도 계속 이어져요. 40분이 지나면 자동으로 멈춰요.", "The timer keeps running across reloads and stops automatically at 40 minutes.")}</p>
        </section>

        <section class="panel lesson-plan-panel" aria-labelledby="lesson-steps-title">
          <div class="panel-head-row">
            <h2 id="lesson-steps-title">${L("수업 4단계", "Four lesson steps")}</h2>
            <span class="count-badge">${L(`${totalDone}/4 완료`, `${totalDone}/4 done`)}</span>
          </div>
          <ol class="lesson-mode-steps">
            ${steps
              .map(
                (step, index) => `
                <li class="lesson-mode-step${index === stepIndex ? " is-current" : ""}${done.has(index) ? " is-done" : ""}" data-step="${index}">
                  <div class="lesson-mode-step-head">
                    <span class="lesson-step-time">${String(index * 10).padStart(2, "0")}~${String((index + 1) * 10).padStart(2, "0")}${L("분", " min")}</span>
                    <label class="lesson-done-toggle" for="lesson-done-${index}">
                      <input type="checkbox" id="lesson-done-${index}" data-step-done="${index}"${done.has(index) ? " checked" : ""} />
                      <span>${L("완료", "Done")}</span>
                    </label>
                  </div>
                  <h3>${index === stepIndex ? `<span class="current-dot" aria-hidden="true">▶</span> ` : ""}${L(step.title, step.titleEn)}${index === stepIndex ? ` <span class="current-badge">${L("지금", "Now")}</span>` : ""}</h3>
                  <p>${L(step.detail, step.detailEn)}</p>
                  <div class="lesson-step-actions">
                    <a class="btn btn-small btn-secondary" href="${step.href()}">${L(step.linkLabel, step.linkLabelEn)}</a>
                    <button type="button" class="btn btn-small btn-ghost" data-action="open-guide">${L("수업 가이드", "Lesson guide")}</button>
                  </div>
                </li>`,
              )
              .join("")}
          </ol>
        </section>

        <section class="panel roles-panel" aria-labelledby="lesson-roles-title">
          <div class="panel-head-row">
            <h2 id="lesson-roles-title">${L("모둠 역할 이름", "Group role names")}</h2>
            <span class="panel-note">${L("선택 · 이 기기에만 저장", "Optional · saved on this device")}</span>
          </div>
          <div class="lesson-roles-grid">
            ${GROUP_ROLES.map(
              (role, index) => `
                <div class="field">
                  <label for="lesson-role-${index}">${L(role.name, ["Constitution recorder", "Citizen advocate", "Budget watcher", "Discussion facilitator"][index])}</label>
                  <input id="lesson-role-${index}" class="input" type="text" maxlength="24" autocomplete="off" placeholder="${L("이름 (선택)", "Name (optional)")}" data-lesson-role="${index}" value="${progress.roles[index] ?? ""}" />
                  <p class="field-help">${L(role.question, ["What was our main reason for choosing this clause?", "Who gains most and who worries most under this clause?", "In which event did the budget fall short?", "What can we learn from another group's constitution?"][index])}</p>
                </div>`,
            ).join("")}
          </div>
          <p class="side-note">${L("역할 이름은 발표할 때 부르기 편하게 적어 두는 칸이에요. 비워 두어도 괜찮아요.", "Use these fields for names you want to call during presentations. Leaving them blank is fine.")}</p>
        </section>
      </div>

      <div class="class-mode-links">
        <a class="btn btn-secondary" href="#/worksheet">${L("모둠 비교 워크시트", "Group comparison worksheet")}</a>
        <a class="btn btn-secondary" href="#/lesson-kit">${L("수업안·루브릭 인쇄", "Lesson plan & rubric")}</a>
        <a class="btn btn-secondary" href="#/class-charter">${L("우리 반 헌법 활동지", "Class charter worksheet")}</a>
      </div>
    </div>
  `;

  renderShell(app, { route: "class-mode", mainHtml, flash: options.flash ?? null });
  bindClassMode(app);
}

function bindClassMode(app: HTMLElement): void {
  const display = qs<HTMLElement>(app, "#timer-display");
  const bar = qs<HTMLProgressElement>(app, "#timer-progress");
  const stepLabel = qs<HTMLElement>(app, "#timer-step");
  const toggle = qs<HTMLButtonElement>(app, "#timer-toggle");

  let running = store.lesson.running;
  let baseElapsed = store.lesson.elapsed;
  let startedAt = store.lesson.startedAt ?? Date.now();

  const currentElapsed = () =>
    Math.min(TOTAL_SECONDS, baseElapsed + (running ? Math.max(0, Math.floor((Date.now() - startedAt) / 1000)) : 0));

  const paint = () => {
    const elapsed = currentElapsed();
    display.textContent = formatTime(elapsed);
    bar.value = elapsed;
    stepLabel.textContent = elapsedText(elapsed);
    const current = Math.min(3, Math.floor(elapsed / STEP_SECONDS));
    qsa<HTMLElement>(app, ".lesson-mode-step").forEach((element) => {
      element.classList.toggle("is-current", Number(element.dataset.step) === current);
    });
  };

  const persist = () => {
    updateLessonProgress({
      elapsed: currentElapsed(),
      running,
      startedAt: running ? startedAt : null,
    });
  };

  const stopAtEnd = () => {
    if (currentElapsed() < TOTAL_SECONDS) return false;
    baseElapsed = TOTAL_SECONDS;
    running = false;
    persist();
    toggle.textContent = L("다시 시작", "Restart");
    paint();
    return true;
  };

  const timer = window.setInterval(() => {
    if (!running) return;
    if (stopAtEnd()) return;
    paint();
  }, 500);

  const onHashChange = () => cleanup();
  const cleanup = () => {
    window.clearInterval(timer);
    window.removeEventListener("hashchange", onHashChange);
    persist();
    if (activeCleanup === cleanup) activeCleanup = null;
  };
  window.addEventListener("hashchange", onHashChange);
  activeCleanup = cleanup;

  toggle.addEventListener("click", () => {
    if (running) {
      baseElapsed = currentElapsed();
      running = false;
      persist();
      toggle.textContent = L("타이머 시작", "Start timer");
      paint();
      return;
    }
    if (baseElapsed >= TOTAL_SECONDS) baseElapsed = 0;
    startedAt = Date.now();
    running = true;
    persist();
    toggle.textContent = L("일시정지", "Pause");
    paint();
  });

  qs<HTMLButtonElement>(app, "#timer-reset").addEventListener("click", () => {
    baseElapsed = 0;
    running = false;
    persist();
    toggle.textContent = L("타이머 시작", "Start timer");
    paint();
    // 현재 단계 표시를 다시 그리기 위해 페이지를 갱신한다.
    cleanup();
    renderClassMode(app);
  });

  qsa<HTMLInputElement>(app, "[data-step-done]").forEach((input) => {
    input.addEventListener("change", () => {
      const step = Number(input.dataset.stepDone);
      const next = new Set(store.lesson.done);
      if (input.checked) next.add(step);
      else next.delete(step);
      cleanup();
      updateLessonProgress({ done: [...next] });
      renderClassMode(app);
    });
  });

  qsa<HTMLInputElement>(app, "[data-lesson-role]").forEach((input) => {
    input.addEventListener("input", () => {
      const index = Number(input.dataset.lessonRole);
      const roles = [...store.lesson.roles] as LessonProgress["roles"];
      roles[index] = input.value;
      updateLessonProgress({ roles });
    });
  });

  paint();
}
