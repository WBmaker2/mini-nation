import { copyText } from "../app/clipboard";
import { esc, qs, qsa } from "../app/dom";
import { navigate } from "../app/router";
import {
  completeCurrentNation,
  LIMITS,
  setFlash,
  setReflection,
  startDifferentConstitution,
  startFreshSeed,
  store,
} from "../app/store";
import { showToast } from "../app/toast";
import { METRIC_LABELS, METRIC_MARKS } from "../data/labels";
import { L } from "../i18n";
import { SCENARIO_BY_ID } from "../data/scenarios";
import { encodeConstitution } from "../domain/constitution";
import { buildEnding, clauseSummaryLines } from "../domain/ending";
import { createNation } from "../domain/simulator";
import type { EndingReport, NationState } from "../domain/types";
import { METRIC_KEYS } from "../domain/types";
import {
  indicatorHistoryTable,
  indicatorTiles,
  lineChart,
  needBars,
} from "./indicator-chart";
import { renderPrintSummary } from "./print-summary";
import { renderShell } from "./shell";

function resultContent(state: NationState, report: EndingReport, initial: NationState["indicators"]): string {
  const clauses = clauseSummaryLines(state);
  const answers = report.questions.map((_, index) => state.finalReflection[index]?.a ?? "");
  const episodeNotes = (state.episodeNotes ?? []).filter(
    (note) => note.satisfied || note.uneasy || note.note,
  );

  return `
    <div class="container result-page">
      <header class="result-hero">
        <div class="result-hero-copy">
          <p class="kicker">30일 결과 · 시드 ${state.seed} · ${esc(SCENARIO_BY_ID[state.scenario].title)}</p>
          <h1 class="result-title">30일 뒤,<br /><span class="text-accent">${esc(state.nationName || "작은 나라")}</span></h1>
          ${state.preamble ? `<p class="result-preamble">“${esc(state.preamble)}”</p>` : ""}
          <p class="result-lead">6개 에피소드를 지나왔어요. 점수 하나로 줄이지 않고, 네 가지 지표와 시민 6명의 삶을 함께 읽어요.</p>
        </div>
        <div class="result-stamp" aria-hidden="true">
          <span class="result-stamp-num">30</span>
          <span class="result-stamp-unit">일</span>
          <span class="result-stamp-caption">6 에피소드 · 6 시민</span>
        </div>
      </header>

      <section class="result-section" aria-labelledby="final-indicators-title">
        <div class="section-heading">
          <p class="section-index">지표</p>
          <div>
            <h2 id="final-indicators-title">30일 뒤 네 가지 지표</h2>
            <p>각 지표는 0~100 사이 숫자예요. 높고 낮음만 보지 말고, 아래 해석과 시민들의 필요를 함께 읽어 주세요.</p>
          </div>
        </div>
        ${indicatorTiles(state.indicators, { linkToResult: true })}
        <div class="interpretation-grid">
          ${METRIC_KEYS.map(
            (metric) => `
              <article class="interpretation-card metric-${metric}">
                <header class="interpretation-head">
                  <span class="metric-mark" aria-hidden="true">${METRIC_MARKS[metric]}</span>
                  <h3>${METRIC_LABELS[metric]} <span>${state.indicators[metric]}</span></h3>
                </header>
                <p>${esc(report.interpretations[metric])}</p>
              </article>`,
          ).join("")}
        </div>
      </section>

      <section class="panel clause-recap" aria-labelledby="clause-recap-title">
        <div class="panel-head-row">
          <h2 id="clause-recap-title">이 결과를 만든 우리 헌법 5조</h2>
          <a class="text-link" href="#/builder" id="edit-constitution-link">같은 시드로 다시 설계</a>
        </div>
        <ol class="clause-recap-list">
          ${clauses
            .map(
              (clause) => `
                <li>
                  <span class="article-no">${esc(clause.label)}</span>
                  <span>${esc(clause.text)}</span>
                </li>`,
            )
            .join("")}
        </ol>
      </section>

      <section class="result-section" aria-labelledby="chart-title">
        <div class="section-heading">
          <p class="section-index">변화</p>
          <div>
            <h2 id="chart-title">에피소드별 지표 변화</h2>
            <p>여섯 사건을 지나며 네 지표가 어떻게 움직였는지 선 그래프와 표로 함께 보여 줘요.</p>
          </div>
        </div>
        <div class="chart-layout">
          <div class="chart-card">
            ${lineChart(initial, report.history)}
          </div>
          <div class="chart-table-card">
            ${indicatorHistoryTable(initial, report.history)}
          </div>
        </div>
      </section>

      <section class="result-section" aria-labelledby="scenes-title">
        <div class="section-heading">
          <p class="section-index">장면</p>
          <div>
            <h2 id="scenes-title">우리 헌법이 만든 장면 3개</h2>
            <p>어느 조항이 어떤 사건의 결과를 만들었는지 골라 봤어요. 장면마다 연결된 조항을 함께 적었어요.</p>
          </div>
        </div>
        <div class="scene-grid">
          ${report.scenes
            .map(
              (scene) => `
                <article class="scene-card">
                  <div class="scene-card-top">
                    <span class="scene-episode">에피소드 ${scene.episode}</span>
                    <span class="scene-clause">${esc(scene.clause)}</span>
                  </div>
                  <h3>${esc(scene.title)}</h3>
                  <p>${esc(scene.line)}</p>
                </article>`,
            )
            .join("")}
        </div>
      </section>

      ${
        episodeNotes.length > 0
          ? `
      <section class="result-section" aria-labelledby="result-notes-title">
        <div class="section-heading">
          <p class="section-index">${L("메모", "Notes")}</p>
          <div>
            <h2 id="result-notes-title">${L("에피소드별 모둠 메모", "Episode-by-episode group notes")}</h2>
            <p>${L("에피소드 직후 적은 ‘가장 만족한 시민 / 가장 불편한 시민 / 한 줄 메모’를 모았어요.", "Collected from your quick notes after each episode: most satisfied, most uneasy, and a one-line thought.")}</p>
          </div>
        </div>
        <div class="table-scroll">
          <table class="data-table notes-table">
            <caption>${L("에피소드별 모둠 성찰 메모", "Group reflection notes by episode")}</caption>
            <thead><tr><th scope="col">${L("회", "Ep.")}</th><th scope="col">${L("사건", "Event")}</th><th scope="col">${L("가장 만족한 시민", "Most satisfied")}</th><th scope="col">${L("가장 불편한 시민", "Most uneasy")}</th><th scope="col">${L("한 줄 메모", "Note")}</th></tr></thead>
            <tbody>
              ${episodeNotes
                .map((note) => {
                  const result = report.history.find((entry) => entry.episode === note.episode);
                  return `<tr><th scope="row">${note.episode}</th><td>${esc(result?.eventTitle ?? "")}</td><td>${esc(note.satisfied || "—")}</td><td>${esc(note.uneasy || "—")}</td><td${note.note ? " data-i18n-skip" : ""}>${esc(note.note || "—")}</td></tr>`;
                })
                .join("")}
            </tbody>
          </table>
        </div>
      </section>`
          : ""
      }

      <section class="result-section" aria-labelledby="result-citizens-title">
        <div class="section-heading">
          <p class="section-index">시민</p>
          <div>
            <h2 id="result-citizens-title">시민 6명의 한 달</h2>
            <p>필요 3개의 처음 값과 30일 뒤 값을 막대로 비교했어요. 한 줄 소회와 헌법을 바라보는 눈도 함께 읽어 주세요.</p>
          </div>
        </div>
        <div class="result-citizen-grid">
          ${report.citizens
            .map(
              (citizen) => `
                <article class="result-citizen-card" aria-labelledby="ending-${citizen.id}-name">
                  <header class="result-citizen-head">
                    <h3 id="ending-${citizen.id}-name">${esc(citizen.name)}</h3>
                    <span class="citizen-role">${esc(citizen.role)}</span>
                  </header>
                  ${needBars(citizen.needs)}
                  <blockquote class="citizen-reflection">“${esc(citizen.reflection)}”</blockquote>
                  <p class="citizen-view"><strong>이 시민이 헌법에서 바라본 것</strong> ${esc(citizen.view)}</p>
                </article>`,
            )
            .join("")}
        </div>
      </section>

      <section class="result-section" aria-labelledby="balance-title">
        <div class="section-heading">
          <p class="section-index">균형</p>
          <div>
            <h2 id="balance-title">잘 작동한 점과 긴장이 생긴 점</h2>
            <p>어느 헌법에도 장점과 부담이 함께 있어요. 두 쪽을 나란히 읽어 보세요.</p>
          </div>
        </div>
        <div class="balance-grid">
          <article class="balance-card balance-good">
            <h3>잘 작동한 점</h3>
            <ol class="balance-list">
              ${report.strengths.map((line, index) => `<li><span class="balance-no">${String(index + 1).padStart(2, "0")}</span><p>${esc(line)}</p></li>`).join("")}
            </ol>
          </article>
          <article class="balance-card balance-tension">
            <h3>긴장이 생긴 점</h3>
            <ol class="balance-list">
              ${report.tensions.map((line, index) => `<li><span class="balance-no">${String(index + 1).padStart(2, "0")}</span><p>${esc(line)}</p></li>`).join("")}
            </ol>
          </article>
        </div>
      </section>

      <section class="panel reflection-panel" aria-labelledby="reflection-title">
        <div class="section-heading section-heading-tight">
          <p class="section-index">성찰</p>
          <div>
            <h2 id="reflection-title">헌법을 돌아보는 세 가지 질문</h2>
            <p>한 줄로 답해 보세요. 답은 이 기기에만 저장되고 공유 코드에는 담기지 않아요. 인쇄 요약에는 내 답이 들어가요.</p>
          </div>
        </div>
        <div class="reflection-list">
          ${report.questions
            .map(
              (question, index) => `
                <div class="field reflection-field">
                  <label for="reflection-${index}"><span class="reflection-no">${index + 1}</span> ${esc(question)}</label>
                  <input id="reflection-${index}" class="input" type="text" data-reflection="${index}" maxlength="${LIMITS.reflection}" autocomplete="off" placeholder="한 줄로 적어 보세요 (선택)" value="${esc(answers[index])}" />
                </div>`,
            )
            .join("")}
        </div>
        <p class="save-hint">입력하는 대로 이 기기에 자동 저장돼요.</p>
      </section>

      <section class="result-actions" aria-label="다음에 할 일">
        <div class="result-actions-main">
          <button type="button" class="btn btn-primary btn-large btn-pulse" id="go-compare">다른 헌법과 비교 <span aria-hidden="true">→</span></button>
          <button type="button" class="btn btn-secondary btn-large" id="save-print">A4 요약 인쇄</button>
          <button type="button" class="btn btn-secondary btn-large" id="result-copy-code">헌법 코드 복사</button>
        </div>
        <div class="result-actions-sub">
          <button type="button" class="btn btn-ghost" id="same-seed-again">같은 시드로 다른 헌법 만들기</button>
          <button type="button" class="btn btn-ghost" id="new-seed-start">새 시드로 시작</button>
          <a class="btn btn-ghost" href="#/meeting-card">모둠 회의 기록 카드</a>
        </div>
        <p class="result-actions-note">같은 시드로 다른 헌법을 만들면 시민 6명과 사건은 그대로, 헌법에 따른 결과만 달라져요.</p>
      </section>
    </div>
  `;
}

