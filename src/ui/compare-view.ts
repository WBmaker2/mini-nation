import { esc, formatDate, withRoNumber } from "../app/dom";
import { hydrateRun, store } from "../app/store";
import { showToast } from "../app/toast";
import { NEED_LABELS } from "../data/labels";
import { SCENARIO_BY_ID } from "../data/scenarios";
import { compareNations, compareThreeNations } from "../domain/compare";
import { L } from "../i18n";
import { decodeConstitution, encodeConstitution } from "../domain/constitution";
import { clauseSummaryLines } from "../domain/ending";
import { runFullNation } from "../domain/simulator";
import type { CompareResult, NationState } from "../domain/types";
import { openGuideDialog } from "./guide";
import { compareBars, indicatorTiles } from "./indicator-chart";
import { renderShell } from "./shell";

const LEFT_LABEL = "내 헌법";
const RIGHT_LABEL = "비교 헌법";

interface BaseOption {
  value: string;
  label: string;
  state: NationState | null;
}

function leftOptions(): BaseOption[] {
  const options: BaseOption[] = [];
  const state = store.state;
  if (state && state.completed && state.results.length === 6) {
    options.push({
      value: "current",
      label: `지금 결과 · ${state.nationName || "작은 나라"} (시드 ${state.seed})`,
      state,
    });
  }
  for (const run of store.runs) {
    options.push({
      value: `run:${run.id}`,
      label: `${run.nationName || "작은 나라"} · 시드 ${run.seed} · ${formatDate(run.date)}`,
      state: null,
    });
  }
  return options;
}

function ensureDefaultLeft(): void {
  if (store.compareBase) return;
  const state = store.state;
  if (state && state.completed && state.results.length === 6) {
    store.compareBase = state;
    store.compareBaseLabel = `지금 결과 · ${state.nationName || "작은 나라"} (시드 ${state.seed})`;
    return;
  }
  const firstRun = store.runs[0];
  if (firstRun) {
    const hydrated = hydrateRun(firstRun);
    if (hydrated) {
      store.compareBase = hydrated;
      store.compareBaseLabel = `${firstRun.nationName || "작은 나라"} · 시드 ${firstRun.seed}`;
    }
  }
}

function resolveCode(raw: string): { state: NationState; label: string } | null {
  const constitution = decodeConstitution(raw);
  if (!constitution) return null;
  const encoded = encodeConstitution(constitution);
  const matched = store.runs.find(
    (run) => run.constitution === encoded && run.seed === constitution.seed,
  );
  const state = runFullNation(constitution.seed, constitution, {
    nationName: matched?.nationName || "비교할 나라",
  });
  return {
    state,
    label: matched
      ? `${matched.nationName || "작은 나라"} (시드 ${constitution.seed})`
      : `입력한 헌법 (시드 ${constitution.seed})`,
  };
}

function thirdSummary(third: NationState): string {
  return `
    <div class="compare-third-summary">
      <div class="compare-side-head">
        <p class="section-index">세 번째</p>
        <h3>${esc(store.compareThirdLabel || third.nationName || "세 번째 헌법")}</h3>
        <p class="compare-side-meta">시드 ${third.seed} · ${esc(SCENARIO_BY_ID[third.scenario].short)}</p>
      </div>
      ${summaryClauses(third)}
      <button type="button" class="btn btn-small btn-ghost" id="remove-third">세 번째 헌법 빼기</button>
    </div>
  `;
}

