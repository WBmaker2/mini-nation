import { esc, qs } from "../app/dom";
import { DISCUSSION_QUESTIONS, GROUP_ROLES, LESSON_STEPS, TEACHER_NOTES } from "../data/guide";
import { L } from "../i18n";
import { renderShell } from "./shell";

const RUBRIC_ROWS: { criterion: string; criterionEn: string; level3: string; level3En: string; level2: string; level2En: string; level1: string; level1En: string }[] = [
  {
    criterion: "시민 필요 관찰",
    criterionEn: "Noticing citizens' needs",
    level3: "여러 시민의 필요 변화를 수치와 사건을 근거로 설명한다.",
    level3En: "Explains several citizens' need changes with numbers and events as evidence.",
    level2: "일부 시민의 필요 변화를 찾아 말한다.",
    level2En: "Identifies need changes for some citizens.",
    level1: "시민별 필요 변화를 찾는 데 도움이 필요하다.",
    level1En: "Needs help finding need changes by citizen.",
  },
  {
    criterion: "조항과 결과 연결",
    criterionEn: "Linking clauses to outcomes",
    level3: "어느 조항·예산·의사결정이 어떤 장면을 만들었는지 근거를 들어 연결한다.",
    level3En: "Connects specific clauses, budgets, and decisions to scenes with evidence.",
    level2: "조항과 결과의 관계를 대체로 연결해 말한다.",
    level2En: "Mostly connects clauses to outcomes.",
    level1: "조항과 결과를 연결하는 데 도움이 필요하다.",
    level1En: "Needs help connecting clauses to outcomes.",
  },
  {
    criterion: "비교와 근거",
    criterionEn: "Comparing with evidence",
    level3: "두 헌법 이상의 지표·시민 필요 차이를 표와 수치로 비교하고 까닭을 추론한다.",
    level3En: "Compares indicators and needs across two or more constitutions using tables and numbers, and reasons about why.",
    level2: "두 헌법의 차이를 찾고 한 가지 까닭을 말한다.",
    level2En: "Finds differences between two constitutions and gives one reason.",
    level1: "비교 표를 읽는 데 도움이 필요하다.",
    level1En: "Needs help reading the comparison tables.",
  },
  {
    criterion: "성찰과 배려",
    criterionEn: "Reflection & consideration",
    level3: "불편해진 시민을 배려하며 바꿀 조항과 더 나은 대안을 제안한다.",
    level3En: "Considers citizens who were burdened and proposes a clause to change with a better alternative.",
    level2: "바꾸고 싶은 조항과 간단한 이유를 말한다.",
    level2En: "Names a clause to change with a simple reason.",
    level1: "성찰 질문에 답하는 데 도움이 필요하다.",
    level1En: "Needs help answering the reflection questions.",
  },
];

