import { esc } from "../app/dom";
import { hydrateRun, store } from "../app/store";
import { compareNations } from "../domain/compare";
import { NEED_LABELS } from "../data/labels";
import { SCENARIO_BY_ID } from "../data/scenarios";
import type { CompareResult, NationState, NeedKey } from "../domain/types";
import { L } from "../i18n";
import { renderShell } from "./shell";

const NEED_EN: Record<NeedKey, string> = {
  livelihood: "Livelihood",
  safety: "Safety",
  respect: "Respect",
  health: "Health",
  learning: "Learning",
  culture: "Culture",
  expression: "Expression",
};

const QUESTIONS: { ko: string; en: string }[] = [
  { ko: "두 헌법에서 가장 큰 차이를 만든 조항은 무엇인가요?", en: "Which clause created the biggest difference between the two constitutions?" },
  { ko: "어느 시민이 가장 큰 영향을 받았나요? 그 이유는 무엇이라고 생각하나요?", en: "Which citizen was affected most? Why do you think so?" },
  { ko: "우리 헌법에서 바꾸고 싶은 한 조항과 그 이유를 적어 보세요.", en: "Which one clause in our constitution would you change, and why?" },
  { ko: "다른 헌법에서 배울 점은 무엇인가요?", en: "What can we learn from the other constitution?" },
];

function needLabel(key: NeedKey): string {
  return L(NEED_LABELS[key], NEED_EN[key]);
}

function ensureBase(): NationState | null {
  if (store.compareBase) return store.compareBase;
  if (store.state?.completed && store.state.results.length === 6) {
    store.compareBase = store.state;
    store.compareBaseLabel = `${store.state.nationName} (시드 ${store.state.seed})`;
    return store.state;
  }
  if (store.runs[0]) {
    const restored = hydrateRun(store.runs[0]);
    if (restored) {
      store.compareBase = restored;
      store.compareBaseLabel = `${store.runs[0].nationName} (시드 ${store.runs[0].seed})`;
      return restored;
    }
  }
  return null;
}

function clauseTable(result: CompareResult): string {
  return `
    <table class="worksheet-table">
      <caption>${L("두 헌법의 5조", "The five articles side by side")}</caption>
      <thead><tr><th scope="col">${L("조항", "Article")}</th><th scope="col">${L("내 헌법", "My constitution")}</th><th scope="col">${L("비교 헌법", "Other constitution")}</th></tr></thead>
      <tbody>
        ${result.clauseRows
          .map(
            (row) =>
              `<tr><th scope="row">${esc(row.slot)}</th><td>${esc(row.a)}</td><td>${esc(row.b)}</td></tr>`,
          )
          .join("")}
      </tbody>
    </table>
  `;
}

function indicatorTable(result: CompareResult): string {
  return `
    <table class="worksheet-table">
      <caption>${L("지표 비교 (0~100)", "Indicator comparison (0–100)")}</caption>
      <thead><tr><th scope="col">${L("지표", "Indicator")}</th><th scope="col">${L("내 헌법", "My constitution")}</th><th scope="col">${L("비교 헌법", "Other constitution")}</th><th scope="col">${L("차이", "Difference")}</th><th scope="col">${L("차이가 큰 까닭 (써 보기)", "Why the gap? (write)")}</th></tr></thead>
      <tbody>
        ${result.indicatorRows
          .map(
            (row) =>
              `<tr><th scope="row">${esc(row.label)}</th><td>${row.a}</td><td>${row.b}</td><td>${row.delta === 0 ? "0" : row.delta > 0 ? `+${row.delta}` : `−${Math.abs(row.delta)}`}</td><td class="worksheet-blank"></td></tr>`,
          )
          .join("")}
      </tbody>
    </table>
  `;
}

