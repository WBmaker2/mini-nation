import { openDialog } from "../app/dialog";
import { L } from "../i18n";
import { esc, formatDate, formatDateTime, qs, qsa } from "../app/dom";
import { navigate } from "../app/router";
import {
  newSeedForDraft,
  prepareBuilderFromHome,
  hydrateRun,
  removeSavedRun,
  store,
  updateDraft,
} from "../app/store";
import { showToast } from "../app/toast";
import { EPISODE_META, EPISODE_NUMBERS, METRIC_LABELS, episodeTheme } from "../data/labels";
import { SCENARIOS, SCENARIO_BY_ID } from "../data/scenarios";
import { createCitizens } from "../domain/citizens";
import type { RunSummary } from "../domain/types";
import { METRIC_KEYS } from "../domain/types";
import { saveState } from "../storage/local";
import { citizenPreviewCard } from "./citizen-card";
import { renderShell } from "./shell";

function progressLabel(completed: boolean, results: number): string {
  return completed ? "이어서 하기 · 30일 결과 보기" : `이어서 하기 · ${results}/6 에피소드`;
}

function runItem(run: RunSummary): string {
  return `
    <li class="run-item">
      <div class="run-main">
        <p class="run-title">
          <strong>${esc(run.nationName || "작은 나라")}</strong>
          <span class="run-meta">${formatDate(run.date)} · 시드 ${run.seed}</span>
        </p>
        <ul class="run-metrics" aria-label="최종 지표">
          ${METRIC_KEYS.map(
            (metric) =>
              `<li class="run-metric metric-${metric}"><span>${METRIC_LABELS[metric]}</span><strong>${run.indicators[metric]}</strong></li>`,
          ).join("")}
        </ul>
        <p class="run-scene">${esc(run.topScene)}</p>
      </div>
      <div class="run-actions">
        <button type="button" class="btn btn-small btn-secondary" data-view-run="${esc(run.id)}" aria-label="${esc(run.nationName || "작은 나라")} 결과 보기">결과 보기</button>
        <button type="button" class="btn btn-small btn-ghost" data-delete-run="${esc(run.id)}" aria-label="${esc(run.nationName || "작은 나라")} 기록 삭제">삭제</button>
      </div>
    </li>
  `;
}