function threeWayHtml(board: ReturnType<typeof compareThreeNations>): string {
  const names = ["내 헌법", "비교 헌법", "세 번째 헌법"];
  return `
    <section class="compare-section three-way-board" aria-labelledby="three-way-title">
      <h2 id="three-way-title">3개 헌법 비교 보드</h2>
      <p class="section-hint">세 헌법을 지표와 조항으로만 나란히 놓았어요. 점수 순위를 매기지 않고, 각 지표에서 누가 어떤 값을 얻었는지 비교해요.</p>
      <div class="table-scroll">
        <table class="data-table three-way-table">
          <caption>세 헌법의 지표 비교 (0~100)</caption>
          <thead><tr><th scope="col">지표</th>${names.map((name) => `<th scope="col">${name}</th>`).join("")}</tr></thead>
          <tbody>
            ${board.indicatorRows
              .map(
                (row) =>
                  `<tr><th scope="row">${esc(row.label)}</th>${row.values.map((value) => `<td>${value}</td>`).join("")}</tr>`,
              )
              .join("")}
          </tbody>
        </table>
      </div>
      <div class="table-scroll three-way-table-gap">
        <table class="data-table three-way-table">
          <caption>세 헌법의 조항 비교</caption>
          <thead><tr><th scope="col">조항</th>${names.map((name) => `<th scope="col">${name}</th>`).join("")}</tr></thead>
          <tbody>
            ${board.clauseRows
              .map(
                (row) =>
                  `<tr><th scope="row">${esc(row.slot)}</th>${row.values.map((value) => `<td>${esc(value)}</td>`).join("")}</tr>`,
              )
              .join("")}
          </tbody>
        </table>
      </div>
      <div class="three-way-gaps">
        <h3>${L("세 헌법 모두에서 평균이 낮은 필요", "Needs with the lowest average across all three")}</h3>
        <ul>
          ${board.commonGaps
            .map(
              (gap) =>
                `<li><strong>${esc(gap.label)}</strong> — ${L("세 헌법 평균", "3-constitution average")} <strong>${gap.average}</strong> (${gap.values.join(" / ")})${gap.average < 60 ? ` <span class="gap-flag">${L("공통으로 놓친 필요", "common gap")}</span>` : ""}</li>`,
            )
            .join("")}
        </ul>
        <p class="side-note">${L("세 헌법의 시민 필요를 필요별로 평균 낸 값이에요. 60 미만이면 세 헌법 모두에서 그 필요가 충분히 채워지지 않았다는 뜻이에요.", "Each value averages the active needs across the three constitutions. Below 60 means that need was not well met in any of the three.")}</p>
      </div>
      <p class="side-note">${board.seedSame && board.scenarioSame ? "세 헌법 모두 시드와 시나리오가 같아 같은 시민·사건에서 출발했어요." : "시드나 시나리오가 다른 헌법이 있어 사건이 조금씩 다를 수 있어요. 지표 차이를 읽을 때 함께 기억해 주세요."}</p>
    </section>
  `;
}

function summaryClauses(state: NationState): string {
  return `
    <ol class="compare-clause-summary">
      ${clauseSummaryLines(state)
        .map(
          (clause) =>
            `<li><span class="article-no">${esc(clause.label)}</span> ${esc(clause.text)}</li>`,
        )
        .join("")}
    </ol>
  `;
}

function leftPanel(left: NationState): string {
  const options = leftOptions();
  const currentMatches = options.some(
    (option) => option.value === "current" && option.state === left,
  );
  const hasCustom = !options.some((option) => {
    if (option.value === "current") return option.state === left;
    const run = store.runs.find((entry) => `run:${entry.id}` === option.value);
    return run?.seed === left.seed && run.constitution === encodeConstitution(left.constitution);
  });
  return `
    <section class="compare-side-panel" aria-labelledby="base-title">
      <div class="compare-side-head">
        <div>
          <p class="section-index">왼쪽</p>
          <h2 id="base-title">${esc(store.compareBaseLabel || left.nationName || "내 헌법")}</h2>
          <p class="compare-side-meta">시드 ${left.seed} · ${esc(left.nationName || "작은 나라")}</p>
        </div>
      </div>
      <div class="field">
        <label for="compare-base">내 기록에서 고르기</label>
        <select id="compare-base" class="input select">
          ${hasCustom ? `<option value="custom" selected>${esc(store.compareBaseLabel || "같은 시드로 다시 실행한 내 헌법")} · 시드 ${left.seed}</option>` : ""}
          ${options
            .map((option) => {
              const selected =
                option.value === "current"
                  ? option.state === left
                  : !currentMatches &&
                    store.runs.find((run) => `run:${run.id}` === option.value)?.constitution ===
                      encodeConstitution(left.constitution) &&
                    store.runs.find((run) => `run:${run.id}` === option.value)?.seed === left.seed;
              return `<option value="${esc(option.value)}"${selected ? " selected" : ""}>${esc(option.label)}</option>`;
            })
            .join("")}
        </select>
      </div>
      ${summaryClauses(left)}
      <div class="compare-indicators-mini">
        ${indicatorTiles(left.indicators)}
      </div>
    </section>
  `;
}

function rightSummary(right: NationState): string {
  return `
    <div class="compare-right-summary">
      <div class="compare-right-head">
        <p class="section-index">오른쪽</p>
        <h2>${esc(store.compareRightLabel || right.nationName || "비교 헌법")}</h2>
        <p class="compare-side-meta">시드 ${right.seed}</p>
      </div>
      ${summaryClauses(right)}
    </div>
  `;
}

