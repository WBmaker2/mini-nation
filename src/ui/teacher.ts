import { copyText } from "../app/clipboard";
import { openDialog } from "../app/dialog";
import { esc, qs } from "../app/dom";
import {
  applyTeacherCardPack,
  hasCustomCardPack,
  resetTeacherCardPack,
} from "../app/store";
import { showToast } from "../app/toast";
import { exportCardPackJson } from "../domain/card-pack";
import { renderShell } from "./shell";

function showErrors(box: HTMLElement, title: string, errors: string[]): void {
  box.hidden = false;
  box.innerHTML = `<p><strong>${esc(title)}</strong></p><ul>${errors.map((error) => `<li>${esc(error)}</li>`).join("")}</ul>`;
}

export function renderTeacher(app: HTMLElement, options: { flash?: string | null } = {}): void {
  const custom = hasCustomCardPack();
  const template = exportCardPackJson();
  const mainHtml = `
    <div class="container teacher-page">
      <div class="page-top">
        <a class="back-link" href="#/settings"><span aria-hidden="true">←</span> 설정</a>
        <div class="page-top-text">
          <p class="kicker">교사용 도구 · 이 기기에만 적용</p>
          <h1>교사용 조항 편집</h1>
          <p class="page-lead">조항 카드 21장의 제목과 설명 문구를 우리 반 수업 말에 맞게 고쳐요. JSON 템플릿을 내려받아 편집한 뒤 다시 가져오면 돼요. 카드 ID와 효과 계수는 바뀌지 않아요.</p>
        </div>
      </div>

      <div class="teacher-layout">
        <section class="panel teacher-editor" aria-labelledby="teacher-editor-title">
          <div class="panel-head-row">
            <h2 id="teacher-editor-title">조항 카드 JSON</h2>
            <span class="status-badge${custom ? " is-custom" : ""}">${custom ? "편집한 문구 적용 중" : "기본 문구 사용 중"}</span>
          </div>
          <p class="section-hint">형식: <code>{ "format": "mini-nation-cards", "version": 1, "cards": [ … ] }</code> · 카드 21장이 모두 들어 있어야 해요. 제목 24자, 설명·기대·부담은 각 60자 이내이며 금칙어가 없어야 해요.</p>
          <div class="field">
            <label for="teacher-json">JSON 편집기</label>
            <textarea id="teacher-json" class="input textarea teacher-json" rows="22" spellcheck="false" aria-describedby="teacher-json-help teacher-errors">${esc(template)}</textarea>
            <p class="field-help" id="teacher-json-help">효과(어떤 필요·지표가 오르는지)는 공개 계수표에 고정되어 있어 JSON으로 바꿀 수 없어요. 문구만 바꾸면 시뮬레이션 결과는 그대로예요.</p>
          </div>
          <div class="field-error teacher-errors" id="teacher-errors" role="alert" hidden></div>
          <div class="teacher-actions">
            <button type="button" class="btn btn-primary" id="teacher-apply">검증하고 적용</button>
            <button type="button" class="btn btn-secondary" id="teacher-copy">JSON 복사</button>
            <button type="button" class="btn btn-secondary" id="teacher-download">JSON 파일 내려받기</button>
            <input id="teacher-file" class="input teacher-file" type="file" accept="application/json,.json" aria-label="JSON 파일 불러오기" />
          </div>
          <div class="teacher-reset-row">
            <button type="button" class="btn btn-ghost" id="teacher-reset"${custom ? "" : " disabled"}>기본 조항 문구로 되돌리기</button>
          </div>
        </section>

        <aside class="teacher-side">
          <section class="panel settings-info" aria-labelledby="teacher-guide-title">
            <h2 id="teacher-guide-title">편집 순서</h2>
            <ol class="teacher-steps">
              <li><strong>템플릿 준비</strong> ‘JSON 파일 내려받기’를 누르거나 편집기 내용을 복사해요.</li>
              <li><strong>문구 고치기</strong> 카드마다 <code>title</code>, <code>summary</code>, <code>hope</code>, <code>tension</code>만 고쳐요. <code>id</code>와 <code>kind</code>는 그대로 둬요.</li>
              <li><strong>가져와 검증</strong> ‘JSON 파일 불러오기’로 넣거나 편집기에 붙여넣고 ‘검증하고 적용’을 눌러요.</li>
              <li><strong>확인</strong> 헌법 빌더와 조항 카드 인쇄에서 새 문구가 보이는지 확인해요.</li>
            </ol>
          </section>
          <section class="panel settings-info" aria-labelledby="teacher-rules-title">
            <h2 id="teacher-rules-title">검증 규칙</h2>
            <ul class="plain-list">
              <li>카드 21장이 빠짐없이 한 번씩 들어 있어야 해요.</li>
              <li>제목은 24자, 설명·기대·부담은 각 60자 이내예요.</li>
              <li>현실 정당·이념·종교·집단 비하·자극적 재난 표현(금칙어)은 넣을 수 없어요.</li>
              <li>편집한 문구는 이 기기에만 저장되고, 공유 헌법 코드에는 들어가지 않아요.</li>
              <li>‘데이터 전체 삭제’를 하면 편집한 문구도 함께 지워져요.</li>
            </ul>
          </section>
          <section class="panel settings-info">
            <h2>함께 쓰는 도구</h2>
            <p class="section-hint">수업 준비에 필요한 다른 도구로 바로 가요.</p>
            <div class="teacher-links">
              <a class="btn btn-secondary" href="#/class-mode">수업 진행 모드</a>
              <a class="btn btn-secondary" href="#/worksheet">모둠 비교 워크시트</a>
              <a class="btn btn-secondary" href="#/class-charter">우리 반 헌법 활동지</a>
              <a class="btn btn-secondary" href="#/lesson-kit">수업안·평가 루브릭</a>
              <a class="btn btn-secondary" href="#/meeting-card">모둠 회의 기록 카드</a>
              <a class="btn btn-secondary" href="#/cards">조항 카드 인쇄</a>
            </div>
          </section>
        </aside>
      </div>
    </div>
  `;

  renderShell(app, { route: "teacher", mainHtml, flash: options.flash ?? null });
  bindTeacher(app);
}