export function renderHome(app: HTMLElement, options: { flash?: string | null } = {}): void {
  const draft = store.draft;
  const state = store.state;
  const citizens = createCitizens(draft.seed);

  const mainHtml = `
    <div class="container home-page">
      <section class="home-hero" aria-labelledby="home-title">
        <div class="hero-copy">
          <p class="kicker">헌법 5조로 만드는 30일 · 초등 5학년~고등학생</p>
          <h1 id="home-title" class="hero-title">정답 헌법은 없어요.<br /><span class="text-accent">같은 시민, 다른 헌법.</span></h1>
          <p class="hero-lead">6명의 가상 시민이 사는 작은 나라의 헌법을 카드 5조로 만들어 보세요. 30일 동안 여섯 가지 사건을 겪으며 시민의 삶이 어떻게 달라지는지 비교합니다.</p>
          <ul class="hero-points">
            <li><strong>설계</strong> 권리 2 · 의사결정 1 · 예산 12칸 · 책임 1</li>
            <li><strong>관찰</strong> 자유 · 평등 · 안정 · 참여, 그리고 시민 6명의 필요</li>
            <li><strong>비교</strong> 같은 시드에서 다른 헌법과 나란히</li>
          </ul>
        </div>
        <aside class="hero-ledger" aria-label="30일 레일">
          <div class="hero-day"><span class="hero-day-num">30</span><span class="hero-day-unit">일</span></div>
          <p class="hero-ledger-caption">5일씩 6개 에피소드</p>
          <ol class="day-rail">
            ${EPISODE_NUMBERS.map(
              (episode) => `
                <li class="day-rail-item">
                  <span class="day-rail-num">${String(episode).padStart(2, "0")}</span>
                  <span class="day-rail-text"><strong>${esc(episodeTheme(draft.scenarioId, episode))}</strong><span>${esc(EPISODE_META[episode].days)}</span></span>
                </li>`,
            ).join("")}
          </ol>
          <p class="hero-ledger-note">같은 시드 · 같은 사건 · 다른 결과</p>
        </aside>
      </section>

      <div class="home-grid">
        <section class="panel setup-panel" aria-labelledby="setup-title">
          <div class="section-heading">
            <p class="section-index">01</p>
            <div>
              <h2 id="setup-title">새 나라 준비</h2>
              <p>시드와 나라 이름을 정한 뒤 헌법을 설계해요.</p>
            </div>
          </div>
          <form id="home-setup-form" novalidate>
            <div class="field-row field-row-seed">
              <div class="field">
                <label for="seed-input">시드 <span class="label-note">0~999999</span></label>
                <input id="seed-input" name="seed" class="input input-seed" type="text" inputmode="numeric" autocomplete="off" maxlength="6" value="${esc(draft.seed)}" aria-describedby="seed-help seed-error" />
              </div>
              <button type="button" class="btn btn-secondary seed-random" id="random-seed">새 시드 뽑기</button>
            </div>
            <p class="field-help" id="seed-help">같은 시드면 같은 시민과 같은 사건이 시작돼요.</p>
            <p class="field-error" id="seed-error" role="alert" hidden></p>

            <div class="field">
              <label for="nation-name">나라 이름 <span class="label-note">선택 · 최대 12자</span></label>
              <input id="nation-name" name="nationName" class="input" type="text" autocomplete="off" maxlength="12" placeholder="작은 나라" value="${esc(draft.nationName)}" />
            </div>
            <div class="field">
              <label for="preamble">한 줄 서문 <span class="label-note">선택 · 최대 60자</span></label>
              <input id="preamble" name="preamble" class="input" type="text" autocomplete="off" maxlength="60" placeholder="예: 서로의 사정을 듣는 나라" value="${esc(draft.preamble)}" />
            </div>
            <div class="field">
              <label for="home-scenario">시나리오 팩</label>
              <select id="home-scenario" name="scenarioId" class="input select">
                ${SCENARIOS.map((scenario) => `<option value="${scenario.id}"${draft.scenarioId === scenario.id ? " selected" : ""}>${esc(scenario.title)}</option>`).join("")}
              </select>
              <p class="field-help" id="home-scenario-help">${esc(SCENARIO_BY_ID[draft.scenarioId].description)}</p>
            </div>
            <p class="field-help">이름과 서문은 이 기기에만 저장되고, 공유 코드에는 조항·예산·시드·시나리오만 담겨요.</p>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary btn-large btn-pulse" id="start-building">새 나라 만들기 <span aria-hidden="true">→</span></button>
              ${draft.rights.length > 0 || draft.decision || draft.duty ? `<a class="btn btn-secondary" href="#/builder">작성 중인 헌법 이어서 설계</a>` : ""}
            </div>
          </form>
        </section>

        <div class="home-side">
          ${
            state
              ? `
            <section class="panel resume-panel" aria-labelledby="resume-title">
              <div class="section-heading section-heading-tight">
                <p class="section-index">${state.completed ? "완료" : "진행 중"}</p>
                <div>
                  <h2 id="resume-title">${esc(state.nationName || "작은 나라")}</h2>
                  <p>시드 ${state.seed} · ${state.completed ? "30일을 모두 지났어요." : `${state.results.length}/6 에피소드를 마쳤어요.`}</p>
                </div>
              </div>
              <a class="btn btn-primary btn-block" href="${state.completed ? "#/result" : "#/episode"}" id="continue-nation">${progressLabel(state.completed, state.results.length)}</a>
            </section>`
              : `
            <section class="panel resume-panel resume-empty" aria-labelledby="resume-empty-title">
              <h2 id="resume-empty-title">아직 진행 중인 나라가 없어요</h2>
              <p>왼쪽에서 시드를 정하고 첫 헌법을 만들어 보세요. 40분 수업 흐름은 수업 가이드에서 볼 수 있어요.</p>
              <button type="button" class="btn btn-secondary" data-action="open-guide">수업 가이드 보기</button>
            </section>`
          }

          <section class="panel runs-panel" aria-labelledby="runs-title">
            <div class="panel-head-row">
              <h2 id="runs-title">지난 나라 <span class="count-badge">${store.runs.length}/5</span></h2>
              <span class="panel-note">최신 5개까지 이 기기에 저장</span>
            </div>
            ${
              store.runs.length === 0
                ? `<p class="empty-note">아직 완료한 나라가 없어요. 헌법을 만들고 30일을 지나면 여기에 기록이 남아요.</p>`
                : `<ul class="run-list">${store.runs.map(runItem).join("")}</ul>`
            }
          </section>
        </div>
      </div>

      <section class="citizens-section" aria-labelledby="citizens-title">
        <div class="section-heading">
          <p class="section-index">02</p>
          <div>
            <h2 id="citizens-title">시드 ${esc(draft.seed)}의 시민 6명</h2>
            <p>이름·하는 일·필요 3개·걱정은 고정되어 있고, 초기 상태와 기질은 시드에 따라 달라져요.</p>
          </div>
        </div>
        <div class="citizen-grid" id="citizen-preview">
          ${citizens.map(citizenPreviewCard).join("")}
        </div>
      </section>

      <section class="home-entries" aria-label="수업 자료">
        <article class="entry-card">
          <p class="section-index">수업</p>
          <h2>40분 수업 가이드</h2>
          <p>헌법 설계 10분 → 시뮬레이션 10분 → 코드 교환·비교 10분 → 토론 10분. 토론 질문 6개와 모둠 역할 카드가 들어 있어요.</p>
          <button type="button" class="btn btn-secondary" data-action="open-guide">수업 가이드 열기</button>
        </article>
        <article class="entry-card">
          <p class="section-index">인쇄</p>
          <h2>조항 카드 21장</h2>
          <p>기본 16장과 확장 5장을 A4 한 장에 8장씩, 모두 3장으로 인쇄해 모둠 토론에 써요.</p>
          <a class="btn btn-secondary" href="#/cards">조항 카드 인쇄</a>
        </article>
        <article class="entry-card">
          <p class="section-index">모둠</p>
          <h2>모둠 회의 기록 카드</h2>
          <p>“왜 이 조항을 골랐나” 발표 메모와 역할 분담을 적어 A4 한 장으로 인쇄해요.</p>
          <a class="btn btn-secondary" href="#/meeting-card">회의 기록 카드 만들기</a>
        </article>
      </section>

      <section class="home-tools-strip" aria-labelledby="home-tools-title">
        <div class="panel-head-row">
          <h2 id="home-tools-title">${L("수업에 바로 쓰는 도구", "Ready-to-use classroom tools")}</h2>
          <span class="panel-note">${L("서버 없이 이 기기에서 동작", "Runs on this device without a server")}</span>
        </div>
        <div class="home-tools-grid">
          <a class="home-tool-card" href="#/class-mode">
            <span class="home-tool-index">01</span>
            <strong>${L("수업 진행 모드", "Class mode")}</strong>
            <span>${L("40분 타이머 · 4단계 체크 · 모둠 역할", "40-minute timer · 4-step checklist · group roles")}</span>
          </a>
          <a class="home-tool-card" href="#/worksheet">
            <span class="home-tool-index">02</span>
            <strong>${L("모둠 비교 워크시트", "Group comparison worksheet")}</strong>
            <span>${L("두 헌법 비교표 + 토론 질문 A4 2장", "Two-constitution tables + discussion questions, 2 A4 pages")}</span>
          </a>
          <a class="home-tool-card" href="#/class-charter">
            <span class="home-tool-index">03</span>
            <strong>${L("우리 반 헌법 활동지", "Our class constitution")}</strong>
            <span>${L("가상 헌법을 우리 반 약속으로, A4 1장", "Turn the imaginary constitution into class promises, 1 A4 page")}</span>
          </a>
          <a class="home-tool-card" href="#/lesson-kit">
            <span class="home-tool-index">04</span>
            <strong>${L("수업안·평가 루브릭", "Lesson plan & rubric")}</strong>
            <span>${L("40분 수업안 · 토론 질문 · 4기준 루브릭", "40-minute plan · discussion questions · 4-criteria rubric")}</span>
          </a>
        </div>
      </section>
    </div>
  `;

  renderShell(app, { route: "home", mainHtml, flash: options.flash ?? null });
  bindHome(app);
}