function lessonKitDocHtml(): string {
  return `
    <article class="lesson-kit-doc">
      <header class="kit-head">
        <div>
          <p class="kit-kicker">${L("마이크로 국가 헌법 놀이터 · 교사용 수업안", "Mini Nation · Teacher lesson plan")}</p>
          <p class="kit-title">${L("헌법 5조로 만드는 30일 — 40분 수업안과 평가 루브릭", "30 days, five articles — 40-minute lesson plan & rubric")}</p>
        </div>
        <div class="kit-meta">
          <p>${L("대상", "Audience")} ${L("초등 5~6학년 · 중·고등학생", "Grades 5–12")}</p>
          <p>${L("수업 시간", "Duration")} 40${L("분", " min")}</p>
        </div>
      </header>
      <p class="kit-lead">${L("6명의 가상 시민이 사는 작은 나라의 헌법 5조(권리 2·의사결정 1·예산 12칸·책임 1)를 모둠이 설계하고, 30일 시뮬레이션과 헌법 비교를 거쳐 ‘누구에게 유리했고 무엇을 바꿀까’를 토론한다. 정답 헌법이나 단일 점수는 없다.", "Groups design a five-article constitution (2 rights, 1 decision rule, 12 budget blocks, 1 responsibility) for a small nation of six virtual citizens, run a 30-day simulation, compare constitutions, and discuss who benefited and what to change. There is no single right constitution or overall score.")}</p>

      <section class="kit-section">
        <h2>${L("수업 목표", "Learning goals")}</h2>
        <ul class="kit-list">
          <li>${L("권리·의사결정·예산·책임을 하나의 헌법으로 연결해 설계한다.", "Connect rights, decision-making, budget, and responsibility into one constitution.")}</li>
          <li>${L("같은 시민과 사건도 헌법에 따라 결과가 달라짐을 지표와 시민 필요로 관찰한다.", "Observe through indicators and citizen needs how the same citizens and events produce different outcomes under different constitutions.")}</li>
          <li>${L("다른 헌법과 비교하며 특정 시민에게 생긴 부담을 찾고, 더 나은 대안을 제안한다.", "Compare constitutions, identify burdens placed on particular citizens, and propose better alternatives.")}</li>
        </ul>
        <p class="kit-materials"><strong>${L("준비물", "Materials")}</strong> ${L("조항 카드 21장 인쇄물, 모둠별 기기 1대(또는 교사 시연), 비교 워크시트, 필기도구", "Printed 21 clause cards, one device per group (or teacher demo), comparison worksheet, pencils")}</p>
      </section>

      <section class="kit-section">
        <h2>${L("40분 수업 흐름", "40-minute lesson flow")}</h2>
        <table class="kit-table">
          <thead><tr><th scope="col">${L("시간", "Time")}</th><th scope="col">${L("단계", "Step")}</th><th scope="col">${L("활동", "Activity")}</th></tr></thead>
          <tbody>
            ${LESSON_STEPS.map(
              (step) => `<tr><td>${esc(step.time)}</td><td><strong>${esc(step.title)}</strong></td><td>${esc(step.detail)}</td></tr>`,
            ).join("")}
          </tbody>
        </table>
      </section>

      <section class="kit-section kit-two-col">
        <div>
          <h2>${L("토론 질문 6개", "Six discussion questions")}</h2>
          <ol class="kit-list kit-numbered">
            ${DISCUSSION_QUESTIONS.map((question) => `<li>${esc(question)}</li>`).join("")}
          </ol>
        </div>
        <div>
          <h2>${L("모둠 역할 4개", "Four group roles")}</h2>
          <ul class="kit-role-list">
            ${GROUP_ROLES.map((role) => `<li><strong>${esc(role.name)}</strong> — ${esc(role.duty)}</li>`).join("")}
          </ul>
        </div>
      </section>

      <section class="kit-section">
        <h2>${L("교사를 위한 메모", "Notes for teachers")}</h2>
        <ul class="kit-list">
          ${TEACHER_NOTES.map((note) => `<li>${esc(note)}</li>`).join("")}
        </ul>
        <p class="kit-note">${L("수업 중에는 ‘어느 헌법이 더 좋은가’보다 ‘누구에게 유리했고 누가 불편해졌나, 무엇을 바꿀까’를 질문해 주세요.", "During class, ask “Who benefited, who was burdened, and what should change?” rather than “Which constitution is better?”")}</p>
      </section>

      <section class="kit-section kit-page-break">
        <h2>${L("평가 루브릭 — 네 가지 기준", "Assessment rubric — four criteria")}</h2>
        <p class="kit-note">${L("각 기준을 3·2·1 수준으로 보되, 합산 점수나 등수는 매기지 않는다. 모둠 토론과 발표에서 보인 근거를 중심으로 피드백한다.", "Use levels 3, 2, and 1 for each criterion, but do not add them into a total score or rank. Give feedback based on the evidence students show in discussion and presentation.")}</p>
        <table class="kit-table kit-rubric">
          <thead><tr><th scope="col">${L("기준", "Criterion")}</th><th scope="col">${L("3 · 근거를 들어 설명", "3 · Explains with evidence")}</th><th scope="col">${L("2 · 대체로 설명", "2 · Mostly explains")}</th><th scope="col">${L("1 · 도움을 받으면", "1 · With support")}</th></tr></thead>
          <tbody>
            ${RUBRIC_ROWS.map(
              (row) => `<tr><th scope="row">${L(row.criterion, row.criterionEn)}</th><td>${L(row.level3, row.level3En)}</td><td>${L(row.level2, row.level2En)}</td><td>${L(row.level1, row.level1En)}</td></tr>`,
            ).join("")}
          </tbody>
        </table>
        <div class="kit-feedback">
          <p><strong>${L("모둠 피드백 메모", "Group feedback notes")}</strong></p>
          <div class="kit-lines"><span></span><span></span><span></span></div>
        </div>
      </section>

      <footer class="kit-foot">
        <p>${L("가상의 나라·시민을 다루는 시민교육 시뮬레이션 · 현실 정치·국가를 평가하지 않습니다", "Civic education simulation with imaginary nations and citizens · It does not judge real politics or countries.")}</p>
      </footer>
    </article>
  `;
}

export function renderLessonKit(app: HTMLElement, options: { flash?: string | null } = {}): void {
  const mainHtml = `
    <div class="container lesson-kit-page">
      <div class="page-top">
        <a class="back-link" href="#/home"><span aria-hidden="true">←</span> ${L("홈", "Home")}</a>
        <div class="page-top-text">
          <p class="kicker">${L("교사용 인쇄 자료", "Printable teacher material")}</p>
          <h1>${L("수업안·평가 루브릭", "Lesson plan & rubric")}</h1>
          <p class="page-lead">${L("40분 수업안, 토론 질문 6개, 모둠 역할 4개, 네 기준 평가 루브릭을 A4 2장으로 인쇄해요. 합산 점수나 등수는 매기지 않아요.", "Print a 40-minute lesson plan, six discussion questions, four group roles, and a four-criterion rubric on two A4 pages. No total scores or rankings.")}</p>
        </div>
      </div>
      <div class="cards-toolbar no-print">
        <button type="button" class="btn btn-primary btn-large" id="print-lesson-kit">${L("A4 수업안·루브릭 인쇄", "Print A4 lesson plan & rubric")}</button>
        <a class="btn btn-secondary" href="#/class-mode">${L("수업 진행 모드 열기", "Open class mode")}</a>
        <a class="btn btn-secondary" href="#/worksheet">${L("모둠 비교 워크시트", "Group comparison worksheet")}</a>
      </div>
      <div class="worksheet-preview lesson-kit-preview">${lessonKitDocHtml()}</div>
    </div>
  `;
  renderShell(app, {
    route: "lesson-kit",
    mainHtml,
    flash: options.flash ?? null,
    printSheet: `<div class="lesson-kit-print-sheet">${lessonKitDocHtml()}</div>`,
  });
  qs<HTMLButtonElement>(app, "#print-lesson-kit").addEventListener("click", () => {
    window.print();
  });
}
