import { esc, qs, qsa } from "../app/dom";
import {
  constitutionFromDraft,
  store,
  syncDraftFromState,
  updateMeetingNotes,
} from "../app/store";
import { showToast } from "../app/toast";
import { getDecisionTitle, getDutyTitle, getRightTitle } from "../data/cards";
import { BUDGET_SHORT_LABELS, EPISODE_NUMBERS, episodeTheme } from "../data/labels";
import { SCENARIO_BY_ID } from "../data/scenarios";
import type { Draft, MeetingNotes } from "../domain/types";
import { DISCLAIMER_TEXT } from "./print-summary";
import { renderShell } from "./shell";

export interface MeetingArticle {
  label: string;
  title: string;
  reason: string;
}

export function meetingArticles(draft: Draft, notes: MeetingNotes): MeetingArticle[] {
  const rights = draft.rights;
  const budget = draft.budget;
  return [
    {
      label: "제1조 · 권리",
      title: rights[0] ? getRightTitle(rights[0]) : "아직 고르지 않음",
      reason: notes.reasons[0] ?? "",
    },
    {
      label: "제2조 · 권리",
      title: rights[1] ? getRightTitle(rights[1]) : "아직 고르지 않음",
      reason: notes.reasons[1] ?? "",
    },
    {
      label: "제3조 · 의사결정",
      title: draft.decision ? getDecisionTitle(draft.decision) : "아직 고르지 않음",
      reason: notes.reasons[2] ?? "",
    },
    {
      label: "제4조 · 예산",
      title: `${BUDGET_SHORT_LABELS.living} ${budget.living} · ${BUDGET_SHORT_LABELS.educationCulture} ${budget.educationCulture} · ${BUDGET_SHORT_LABELS.safetyEnvironment} ${budget.safetyEnvironment}`,
      reason: notes.reasons[3] ?? "",
    },
    {
      label: "제5조 · 책임·의무",
      title: draft.duty ? getDutyTitle(draft.duty) : "아직 고르지 않음",
      reason: notes.reasons[4] ?? "",
    },
  ];
}

function referenceAreas(notes: string, minLines = 2): string {
  if (notes.trim()) return `<p class="meeting-written" data-i18n-skip>${esc(notes)}</p>`;
  return `<div class="meeting-lines" aria-label="아직 적지 않음">${Array.from({ length: minLines }, () => '<span class="meeting-line"></span>').join("")}</div>`;
}

export function meetingDocHtml(): string {
  const draft = store.draft;
  const notes = store.meeting;
  const articles = meetingArticles(draft, notes);
  const scenario = SCENARIO_BY_ID[draft.scenarioId];

  return `
    <article class="meeting-doc">
      <header class="meeting-doc-head">
        <div>
          <p class="meeting-kicker">마이크로 국가 헌법 놀이터 · 모둠 회의 기록 카드</p>
          <p class="meeting-doc-title">${esc(notes.groupName || "우리 모둠")}의 헌법 회의</p>
          <p class="meeting-meta">${esc(draft.nationName || "작은 나라")} · 시드 ${draft.seed} · ${esc(scenario.title)}</p>
        </div>
        <div class="meeting-meta-box">
          <p><strong>기록관</strong> ${notes.recorder ? esc(notes.recorder) : "______________"}</p>
        </div>
      </header>

      <section class="meeting-section">
        <h2>우리 헌법 5조 — 왜 이 조항을 골랐나요?</h2>
        <ol class="meeting-articles">
          ${articles
            .map(
              (article, index) => `
                <li>
                  <div class="meeting-article-head">
                    <span class="meeting-article-no">${esc(article.label)}</span>
                    <strong>${esc(article.title)}</strong>
                  </div>
                  <div class="meeting-reason">
                    <span class="meeting-reason-label">고른 이유</span>
                    ${referenceAreas(article.reason, index === 3 ? 1 : 2)}
                  </div>
                </li>`,
            )
            .join("")}
        </ol>
      </section>

      <div class="meeting-two-col">
        <section class="meeting-section">
          <h2>시작 전 예상</h2>
          ${referenceAreas(draft.prediction, 3)}
        </section>
        <section class="meeting-section">
          <h2>모둠 역할과 발표 메모</h2>
          ${referenceAreas(notes.roleNotes, 3)}
        </section>
      </div>

      <section class="meeting-section meeting-our-scenario">
        <h2>우리 모둠의 30일 에피소드</h2>
        <ol class="meeting-episode-list">
          ${EPISODE_NUMBERS.map(
            (episode) =>
              `<li><span>${String(episode).padStart(2, "0")}</span> ${esc(episodeTheme(draft.scenarioId, episode))}</li>`,
          ).join("")}
        </ol>
      </section>

      <footer class="meeting-foot">
        <p>${DISCLAIMER_TEXT}</p>
        <p>이 카드는 모둠 토론과 발표를 돕는 로컬 기록입니다. 공유 헌법 코드에는 모둠 이름과 메모가 담기지 않아요.</p>
      </footer>
    </article>
  `;
}