function bindHome(app: HTMLElement): void {
  const seedInput = qs<HTMLInputElement>(app, "#seed-input");
  const seedError = qs<HTMLElement>(app, "#seed-error");
  const nameInput = qs<HTMLInputElement>(app, "#nation-name");
  const preambleInput = qs<HTMLInputElement>(app, "#preamble");

  nameInput.addEventListener("input", () => {
    updateDraft({ nationName: nameInput.value });
  });
  preambleInput.addEventListener("input", () => {
    updateDraft({ preamble: preambleInput.value });
  });
  qs<HTMLSelectElement>(app, "#home-scenario").addEventListener("change", (event) => {
    const select = event.currentTarget as HTMLSelectElement;
    updateDraft({
      nationName: nameInput.value,
      preamble: preambleInput.value,
      scenarioId: select.value as typeof store.draft.scenarioId,
    });
    renderHome(app, {});
    const nextSelect = qs<HTMLSelectElement>(app, "#home-scenario");
    nextSelect.focus();
  });

  const showSeedError = (message: string) => {
    seedError.textContent = message;
    seedError.hidden = false;
    seedInput.setAttribute("aria-invalid", "true");
    seedInput.focus();
  };

  const clearSeedError = () => {
    seedError.hidden = true;
    seedError.textContent = "";
    seedInput.removeAttribute("aria-invalid");
  };

  seedInput.addEventListener("input", clearSeedError);

  const applySeedFromInput = (): boolean => {
    const raw = seedInput.value.trim();
    if (!/^\d{1,6}$/.test(raw) || Number(raw) > 999_999) {
      showSeedError("시드는 0부터 999999 사이의 숫자로 적어 주세요.");
      return false;
    }
    clearSeedError();
    updateDraft({ seed: Number(raw) });
    return true;
  };

  seedInput.addEventListener("change", () => {
    const before = store.draft.seed;
    updateDraft({ nationName: nameInput.value, preamble: preambleInput.value });
    if (!applySeedFromInput()) return;
    if (store.draft.seed !== before) {
      renderHome(app, {});
      qs<HTMLInputElement>(app, "#seed-input").focus();
      qs<HTMLInputElement>(app, "#seed-input").select();
    }
  });

  qs<HTMLButtonElement>(app, "#random-seed").addEventListener("click", () => {
    let seed = newSeedForDraft();
    if (seed === store.draft.seed) seed = (seed + 137) % 9000 + 1000;
    updateDraft({
      seed,
      nationName: nameInput.value,
      preamble: preambleInput.value,
    });
    renderHome(app, {});
    const nextSeed = qs<HTMLInputElement>(app, "#seed-input");
    nextSeed.focus();
    nextSeed.select();
  });

  qs<HTMLFormElement>(app, "#home-setup-form").addEventListener("submit", (event) => {
    event.preventDefault();
    updateDraft({ nationName: nameInput.value, preamble: preambleInput.value });
    if (!applySeedFromInput()) return;
    prepareBuilderFromHome();
    navigate("builder");
  });

  qsa<HTMLButtonElement>(app, "[data-view-run]").forEach((button) => {
    button.addEventListener("click", () => {
      const run = store.runs.find((entry) => entry.id === button.dataset.viewRun);
      if (run) void viewSavedRun(run);
    });
  });

  qsa<HTMLButtonElement>(app, "[data-delete-run]").forEach((button) => {
    button.addEventListener("click", () => {
      const run = store.runs.find((entry) => entry.id === button.dataset.deleteRun);
      if (run) void confirmDeleteRun(run);
    });
  });
}

