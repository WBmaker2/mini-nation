import { openDialog } from "../app/dialog";
import { esc } from "../app/dom";
import {
  DISCUSSION_QUESTIONS,
  GROUP_ROLES,
  LESSON_STEPS,
  TEACHER_NOTES,
} from "../data/guide";

export function guideBodyHtml(): string {
  return `
    <section class="guide-section">
      <h3>40분 수업 흐름</h3>
      <ol class="guide-steps">
        ${LESSON_STEPS.map(
          (step) => `
            <li>
              <span class="guide-time">${esc(step.time)}</span>
              <div>
                <strong>${esc(step.title)}</strong>
                <p>${esc(step.detail)}</p>
              </div>
            </li>`,
        ).join("")}
      </ol>
    </section>
    <section class="guide-section">
      <h3>토론 질문 6개</h3>
      <ol class="guide-questions">
        ${DISCUSSION_QUESTIONS.map((question) => `<li>${esc(question)}</li>`).join("")}
      </ol>
    </section>
    <section class="guide-section">
      <h3>모둠 역할 카드</h3>
      <div class="guide-roles">
        ${GROUP_ROLES.map(
          (role) => `
            <article class="guide-role">
              <h4>${esc(role.name)}</h4>
              <p>${esc(role.duty)}</p>
              <p class="guide-role-question">“${esc(role.question)}”</p>
            </article>`,
        ).join("")}
      </div>
    </section>
    <section class="guide-section">
      <h3>교사를 위한 메모</h3>
      <ul class="guide-notes">
        ${TEACHER_NOTES.map((note) => `<li>${esc(note)}</li>`).join("")}
      </ul>
      <p class="guide-disclaimer">가상의 나라·시민을 다루는 시민교육 시뮬레이션 · 현실 정치·국가를 평가하지 않습니다.</p>
    </section>
  `;
}

export async function openGuideDialog(): Promise<void> {
  await openDialog({
    title: "수업 가이드",
    bodyHtml: guideBodyHtml(),
    actions: [{ value: "close", label: "닫기", kind: "primary" }],
    className: "modal-wide",
    initialFocus: "close",
  });
}