export function renderMeetingCard(app: HTMLElement, options: { flash?: string | null } = {}): void {
  // 결과 화면 등에서 바로 왔을 때 초안이 비어 있으면 진행 중·완료한 나라의 헌법을 불러온다.
  if (!constitutionFromDraft(store.draft) && store.state) {
    syncDraftFromState();
  }
  const draft = store.draft;
  const notes = store.meeting;
  const articles = meetingArticles(draft, notes);
  const complete = constitutionFromDraft(draft) !== null;

  const mainHtml = `
    <div class="container meeting-page">
      <div class="page-top">
        <a class="back-link" href="#/builder"><span aria-hidden="true">←</span> 헌법 빌더</a>
        <div class="page-top-text">
          <p class="kicker">모둠 토론·발표 자료</p>
          <h1>모둠 회의 기록 카드</h1>
          <p class="page-lead">‘왜 이 조항을 골랐나’를 모둠의 언어로 적어 두세요. 적은 내용은 이 기기에만 저장되고, A4 한 장 기록 카드로 인쇄할 수 있어요.</p>
        </div>
      </div>

      <div class="cards-toolbar no-print">
        <button type="button" class="btn btn-primary btn-large" id="print-meeting">A4 회의 기록 카드 인쇄</button>
        <a class="btn btn-secondary" href="#/builder">헌법 빌더로 돌아가기</a>
        ${!complete && store.state ? `<button type="button" class="btn btn-secondary" id="sync-meeting-draft">진행 중·완료한 나라 헌법 불러오기</button>` : ""}
      </div>
      ${
        !complete
          ? `<p class="notice-banner no-print">아직 헌법 5조가 모두 정해지지 않았어요. <a href="#/builder">헌법 빌더</a>에서 조항을 고르면 카드에 조항 이름이 채워져요.</p>`
          : ""
      }

      <div class="meeting-layout">
        <section class="panel meeting-form" aria-labelledby="meeting-form-title">
          <div class="section-heading section-heading-tight">
            <p class="section-index">메모</p>
            <div>
              <h2 id="meeting-form-title">회의 기록 적기</h2>
              <p>조항마다 고른 이유를 한두 문장으로 적어 보세요. 비워 두면 인쇄 카드에 손으로 쓸 수 있는 줄이 생겨요.</p>
            </div>
          </div>
          <div class="field-row meeting-name-row">
            <div class="field">
              <label for="meeting-group">모둠 이름 <span class="label-note">최대 24자</span></label>
              <input id="meeting-group" class="input" type="text" maxlength="24" autocomplete="off" placeholder="예: 3모둠" data-meeting-field="groupName" value="${esc(notes.groupName)}" />
            </div>
            <div class="field">
              <label for="meeting-recorder">기록관 <span class="label-note">최대 24자</span></label>
              <input id="meeting-recorder" class="input" type="text" maxlength="24" autocomplete="off" placeholder="이름 (예: 하람)" data-meeting-field="recorder" value="${esc(notes.recorder)}" />
            </div>
          </div>

          <div class="meeting-reason-fields">
            ${articles
              .map(
                (article, index) => `
                  <div class="field">
                    <label for="meeting-reason-${index}"><span class="meeting-article-no">${esc(article.label)}</span> ${esc(article.title)} — 왜 골랐나요?</label>
                    <textarea id="meeting-reason-${index}" class="input textarea" rows="2" maxlength="140" data-meeting-field="reason" data-reason-index="${index}" placeholder="이 조항을 고른 이유와 기대하는 점을 적어 보세요.">${esc(article.reason)}</textarea>
                  </div>`,
              )
              .join("")}
          </div>

          <div class="field">
            <label for="meeting-roles">모둠 역할과 발표 메모 <span class="label-note">선택 · 최대 300자</span></label>
            <textarea id="meeting-roles" class="input textarea" rows="3" maxlength="300" data-meeting-field="roleNotes" placeholder="역할 분담, 발표 순서, 다른 모둠에 묻고 싶은 점">${esc(notes.roleNotes)}</textarea>
          </div>
          <p class="save-hint">입력하는 대로 이 기기에 자동 저장되고 오른쪽 미리보기와 인쇄 카드에 바로 반영돼요.</p>
        </section>

        <section class="meeting-preview-wrap" aria-labelledby="meeting-preview-title">
          <div class="panel-head-row">
            <h2 id="meeting-preview-title">인쇄 미리보기</h2>
            <span class="panel-note">A4 1장</span>
          </div>
          <div id="meeting-preview" class="meeting-preview">${meetingDocHtml()}</div>
        </section>
      </div>
    </div>
  `;

  renderShell(app, {
    route: "meeting",
    mainHtml,
    flash: options.flash ?? null,
    printSheet: `<div class="meeting-print-sheet">${meetingDocHtml()}</div>`,
  });
  bindMeeting(app);
}

function bindMeeting(app: HTMLElement): void {
  const refresh = () => {
    const doc = meetingDocHtml();
    const preview = app.querySelector<HTMLElement>("#meeting-preview");
    if (preview) preview.innerHTML = doc;
    const print = app.querySelector<HTMLElement>(".print-sheet");
    if (print) print.innerHTML = `<div class="meeting-print-sheet">${doc}</div>`;
  };

  const applyField = (field: HTMLInputElement | HTMLTextAreaElement) => {
    const name = field.dataset.meetingField;
    if (name === "reason") {
      const index = Number(field.dataset.reasonIndex);
      const next = [...store.meeting.reasons] as MeetingNotes["reasons"];
      next[index] = field.value;
      updateMeetingNotes({ reasons: next });
    } else if (name === "groupName" || name === "recorder" || name === "roleNotes") {
      updateMeetingNotes({ [name]: field.value });
    }
    refresh();
  };

  qsa<HTMLInputElement | HTMLTextAreaElement>(app, "[data-meeting-field]").forEach((field) => {
    field.addEventListener("input", () => applyField(field));
  });

  qs<HTMLButtonElement>(app, "#print-meeting").addEventListener("click", () => {
    window.print();
  });

  app.querySelector<HTMLButtonElement>("#sync-meeting-draft")?.addEventListener("click", () => {
    if (syncDraftFromState()) {
      showToast("진행 중·완료한 나라의 헌법을 불러왔어요.", "success");
      renderMeetingCard(app);
    }
  });
}