async function viewSavedRun(run: RunSummary): Promise<void> {
  const open = () => {
    const restored = hydrateRun(run);
    if (!restored) {
      showToast("저장한 기록을 불러오지 못했어요.", "error");
      return;
    }
    store.state = restored;
    saveState(restored);
    navigate("result");
  };

  const current = store.state;
  if (current && !current.completed && current.runId !== run.id) {
    const choice = await openDialog({
      title: "저장한 나라를 열까요?",
      bodyHtml: `<p>아직 마치지 않은 <strong>${esc(current.nationName || "작은 나라")}</strong>(시드 ${current.seed})가 있어요. 저장한 나라를 열면 진행 중인 나라를 덮어써요. 완료한 나라는 지난 나라 기록에 남아 있어요.</p>`,
      actions: [
        { value: "cancel", label: "취소", kind: "secondary" },
        { value: "open", label: "저장한 나라 열기", kind: "primary" },
      ],
      initialFocus: "cancel",
    });
    if (choice !== "open") return;
  }
  open();
}

async function confirmDeleteRun(run: RunSummary): Promise<void> {
  const choice = await openDialog({
    title: "기록을 삭제할까요?",
    bodyHtml: `<p><strong>${esc(run.nationName || "작은 나라")}</strong>(${formatDateTime(run.date)}, 시드 ${run.seed}) 기록을 지난 나라 목록에서 삭제해요. 이 기기에서만 지워지고 되돌릴 수 없어요.</p>`,
    actions: [
      { value: "cancel", label: "취소", kind: "secondary" },
      { value: "delete", label: "기록 삭제", kind: "danger" },
    ],
    initialFocus: "cancel",
  });
  if (choice !== "delete") return;
  removeSavedRun(run.id);
  showToast("기록을 삭제했어요.", "success");
  renderHome(document.getElementById("app") as HTMLElement, {});
}