function bindTeacher(app: HTMLElement): void {
  const textarea = qs<HTMLTextAreaElement>(app, "#teacher-json");
  const errorBox = qs<HTMLElement>(app, "#teacher-errors");

  qs<HTMLButtonElement>(app, "#teacher-copy").addEventListener("click", async () => {
    const ok = await copyText(textarea.value);
    showToast(ok ? "조항 JSON을 복사했어요." : "복사하지 못했어요. 편집기 내용을 직접 선택해 복사해 주세요.", ok ? "success" : "error");
  });

  qs<HTMLButtonElement>(app, "#teacher-download").addEventListener("click", () => {
    try {
      const blob = new Blob([textarea.value], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "mini-nation-cards.json";
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast("JSON 파일을 내려받았어요.", "success");
    } catch {
      showToast("파일을 만들지 못했어요. ‘JSON 복사’를 이용해 주세요.", "error");
    }
  });

  const fileInput = qs<HTMLInputElement>(app, "#teacher-file");
  fileInput.addEventListener("change", async () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      textarea.value = text;
      errorBox.hidden = true;
      textarea.focus();
      showToast("파일을 편집기에 불러왔어요. ‘검증하고 적용’을 눌러 주세요.", "info");
    } catch {
      showErrors(errorBox, "파일을 읽지 못했어요.", ["UTF-8 텍스트 JSON 파일인지 확인해 주세요."]);
    }
    fileInput.value = "";
  });

  qs<HTMLButtonElement>(app, "#teacher-apply").addEventListener("click", () => {
    let parsed: unknown;
    try {
      parsed = JSON.parse(textarea.value);
    } catch {
      showErrors(errorBox, "JSON 문장을 읽지 못했어요.", [
        "쉼표·따옴표·괄호가 빠지지 않았는지 확인해 주세요.",
        "문자열은 큰따옴표(\")로 감싸야 해요.",
      ]);
      textarea.focus();
      return;
    }
    const result = applyTeacherCardPack(parsed);
    if (!result.ok) {
      showErrors(errorBox, `고칠 곳이 ${result.errors.length}군데 있어요.`, result.errors);
      textarea.focus();
      return;
    }
    renderTeacher(app);
    showToast("조항 문구를 적용했어요. 빌더와 인쇄 카드에 바로 반영돼요.", "success");
  });

  qs<HTMLButtonElement>(app, "#teacher-reset").addEventListener("click", () => {
    void (async () => {
      const choice = await openDialog({
        title: "기본 조항 문구로 되돌릴까요?",
        bodyHtml: "<p>편집해서 적용한 조항 제목·설명이 모두 원래 문구로 돌아가요. 이 기기에 저장된 편집 내용도 지워져요.</p>",
        actions: [
          { value: "cancel", label: "취소", kind: "secondary" },
          { value: "reset", label: "기본 문구로 되돌리기", kind: "primary" },
        ],
        initialFocus: "cancel",
      });
      if (choice !== "reset") return;
      resetTeacherCardPack();
      renderTeacher(app);
      showToast("기본 조항 문구로 되돌렸어요.", "success");
    })();
  });
}