function indicatorTable(result: CompareResult): string {
  return `
    <div class="table-scroll">
      <table class="data-table compare-table">
        <caption>두 헌법의 지표 비교 (0~100)</caption>
        <thead>
          <tr>
            <th scope="col">지표</th>
            <th scope="col">${LEFT_LABEL}</th>
            <th scope="col">${RIGHT_LABEL}</th>
            <th scope="col">차이</th>
            <th scope="col">읽기</th>
          </tr>
        </thead>
        <tbody>
          ${result.indicatorRows
            .map(
              (row) => `
                <tr>
                  <th scope="row">${esc(row.label)}</th>
                  <td>${row.a}</td>
                  <td>${row.b}</td>
                  <td class="${row.delta > 0 ? "delta-up" : row.delta < 0 ? "delta-down" : ""}">${row.delta === 0 ? "0" : row.delta > 0 ? `+${row.delta}` : `−${Math.abs(row.delta)}`}</td>
                  <td>${esc(row.sentence)}</td>
                </tr>`,
            )
            .join("")}
        </tbody>
      </table>
    </div>
  `;
}

function clauseTable(result: CompareResult): string {
  return `
    <div class="table-scroll">
      <table class="data-table compare-table">
        <caption>헌법 5조 나란히 보기</caption>
        <thead>
          <tr>
            <th scope="col">조항</th>
            <th scope="col">${LEFT_LABEL}</th>
            <th scope="col">${RIGHT_LABEL}</th>
            <th scope="col">같은지</th>
          </tr>
        </thead>
        <tbody>
          ${result.clauseRows
            .map(
              (row) => `
                <tr>
                  <th scope="row">${esc(row.slot)}</th>
                  <td>${esc(row.a)}</td>
                  <td>${esc(row.b)}</td>
                  <td><span class="same-flag${row.same ? " is-same" : " is-diff"}">${row.same ? "같음" : "다름"}</span></td>
                </tr>`,
            )
            .join("")}
        </tbody>
      </table>
    </div>
  `;
}

function citizenTable(result: CompareResult): string {
  return `
    <div class="table-scroll">
      <table class="data-table compare-table compare-citizen-table">
        <caption>시민 필요 비교 (같은 시드의 같은 시민)</caption>
        <thead>
          <tr>
            <th scope="col">시민</th>
            <th scope="col">필요</th>
            <th scope="col">${LEFT_LABEL}</th>
            <th scope="col">${RIGHT_LABEL}</th>
            <th scope="col">차이</th>
          </tr>
        </thead>
        <tbody>
          ${result.citizenRows
            .map((citizen) =>
              citizen.needs
                .map(
                  (need, index) => `
                    <tr>
                      ${
                        index === 0
                          ? `<th scope="rowgroup" rowspan="${citizen.needs.length}" class="citizen-rowhead"><strong>${esc(citizen.name)}</strong><span>${esc(citizen.role)}</span></th>`
                          : ""
                      }
                      <td>${NEED_LABELS[need.key]}</td>
                      <td>${need.a}</td>
                      <td>${need.b}</td>
                      <td class="${need.delta > 0 ? "delta-up" : need.delta < 0 ? "delta-down" : ""}">${need.delta === 0 ? "같음" : need.delta > 0 ? `+${need.delta}` : `−${Math.abs(need.delta)}`}</td>
                    </tr>`,
                )
                .join(""),
            )
            .join("")}
        </tbody>
      </table>
    </div>
  `;
}

function sceneTable(result: CompareResult): string {
  return `
    <div class="table-scroll">
      <table class="data-table compare-table compare-scene-table">
        <caption>에피소드별 장면 비교</caption>
        <thead>
          <tr>
            <th scope="col">에피소드</th>
            <th scope="col">사건</th>
            <th scope="col">${LEFT_LABEL}의 장면</th>
            <th scope="col">${RIGHT_LABEL}의 장면</th>
          </tr>
        </thead>
        <tbody>
          ${result.sceneRows
            .map(
              (row) => `
                <tr>
                  <th scope="row">${row.episode}</th>
                  <td>${esc(row.title)}</td>
                  <td>${esc(row.a)}</td>
                  <td>${esc(row.b)}</td>
                </tr>`,
            )
            .join("")}
        </tbody>
      </table>
    </div>
  `;
}

