import { openDialog } from "../app/dialog";
import { esc, qs, qsa } from "../app/dom";
import { navigate } from "../app/router";
import { deleteAllUserData, store, updateSettings } from "../app/store";
import { showToast } from "../app/toast";
import { L } from "../i18n";
import { exportBackupBundle, importBackupBundle } from "../storage/local";
import { DISCLAIMER_TEXT } from "./print-summary";
import { renderShell } from "./shell";

function radioPill(name: string, value: string, label: string, hint: string, checked: boolean): string {
  const id = `${name}-${value}`;
  return `
    <label class="choice-pill" for="${id}">
      <input type="radio" id="${id}" name="${name}" value="${value}"${checked ? " checked" : ""} />
      <span class="choice-pill-body">
        <strong>${esc(label)}</strong>
        <span>${esc(hint)}</span>
      </span>
    </label>
  `;
}

export function renderSettings(app: HTMLElement, options: { flash?: string | null } = {}): void {
  const settings = store.settings;
  const savedCount = store.runs.length;
  const mainHtml = `
    <div class="container settings-page">
      <div class="page-top">
        <a class="back-link" href="#/home"><span aria-hidden="true">←</span> 홈</a>
        <div class="page-top-text">
          <p class="kicker">이 기기에서만 적용</p>
          <h1>설정</h1>
          <p class="page-lead">글자 크기, 화면 테마, 모션을 내게 편한 방식으로 바꿔요. 설정과 기록은 이 기기에만 저장되고 외부로 보내지 않아요.</p>
        </div>
      </div>

      <div class="settings-layout">
        <div class="settings-main">
          <section class="panel settings-section" aria-labelledby="language-title">
            <h2 id="language-title">언어 / Language</h2>
            <p class="section-hint">English를 고르면 화면과 콘텐츠를 영어로 보여 줘요. 언어를 바꾸면 화면을 다시 불러와요.</p>
            <fieldset class="choice-fieldset">
              <legend class="sr-only">언어 고르기</legend>
              <div class="choice-grid choice-grid-2">
                ${radioPill("language", "ko", "한국어", "Korean", settings.language === "ko")}
                ${radioPill("language", "en", "English", "영어 UI · English", settings.language === "en")}
              </div>
            </fieldset>
          </section>

          <section class="panel settings-section" aria-labelledby="font-title">
            <h2 id="font-title">글자 크기</h2>
            <p class="section-hint">기본 크기는 100%예요. 화면이 작게 느껴지면 ‘더 크게’를 골라 보세요.</p>
            <fieldset class="choice-fieldset">
              <legend class="sr-only">글자 크기 고르기</legend>
              <div class="choice-grid choice-grid-3">
                ${radioPill("fontSize", "md", "기본", "100%", settings.fontSize === "md")}
                ${radioPill("fontSize", "lg", "크게", "112.5%", settings.fontSize === "lg")}
                ${radioPill("fontSize", "xl", "더 크게", "125%", settings.fontSize === "xl")}
              </div>
            </fieldset>
          </section>

          <section class="panel settings-section" aria-labelledby="theme-title">
            <h2 id="theme-title">화면 테마</h2>
            <p class="section-hint">‘시스템 설정 따르기’는 기기의 밝게/어둡게 모드에 맞춰 바뀌어요.</p>
            <fieldset class="choice-fieldset">
              <legend class="sr-only">화면 테마 고르기</legend>
              <div class="choice-grid choice-grid-3">
                ${radioPill("theme", "system", "시스템 설정 따르기", "기기 설정에 맞춤", settings.theme === "system")}
                ${radioPill("theme", "light", "밝게", "흰 바탕 · 잉크 글자", settings.theme === "light")}
                ${radioPill("theme", "dark", "어둡게", "어두운 바탕 · 밝은 글자", settings.theme === "dark")}
              </div>
            </fieldset>
          </section>

          <section class="panel settings-section" aria-labelledby="motion-title">
            <h2 id="motion-title">모션 줄이기</h2>
            <p class="section-hint">‘모션 줄이기’를 켜면 화면 전환과 차트 그리기 애니메이션을 바로 표시로 바꿔요. 기기의 ‘동작 줄이기’ 설정도 함께 존중해요.</p>
            <label class="switch-row" for="reduce-motion">
              <input type="checkbox" id="reduce-motion" name="reduceMotion"${settings.reduceMotion ? " checked" : ""} />
              <span class="switch-body"><strong>모션 줄이기</strong><span>${settings.reduceMotion ? "켜짐 · 애니메이션을 바로 표시해요" : "꺼짐 · 짧은 전환 효과를 사용해요"}</span></span>
            </label>
          </section>

          <section class="panel settings-section" aria-labelledby="teacher-tools-title">
            <h2 id="teacher-tools-title">교사용 도구</h2>
            <p class="section-hint">조항 카드 문구를 우리 반 수업 말로 고치거나, 모둠 회의 기록 카드를 인쇄해요. 모든 편집은 이 기기에만 저장돼요.</p>
            <div class="settings-tool-links">
              <a class="btn btn-secondary" href="#/teacher">${L("교사용 조항 편집", "Teacher clause editor")}</a>
              <a class="btn btn-secondary" href="#/class-mode">${L("수업 진행 모드", "Class mode")}</a>
              <a class="btn btn-secondary" href="#/worksheet">${L("모둠 비교 워크시트", "Comparison worksheet")}</a>
              <a class="btn btn-secondary" href="#/class-charter">${L("우리 반 헌법 활동지", "Class charter")}</a>
              <a class="btn btn-secondary" href="#/lesson-kit">${L("수업안·평가 루브릭", "Lesson plan & rubric")}</a>
              <a class="btn btn-secondary" href="#/meeting-card">${L("모둠 회의 기록 카드", "Meeting record card")}</a>
            </div>
          </section>

          <section class="panel settings-section" aria-labelledby="backup-title">
            <h2 id="backup-title">${L("데이터 백업·복원", "Back up & restore data")}</h2>
            <p class="section-hint">${L("이 기기에 저장된 진행 상태·완료 기록·설정·초안·회의 메모·우리 반 헌법·교사용 편집을 JSON 파일 하나로 내보내거나 다시 가져와요. 가져오면 화면을 다시 불러와요.", "Export or restore the nation in progress, completed records, settings, draft, meeting notes, class charter, and teacher edits as one JSON file. Importing reloads the page.")}</p>
            <div class="settings-tool-links">
              <button type="button" class="btn btn-secondary" id="export-backup">${L("백업 파일 내려받기", "Download backup")}</button>
              <input id="import-backup" class="input teacher-file" type="file" accept="application/json,.json" aria-label="${L("백업 파일 가져오기", "Import backup file")}" />
            </div>
            <p class="field-help" id="backup-status" role="status" aria-live="polite"></p>
          </section>

          <section class="panel settings-section settings-danger" aria-labelledby="data-title">
            <h2 id="data-title">데이터 전체 삭제</h2>
            <p class="section-hint">이 기기에 저장된 진행 중인 나라, 완료한 나라 기록 ${savedCount}개, 헌법 초안, 설정을 모두 지워요. 서버에는 아무것도 저장되지 않으므로 어디에서도 복구할 수 없어요.</p>
            <button type="button" class="btn btn-danger" id="delete-all-data">데이터 전체 삭제</button>
          </section>
        </div>

        <aside class="settings-side">
          <section class="panel settings-info" aria-labelledby="privacy-title">
            <h2 id="privacy-title">개인정보와 저장</h2>
            <ul class="plain-list">
              <li>계정, 이름, 위치, 광고, 분석 도구를 쓰지 않아요.</li>
              <li>나라 이름·한 줄 서문·성찰 답은 이 기기에만 저장돼요.</li>
              <li>공유하는 헌법 코드에는 조항·예산·시드만 담겨요.</li>
              <li>외부 서버로 보내는 요청은 없고, 한 번 열면 오프라인에서도 동작해요.</li>
            </ul>
          </section>
          <section class="panel settings-info" aria-labelledby="about-title">
            <h2 id="about-title">면책 문구</h2>
            <p class="disclaimer-text">${esc(DISCLAIMER_TEXT)}</p>
            <p class="settings-version">마이크로 국가 헌법 놀이터 · 버전 1.0.0</p>
          </section>
        </aside>
      </div>
    </div>
  `;

  renderShell(app, { route: "settings", mainHtml, flash: options.flash ?? null });
  bindSettings(app);
}