export function renderResult(app: HTMLElement, options: { flash?: string | null } = {}): void {
  if (!store.state) {
    setFlash("먼저 헌법을 만들고 30일을 보내 주세요.");
    navigate("home", { replace: true });
    return;
  }
  if (store.state.results.length < 6) {
    setFlash("아직 30일이 끝나지 않았어요. 이어서 진행할게요.");
    navigate("episode", { replace: true });
    return;
  }
  if (!store.state.completed) {
    completeCurrentNation();
  }
  const state = store.state;
  if (!state) return;
  const report = buildEnding(state);
  const initial = createNation(state.seed, state.constitution).indicators;
  const code = encodeConstitution(state.constitution);

  renderShell(app, {
    route: "result",
    mainHtml: resultContent(state, report, initial),
    flash: options.flash ?? null,
    printSheet: renderPrintSummary(state, report),
  });

  qsa<HTMLInputElement>(app, "[data-reflection]").forEach((input) => {
    input.addEventListener("input", () => {
      setReflection(Number(input.dataset.reflection), input.value);
      // 인쇄용 시트는 화면과 별도로 렌더되므로, 성찰 답이 바뀌면 인쇄 시트도 바로 갱신한다.
      const latest = store.state;
      const printSheet = app.querySelector<HTMLElement>(".print-sheet");
      if (latest && printSheet) {
        printSheet.innerHTML = renderPrintSummary(latest, buildEnding(latest));
      }
    });
  });

  qs<HTMLButtonElement>(app, "#go-compare").addEventListener("click", () => {
    store.compareBase = state;
    store.compareBaseLabel = `지금 본 결과 · ${state.nationName || "작은 나라"} (시드 ${state.seed})`;
    store.compareRight = null;
    store.compareRightLabel = "";
    store.compareThird = null;
    store.compareThirdLabel = "";
    navigate("compare");
  });

  qs<HTMLButtonElement>(app, "#save-print").addEventListener("click", () => {
    window.print();
  });

  qs<HTMLButtonElement>(app, "#result-copy-code").addEventListener("click", async () => {
    const ok = await copyText(`#n=${code}`);
    showToast(
      ok ? "헌법 코드를 복사했어요. 비교 화면이나 친구에게 붙여넣어 보세요." : "복사하지 못했어요. 코드를 직접 복사해 주세요.",
      ok ? "success" : "error",
    );
  });

  qs<HTMLButtonElement>(app, "#same-seed-again").addEventListener("click", () => {
    startDifferentConstitution();
    navigate("builder");
    showToast("같은 시드로 새 헌법을 준비했어요.", "info");
  });

  qs<HTMLButtonElement>(app, "#new-seed-start").addEventListener("click", () => {
    startFreshSeed();
    setFlash("새 시드로 새 나라를 준비했어요. 이름을 정하고 헌법을 만들어 보세요.");
    navigate("home");
  });

  qs<HTMLAnchorElement>(app, "#edit-constitution-link").addEventListener("click", (event) => {
    event.preventDefault();
    startDifferentConstitution();
    navigate("builder");
  });
}