function comparisonHtml(result: CompareResult, thirdHtml: string): string {
  const comparable = result.sameSeed && result.sameScenario;
  const warning = !result.sameSeed && !result.sameScenario
    ? `시드와 시나리오가 달라 사건이 조금 달라요. 내 시드 ${result.seedA}, 비교 시드 ${result.seedB}.`
    : !result.sameSeed
      ? `시드가 달라 사건이 조금 달라요. 내 시드 ${result.seedA}, 비교 시드 ${result.seedB}.`
      : "시드는 같지만 시나리오 팩이 달라 사건이 달라요.";
  return `
    <div class="compare-banner ${comparable ? "compare-banner-ok" : "compare-banner-warn"}" role="status">
      ${
        comparable
          ? `<p><strong>같은 시드 ${withRoNumber(result.seedA)} 비교했어요.</strong> 시민 6명과 6개 사건이 같아서, 헌법 선택이 만든 차이를 곧바로 볼 수 있어요.</p>`
          : `<div><p><strong>${warning}</strong> 지금은 지표와 조항만 비교하고, 시민·장면 비교는 같은 시드·시나리오로 다시 실행한 뒤 보여 줄게요.</p>
             <button type="button" class="btn btn-secondary" id="rerun-same-seed">같은 시드로 내 헌법 다시 실행</button></div>`
      }
    </div>
    ${thirdHtml}

    <section class="compare-section" aria-labelledby="compare-summary-title">
      <h2 id="compare-summary-title">차이 한눈에 보기</h2>
      <ul class="compare-summary">
        ${result.summary.map((line) => `<li>${esc(line)}</li>`).join("")}
      </ul>
    </section>

    <section class="compare-section" aria-labelledby="compare-indicators-title">
      <h2 id="compare-indicators-title">지표 비교</h2>
      <div class="compare-chart-layout">
        <div class="chart-card">${compareBars(result.indicatorRows)}</div>
        <div class="chart-table-card">${indicatorTable(result)}</div>
      </div>
    </section>

    <section class="compare-section" aria-labelledby="compare-clauses-title">
      <h2 id="compare-clauses-title">조항 비교</h2>
      ${clauseTable(result)}
    </section>

    ${
      comparable
        ? `
      <section class="compare-section" aria-labelledby="compare-citizens-title">
        <h2 id="compare-citizens-title">시민 필요 차이</h2>
        <p class="section-hint">같은 시민의 같은 필요를 두 헌법이 어떻게 다르게 만들었는지 비교해요. 차이 열의 값은 ‘비교 헌법 − 내 헌법’이에요.</p>
        ${citizenTable(result)}
      </section>
      <section class="compare-section" aria-labelledby="compare-scenes-title">
        <h2 id="compare-scenes-title">장면 비교</h2>
        ${sceneTable(result)}
      </section>`
        : `<p class="compare-disabled-note">시드나 시나리오가 다르면 시민과 사건이 달라서 시민 필요·장면 표는 숨겨요. 위의 <strong>같은 시드로 내 헌법 다시 실행</strong>을 누르면 비교 헌법의 시드·시나리오 위에서 내 헌법을 다시 계산해요.</p>`
    }
  `;
}