function bindSettings(app: HTMLElement): void {
  qsa<HTMLInputElement>(app, 'input[name="language"]').forEach((input) => {
    input.addEventListener("change", () => {
      if (!input.checked) return;
      if (input.value === "ko" || input.value === "en") {
        const next = input.value;
        if (next !== store.settings.language) {
          updateSettings({ language: next });
          window.location.reload();
        }
      }
    });
  });

  qsa<HTMLInputElement>(app, 'input[name="fontSize"]').forEach((input) => {
    input.addEventListener("change", () => {
      if (!input.checked) return;
      if (input.value === "md" || input.value === "lg" || input.value === "xl") {
        updateSettings({ fontSize: input.value });
        renderSettings(app);
        const refocus = app.querySelector<HTMLInputElement>(`#fontSize-${input.value}`);
        refocus?.focus();
        showToast("글자 크기를 바꿨어요.", "success");
      }
    });
  });

  qsa<HTMLInputElement>(app, 'input[name="theme"]').forEach((input) => {
    input.addEventListener("change", () => {
      if (!input.checked) return;
      if (input.value === "system" || input.value === "light" || input.value === "dark") {
        updateSettings({ theme: input.value });
        renderSettings(app);
        const refocus = app.querySelector<HTMLInputElement>(`#theme-${input.value}`);
        refocus?.focus();
        showToast("화면 테마를 바꿨어요.", "success");
      }
    });
  });

  qs<HTMLInputElement>(app, "#reduce-motion").addEventListener("change", (event) => {
    const input = event.currentTarget as HTMLInputElement;
    updateSettings({ reduceMotion: input.checked });
    renderSettings(app);
    const refocus = app.querySelector<HTMLInputElement>("#reduce-motion");
    refocus?.focus();
    showToast(input.checked ? "모션 줄이기를 켰어요." : "모션 줄이기를 껐어요.", "success");
  });

  const backupStatus = qs<HTMLElement>(app, "#backup-status");
  qs<HTMLButtonElement>(app, "#export-backup").addEventListener("click", () => {
    try {
      const bundle = exportBackupBundle();
      const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `mini-nation-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      backupStatus.textContent = L("백업 파일을 내려받았어요.", "Backup file downloaded.");
      showToast(L("백업 파일을 내려받았어요.", "Backup file downloaded."), "success");
    } catch {
      backupStatus.textContent = L("백업 파일을 만들지 못했어요.", "Could not create the backup file.");
      showToast(L("백업 파일을 만들지 못했어요.", "Could not create the backup file."), "error");
    }
  });

  const importInput = qs<HTMLInputElement>(app, "#import-backup");
  importInput.addEventListener("change", () => {
    void (async () => {
      const file = importInput.files?.[0];
      if (!file) return;
      try {
        const parsed: unknown = JSON.parse(await file.text());
        const result = importBackupBundle(parsed);
        if (!result.ok) {
          backupStatus.textContent = result.error ?? L("백업 파일을 가져오지 못했어요.", "Could not import the backup.");
          showToast(backupStatus.textContent, "error");
          importInput.value = "";
          return;
        }
        backupStatus.textContent = L("백업을 가져왔어요. 화면을 다시 불러옵니다.", "Backup imported. Reloading the page.");
        showToast(L("백업을 가져왔어요. 화면을 다시 불러옵니다.", "Backup imported. Reloading the page."), "success");
        window.setTimeout(() => window.location.reload(), 600);
      } catch {
        backupStatus.textContent = L("백업 파일을 읽지 못했어요. JSON 파일인지 확인해 주세요.", "Could not read the backup file. Please check that it is a JSON file.");
        showToast(backupStatus.textContent, "error");
        importInput.value = "";
      }
    })();
  });

  qs<HTMLButtonElement>(app, "#delete-all-data").addEventListener("click", () => {
    void confirmDeleteEverything();
  });
}

async function confirmDeleteEverything(): Promise<void> {
  const stepOne = await openDialog({
    title: "이 기기의 데이터를 모두 삭제할까요?",
    bodyHtml: `
      <p>아래 내용이 이 기기에서 지워져요.</p>
      <ul class="dialog-list">
        <li>진행 중이거나 완료한 나라${store.state ? ` (${esc(store.state.nationName || "작은 나라")})` : ""}</li>
        <li>완료한 나라 기록 ${store.runs.length}개</li>
        <li>작성 중인 헌법 초안</li>
        <li>모둠 회의 기록 메모와 교사용 조항 편집</li>
        <li>글자 크기·테마·모션 설정</li>
      </ul>
      <p>다음 단계에서 한 번 더 확인해요.</p>
    `,
    actions: [
      { value: "cancel", label: "취소", kind: "secondary" },
      { value: "next", label: "확인했어요, 계속", kind: "secondary" },
    ],
    initialFocus: "cancel",
  });
  if (stepOne !== "next") return;

  const stepTwo = await openDialog({
    title: "정말 모두 삭제할까요?",
    bodyHtml: `<p><strong>되돌릴 수 없어요.</strong> 저장한 나라 기록과 성찰 답도 함께 사라져요. 친구에게 보낸 헌법 코드는 코드 자체만으로 다시 열 수 있지만, 이 기기의 나라 이름·성찰은 복구할 수 없어요.</p>`,
    actions: [
      { value: "cancel", label: "취소", kind: "secondary" },
      { value: "delete", label: "모두 삭제", kind: "danger" },
    ],
    initialFocus: "cancel",
  });
  if (stepTwo !== "delete") return;

  deleteAllUserData();
  navigate("home", { replace: true });
  showToast("이 기기의 데이터를 모두 삭제했어요.", "success");
}
