import { esc, formatDateTime } from "../app/dom";
import { L } from "../i18n";
import { clauseSummaryLines } from "../domain/ending";
import { SCENARIO_BY_ID } from "../data/scenarios";
import {
  METRIC_LABELS,
  METRIC_MARKS,
  NEED_LABELS,
} from "../data/labels";
import type { EndingReport, NationState } from "../domain/types";
import { METRIC_KEYS } from "../domain/types";

export const DISCLAIMER_TEXT =
  "가상의 나라·시민을 다루는 시민교육 시뮬레이션이며 현실 정치·국가를 평가하지 않습니다.";

/** 결과 화면의 A4 인쇄 시트. 화면에서는 숨기고 @media print에서만 보인다. */
export function renderPrintSummary(state: NationState, report: EndingReport): string {
  const clauses = clauseSummaryLines(state);
  const reflections = report.questions.map((question, index) => ({
    question,
    answer: state.finalReflection[index]?.a?.trim() ?? "",
  }));

  return `
    <article class="print-doc" aria-hidden="true">
      <header class="print-head">
        <div>
          <p class="print-kicker">마이크로 국가 헌법 놀이터 · 30일 결과 요약</p>
          <h1>${esc(state.nationName || "작은 나라")}</h1>
          ${state.preamble ? `<p class="print-preamble">“${esc(state.preamble)}”</p>` : ""}
        </div>
        <div class="print-meta">
          <p>시드 <strong>${state.seed}</strong> · ${esc(SCENARIO_BY_ID[state.scenario].short)}</p>
          <p>${esc(formatDateTime(new Date().toISOString()))}</p>
        </div>
      </header>

      <section class="print-section">
        <h2>우리 헌법 5조</h2>
        <ol class="print-clauses">
          ${clauses
            .map(
              (clause) =>
                `<li><strong>${esc(clause.label)}</strong> ${esc(clause.text)}</li>`,
            )
            .join("")}
        </ol>
      </section>

      <section class="print-section">
        <h2>30일 뒤 4지표</h2>
        <table class="print-table print-indicators">
          <caption class="sr-only">30일 뒤 지표와 해석</caption>
          <thead>
            <tr>
              <th scope="col">지표</th>
              <th scope="col">값 (0~100)</th>
              <th scope="col">해석</th>
            </tr>
          </thead>
          <tbody>
            ${METRIC_KEYS.map(
              (metric) => `
                <tr>
                  <th scope="row">${METRIC_LABELS[metric]}</th>
                  <td><strong>${report.indicators[metric]}</strong></td>
                  <td>${esc(report.interpretations[metric])}</td>
                </tr>`,
            ).join("")}
          </tbody>
        </table>
      </section>

      <section class="print-section">
        <h2>우리 헌법이 만든 장면</h2>
        <ol class="print-scenes">
          ${report.scenes
            .map(
              (scene) => `
                <li>
                  <span class="print-scene-no">에피소드 ${scene.episode}</span>
                  <strong>${esc(scene.title)}</strong>
                  <span class="print-chip">${esc(scene.clause)}</span>
                  <p>${esc(scene.line)}</p>
                </li>`,
            )
            .join("")}
        </ol>
      </section>

      <section class="print-section print-two-col">
        <div>
          <h2>잘 작동한 점</h2>
          <ul class="print-list">
            ${report.strengths.map((line) => `<li>${esc(line)}</li>`).join("")}
          </ul>
        </div>
        <div>
          <h2>긴장이 생긴 점</h2>
          <ul class="print-list">
            ${report.tensions.map((line) => `<li>${esc(line)}</li>`).join("")}
          </ul>
        </div>
      </section>

      <section class="print-section">
        <h2>성찰 질문과 내 답</h2>
        <ol class="print-reflections">
          ${reflections
            .map(
              (entry) => `
                <li>
                  <p class="print-question">${esc(entry.question)}</p>
                  <p class="print-answer"${entry.answer ? " data-i18n-skip" : ""}>${entry.answer ? esc(entry.answer) : '<span class="print-blank">아직 답하지 않음</span>'}</p>
                </li>`,
            )
            .join("")}
        </ol>
      </section>

      ${
        state.episodeNotes && state.episodeNotes.some((note) => note.satisfied || note.uneasy || note.note)
          ? `
      <section class="print-section">
        <h2>${L("에피소드별 모둠 메모", "Episode-by-episode group notes")}</h2>
        <table class="print-table print-notes-table">
          <caption class="sr-only">${L("에피소드별 모둠 성찰 메모", "Group reflection notes by episode")}</caption>
          <thead><tr><th scope="col">${L("회", "Ep.")}</th><th scope="col">${L("가장 만족한 시민", "Most satisfied")}</th><th scope="col">${L("가장 불편한 시민", "Most uneasy")}</th><th scope="col">${L("한 줄 메모", "Note")}</th></tr></thead>
          <tbody>
            ${state.episodeNotes
              .filter((note) => note.satisfied || note.uneasy || note.note)
              .map(
                (note) =>
                  `<tr><th scope="row">${note.episode}</th><td>${esc(note.satisfied || "—")}</td><td>${esc(note.uneasy || "—")}</td><td${note.note ? " data-i18n-skip" : ""}>${esc(note.note || "—")}</td></tr>`,
              )
              .join("")}
          </tbody>
        </table>
      </section>`
          : ""
      }

      <section class="print-section print-page-break">
        <h2>시민 6명의 한 달</h2>
        <div class="print-citizens">
          ${report.citizens
            .map(
              (citizen) => `
                <article class="print-citizen">
                  <header>
                    <strong>${esc(citizen.name)}</strong>
                    <span>${esc(citizen.role)}</span>
                  </header>
                  <p class="print-needs">
                    ${citizen.needs
                      .map(
                        (need) =>
                          `${NEED_LABELS[need.key]} ${need.before}→${need.after} (${need.delta > 0 ? "+" : ""}${need.delta})`,
                      )
                      .join(" · ")}
                  </p>
                  <p class="print-citizen-line">${esc(citizen.reflection)}</p>
                  <p class="print-citizen-view">헌법을 바라보는 눈: ${esc(citizen.view)}</p>
                </article>`,
            )
            .join("")}
        </div>
      </section>

      <section class="print-section print-episode-table-wrap">
        <h2>에피소드별 장면 한 줄</h2>
        <table class="print-table">
          <caption class="sr-only">에피소드별 사건과 장면</caption>
          <thead>
            <tr>
              <th scope="col">에피소드</th>
              <th scope="col">사건</th>
              <th scope="col">장면 한 줄</th>
            </tr>
          </thead>
          <tbody>
            ${report.history
              .map(
                (result) => `
                  <tr>
                    <th scope="row">${result.episode}</th>
                    <td>${esc(result.eventTitle)}</td>
                    <td>${esc(result.sceneLine)}</td>
                  </tr>`,
              )
              .join("")}
          </tbody>
        </table>
      </section>

      <footer class="print-foot">
        <p>${DISCLAIMER_TEXT}</p>
        <p>지표 표시: ${METRIC_KEYS.map((metric) => `${METRIC_MARKS[metric]} ${METRIC_LABELS[metric]}`).join(" · ")} · 이 문서는 한 기기에서 만든 가상의 기록입니다.</p>
      </footer>
    </article>
  `;
}