export function renderCompare(app: HTMLElement, options: { flash?: string | null } = {}): void {
  ensureDefaultLeft();
  const left = store.compareBase;
  const right = store.compareRight;
  const third = store.compareThird;
  const result = left && right ? compareNations(left, right) : null;
  const board = left && right && third ? compareThreeNations(left, right, third) : null;
  const thirdHtml = board ? threeWayHtml(board) : "";

  const mainHtml = `
    <div class="container compare-page">
      <div class="page-top">
        <a class="back-link" href="#/home"><span aria-hidden="true">←</span> 홈</a>
        <div class="page-top-text">
          <p class="kicker">같은 시민, 다른 헌법</p>
          <h1>헌법 비교</h1>
          <p class="page-lead">내 헌법의 결과와 친구의 헌법 코드를 나란히 놓고, 지표·시민 필요·장면이 어떻게 다른지 살펴봐요. 친구 코드를 하나 더 넣으면 최대 3개까지 표로 비교해요. 어느 헌법이 더 낫다고 정하지 않아요.</p>
          <div class="form-actions compare-top-actions">
            <a class="btn btn-secondary" href="#/worksheet">${L("모둠 비교 워크시트 인쇄", "Print group comparison worksheet")}</a>
          </div>
        </div>
      </div>

      ${
        !left
          ? `
        <section class="panel empty-compare" aria-labelledby="empty-compare-title">
          <h2 id="empty-compare-title">아직 비교할 내 기록이 없어요</h2>
          <p>헌법을 만들고 30일을 지나면 결과 화면에서 ‘다른 헌법과 비교’를 누를 수 있어요. 완료한 나라는 이 기기에 최대 5개까지 남아요.</p>
          <div class="form-actions">
            <a class="btn btn-primary btn-pulse" href="#/home">새 나라 만들기 <span aria-hidden="true">→</span></a>
            <button type="button" class="btn btn-secondary" data-open-guide>수업 가이드 보기</button>
          </div>
        </section>`
          : `
        <div class="compare-form-layout">
          <div class="compare-left-col">${leftPanel(left)}</div>
          <section class="panel compare-input-panel" aria-labelledby="compare-input-title">
            <p class="section-index">오른쪽</p>
            <h2 id="compare-input-title">비교할 헌법 코드를 넣어요</h2>
            <p class="section-hint">친구에게 받은 코드나 링크를 그대로 붙여넣어도 돼요. 입력한 코드는 저장하지 않아요.</p>
            <form id="compare-form" novalidate>
              <div class="field">
                <label for="compare-code">헌법 코드</label>
                <input id="compare-code" class="input input-code" type="text" autocomplete="off" spellcheck="false" placeholder="#n=1.4821.expression.education.majority.4-6-2.neighbor" aria-describedby="compare-code-help compare-error" />
              </div>
              <p class="field-help" id="compare-code-help">예: #n=1.4821.expression.education.majority.4-6-2.neighbor · 이름·서문·성찰은 코드에 없어요.</p>
              <p class="field-error" id="compare-error" role="alert" hidden></p>
              <div class="form-actions">
                <button type="submit" class="btn btn-primary" id="compare-submit">비교하기</button>
              </div>
            </form>
            ${
              store.runs.length > 0
                ? `
              <div class="compare-saved-select">
                <div class="field">
                  <label for="compare-run-select">또는 저장한 기록에서 고르기</label>
                  <select id="compare-run-select" class="input select">
                    <option value="">저장한 기록을 골라 주세요</option>
                    ${store.runs
                      .map(
                        (run) =>
                          `<option value="${esc(run.id)}"${right && store.compareRightLabel.includes(run.nationName || "작은 나라") && run.seed === right.seed ? " selected" : ""}>${esc(run.nationName || "작은 나라")} · 시드 ${run.seed} · ${formatDate(run.date)}</option>`,
                      )
                      .join("")}
                  </select>
                </div>
              </div>`
                : ""
            }
            ${right ? rightSummary(right) : ""}
            <div class="compare-third-box">
              <h3>세 번째 헌법 코드 <span class="label-note">선택 · 최대 3개 비교</span></h3>
              <p class="section-hint">친구 코드를 하나 더 넣으면 세 헌법을 지표·조항 표로 나란히 비교해요.</p>
              <form id="compare-form-third" novalidate>
                <div class="field">
                  <label for="compare-code-third">세 번째 헌법 코드</label>
                  <input id="compare-code-third" class="input input-code" type="text" autocomplete="off" spellcheck="false" placeholder="#n=1.4821..." aria-describedby="compare-third-error" />
                </div>
                <p class="field-error" id="compare-third-error" role="alert" hidden></p>
                <div class="form-actions">
                  <button type="submit" class="btn btn-secondary" id="compare-third-submit">세 번째 헌법 추가</button>
                </div>
              </form>
              ${third ? thirdSummary(third) : ""}
            </div>
          </section>
        </div>
        ${
          result
            ? comparisonHtml(result, thirdHtml)
            : `<p class="compare-waiting">오른쪽에 비교할 헌법 코드를 넣고 <strong>비교하기</strong>를 누르면 비교 결과가 여기에 나타나요.${third ? " 세 번째 헌법은 두 번째 헌법을 넣은 뒤 함께 표로 보여 줘요." : ""}</p>`
        }`
      }
    </div>
  `;

  renderShell(app, { route: "compare", mainHtml, flash: options.flash ?? null });
  bindCompare(app);
}