function citizenTable(result: CompareResult): string {
  return `
    <table class="worksheet-table worksheet-citizen-table">
      <caption>${L("시민 필요 비교", "Citizen needs compared")}</caption>
      <thead><tr><th scope="col">${L("시민", "Citizen")}</th><th scope="col">${L("내 헌법의 필요 3개", "Three needs under my constitution")}</th><th scope="col">${L("비교 헌법의 필요 3개", "Three needs under the other constitution")}</th><th scope="col">${L("가장 큰 차이", "Biggest gap")}</th></tr></thead>
      <tbody>
        ${result.citizenRows
          .map((citizen) => {
            const biggest = [...citizen.needs].sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))[0];
            const fmt = (needs: typeof citizen.needs) =>
              needs.map((need) => `${needLabel(need.key)} ${need.a}`).join(" · ");
            const fmtB = (needs: typeof citizen.needs) =>
              needs.map((need) => `${needLabel(need.key)} ${need.b}`).join(" · ");
            return `<tr><th scope="row">${esc(citizen.name)}<span class="worksheet-sub">${esc(citizen.role)}</span></th><td>${esc(fmt(citizen.needs))}</td><td>${esc(fmtB(citizen.needs))}</td><td>${esc(needLabel(biggest.key))} ${biggest.delta > 0 ? "+" : ""}${biggest.delta}</td></tr>`;
          })
          .join("")}
      </tbody>
    </table>
  `;
}

function sceneTable(result: CompareResult): string {
  return `
    <table class="worksheet-table worksheet-scene-table">
      <caption>${L("에피소드별 장면 비교", "Scene-by-scene comparison")}</caption>
      <thead><tr><th scope="col">${L("회", "Ep.")}</th><th scope="col">${L("사건", "Event")}</th><th scope="col">${L("내 헌법의 장면", "Scene under my constitution")}</th><th scope="col">${L("비교 헌법의 장면", "Scene under the other constitution")}</th></tr></thead>
      <tbody>
        ${result.sceneRows
          .map(
            (row) =>
              `<tr><th scope="row">${row.episode}</th><td>${esc(row.title)}</td><td>${esc(row.a)}</td><td>${esc(row.b)}</td></tr>`,
          )
          .join("")}
      </tbody>
    </table>
  `;
}

function worksheetDocHtml(base: NationState, other: NationState, result: CompareResult): string {
  const sameEvents = result.sameSeed && result.sameScenario;
  const labelA = base.nationName || "우리 헌법";
  const labelB = other.nationName || "비교 헌법";
  return `
    <article class="worksheet-doc">
      <header class="worksheet-head">
        <div>
          <p class="worksheet-kicker">${L("마이크로 국가 헌법 놀이터 · 모둠 비교 워크시트", "Mini Nation · Group comparison worksheet")}</p>
          <p class="worksheet-title">${L("같은 시민, 다른 헌법 — 무엇이 달랐나요?", "Same citizens, different constitutions — what changed?")}</p>
        </div>
        <div class="worksheet-meta">
          <p>${L("모둠", "Group")} ______________</p>
          <p>${L("날짜", "Date")} ______________</p>
        </div>
      </header>
      <p class="worksheet-info">
        ${L("시드", "Seed")} <strong>${base.seed}</strong> ·
        ${L("시나리오", "Scenario")} <strong>${esc(SCENARIO_BY_ID[base.scenario].short)}</strong> ·
        ${L("내 헌법", "My constitution")}: <strong>${esc(labelA)}</strong> ·
        ${L("비교 헌법", "Other constitution")}: <strong>${esc(labelB)}</strong>
      </p>
      ${
        sameEvents
          ? ""
          : `<p class="worksheet-warning">${L("두 헌법의 시드 또는 시나리오가 달라 사건이 조금 다릅니다. 이 활동지에서는 조항·지표 비교만 사용하세요.", "The seeds or scenarios differ, so the events are slightly different. Use only the clause and indicator comparison on this sheet.")}</p>`
      }
      <section class="worksheet-section">
        <h2>${L("1. 조항 비교", "1. Compare the articles")}</h2>
        ${clauseTable(result)}
      </section>
      <section class="worksheet-section">
        <h2>${L("2. 지표 비교", "2. Compare the indicators")}</h2>
        ${indicatorTable(result)}
        <p class="worksheet-note">${L("※ 지표는 0~100 숫자이며, 좋고 나쁨을 매기는 등급이 아니에요. 네 지표를 함께 읽어요.", "* Indicators range from 0 to 100 and are not grades. Read all four together.")}</p>
      </section>
      ${
        sameEvents
          ? `<section class="worksheet-section worksheet-page-break">
              <h2>${L("3. 시민 필요 비교 — 누가 달라졌나요?", "3. Citizen needs — who changed?")}</h2>
              ${citizenTable(result)}
            </section>
            <section class="worksheet-section">
              <h2>${L("4. 장면 비교 — 어떤 조항이 어떤 장면을 만들었나요?", "4. Scenes — which clause created which scene?")}</h2>
              ${sceneTable(result)}
            </section>
            <section class="worksheet-section worksheet-questions">
              <h2>${L("5. 모둠 토론 질문", "5. Group discussion questions")}</h2>
              <ol>
                ${QUESTIONS.map(
                  (question) =>
                    `<li><p class="worksheet-question">${L(question.ko, question.en)}</p><div class="worksheet-lines"><span></span><span></span><span></span></div></li>`,
                ).join("")}
              </ol>
            </section>`
          : `<section class="worksheet-section worksheet-questions worksheet-page-break">
              <h2>${L("3. 모둠 토론 질문", "3. Group discussion questions")}</h2>
              <ol>
                ${QUESTIONS.slice(0, 2)
                  .map(
                    (question) =>
                      `<li><p class="worksheet-question">${L(question.ko, question.en)}</p><div class="worksheet-lines"><span></span><span></span><span></span></div></li>`,
                  )
                  .join("")}
              </ol>
            </section>`
      }
      <footer class="worksheet-foot">
        <p>${L("가상의 나라·시민을 다루는 시민교육 시뮬레이션 · 현실 정치·국가를 평가하지 않습니다", "Civic education simulation with imaginary nations and citizens · It does not judge real politics or countries.")}</p>
      </footer>
    </article>
  `;
}