function bindCompare(app: HTMLElement): void {
  const baseSelect = app.querySelector<HTMLSelectElement>("#compare-base");
  baseSelect?.addEventListener("change", () => {
    const value = baseSelect.value;
    if (value === "current") {
      const state = store.state;
      if (state && state.completed) {
        store.compareBase = state;
        store.compareBaseLabel = `지금 결과 · ${state.nationName || "작은 나라"} (시드 ${state.seed})`;
        renderCompare(app);
      }
      return;
    }
    if (value.startsWith("run:")) {
      const run = store.runs.find((entry) => `run:${entry.id}` === value);
      if (!run) return;
      const hydrated = hydrateRun(run);
      if (!hydrated) {
        showToast("저장한 기록을 불러오지 못했어요.", "error");
        return;
      }
      store.compareBase = hydrated;
      store.compareBaseLabel = `${run.nationName || "작은 나라"} · 시드 ${run.seed}`;
      renderCompare(app);
    }
  });

  const form = app.querySelector<HTMLFormElement>("#compare-form");
  const input = app.querySelector<HTMLInputElement>("#compare-code");
  const errorBox = app.querySelector<HTMLElement>("#compare-error");
  if (form && input && errorBox) {
    input.addEventListener("input", () => {
      errorBox.hidden = true;
      errorBox.textContent = "";
      input.removeAttribute("aria-invalid");
    });
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const resolved = resolveCode(input.value.trim());
      if (!resolved) {
        errorBox.textContent = "헌법 코드가 올바르지 않아요. 코드를 다시 확인해 주세요.";
        errorBox.hidden = false;
        input.setAttribute("aria-invalid", "true");
        input.focus();
        input.select();
        return;
      }
      store.compareRight = resolved.state;
      store.compareRightLabel = resolved.label;
      renderCompare(app);
    });
  }

  const thirdForm = app.querySelector<HTMLFormElement>("#compare-form-third");
  const thirdInput = app.querySelector<HTMLInputElement>("#compare-code-third");
  const thirdError = app.querySelector<HTMLElement>("#compare-third-error");
  if (thirdForm && thirdInput && thirdError) {
    thirdInput.addEventListener("input", () => {
      thirdError.hidden = true;
      thirdError.textContent = "";
      thirdInput.removeAttribute("aria-invalid");
    });
    thirdForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const resolved = resolveCode(thirdInput.value.trim());
      if (!resolved) {
        thirdError.textContent = "세 번째 헌법 코드가 올바르지 않아요. 코드를 다시 확인해 주세요.";
        thirdError.hidden = false;
        thirdInput.setAttribute("aria-invalid", "true");
        thirdInput.focus();
        thirdInput.select();
        return;
      }
      store.compareThird = resolved.state;
      store.compareThirdLabel = resolved.label;
      renderCompare(app);
    });
  }

  app.querySelector<HTMLButtonElement>("#remove-third")?.addEventListener("click", () => {
    store.compareThird = null;
    store.compareThirdLabel = "";
    renderCompare(app);
  });

  const runSelect = app.querySelector<HTMLSelectElement>("#compare-run-select");
  runSelect?.addEventListener("change", () => {
    const run = store.runs.find((entry) => entry.id === runSelect.value);
    if (!run) return;
    const hydrated = hydrateRun(run);
    if (!hydrated) {
      showToast("저장한 기록을 불러오지 못했어요.", "error");
      return;
    }
    store.compareRight = hydrated;
    store.compareRightLabel = `${run.nationName || "작은 나라"} (시드 ${run.seed})`;
    renderCompare(app);
  });

  app.querySelector<HTMLButtonElement>("#rerun-same-seed")?.addEventListener("click", () => {
    const left = store.compareBase;
    const right = store.compareRight;
    if (!left || !right) return;
    const constitution = {
      ...left.constitution,
      scenario: right.scenario,
    };
    const rerun = runFullNation(right.seed, constitution, {
      nationName: left.nationName || "작은 나라",
    });
    store.compareBase = rerun;
    store.compareBaseLabel = `같은 시드·시나리오(${SCENARIO_BY_ID[right.scenario].short})로 다시 실행한 내 헌법`;
    renderCompare(app);
    showToast(`비교 헌법과 같은 시드·시나리오로 내 헌법을 다시 실행했어요.`, "success");
  });

  app.querySelectorAll<HTMLButtonElement>("[data-open-guide]").forEach((button) => {
    button.addEventListener("click", () => {
      void openGuideDialog();
    });
  });
}