export function renderWorksheet(app: HTMLElement, options: { flash?: string | null } = {}): void {
  const base = ensureBase();
  const other = store.compareRight;
  const result = base && other ? compareNations(base, other) : null;

  const mainHtml = `
    <div class="container worksheet-page">
      <div class="page-top">
        <a class="back-link" href="#/compare"><span aria-hidden="true">←</span> ${L("헌법 비교", "Compare")}</a>
        <div class="page-top-text">
          <p class="kicker">${L("모둠 토론·발표 활동지", "Group discussion & presentation worksheet")}</p>
          <h1>${L("모둠 비교 워크시트", "Group comparison worksheet")}</h1>
          <p class="page-lead">${L("비교 화면에서 고른 두 헌법으로 A4 2장 활동지를 만들어요. 조항·지표·시민 필요·장면을 표로 비교하고, 토론 질문에 손으로 답을 적어요.", "Turn the two constitutions selected in Compare into a two-page A4 worksheet: compare clauses, indicators, citizen needs, and scenes, then write answers to the discussion questions by hand.")}</p>
        </div>
      </div>
      ${
        base && other && result
          ? `
        <div class="cards-toolbar no-print">
          <button type="button" class="btn btn-primary btn-large" id="print-worksheet">${L("A4 비교 워크시트 인쇄", "Print A4 worksheet")}</button>
          <a class="btn btn-secondary" href="#/compare">${L("비교 화면으로 돌아가기", "Back to Compare")}</a>
          <p class="toolbar-note">${L("인쇄 대화상자에서 A4, 배율 100%, 머리글·바닥글 끄기를 권해요.", "In the print dialog, choose A4, 100% scale, and turn off headers and footers.")}</p>
        </div>
        <div class="worksheet-preview">${worksheetDocHtml(base, other, result)}</div>`
          : `
        <section class="panel empty-compare" aria-labelledby="worksheet-empty-title">
          <h2 id="worksheet-empty-title">${L("아직 비교할 두 헌법이 없어요", "No two constitutions to compare yet")}</h2>
          <p>${L("헌법 비교 화면에서 내 기록과 비교할 헌법 코드를 먼저 넣어 주세요. 비교가 준비되면 이 화면에서 활동지를 인쇄할 수 있어요.", "First choose your record and enter another constitution code in Compare. Once the comparison is ready, you can print the worksheet here.")}</p>
          <div class="form-actions">
            <a class="btn btn-primary" href="#/compare">${L("헌법 비교 열기", "Open Compare")}</a>
            <a class="btn btn-secondary" href="#/home">${L("홈으로", "Back to home")}</a>
          </div>
        </section>`
      }
    </div>
  `;

  renderShell(app, {
    route: "worksheet",
    mainHtml,
    flash: options.flash ?? null,
    printSheet: base && other && result ? worksheetDocHtml(base, other, result) : undefined,
  });

  app.querySelector<HTMLButtonElement>("#print-worksheet")?.addEventListener("click", () => {
    window.print();
  });
}
