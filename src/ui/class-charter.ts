import { esc } from "../app/dom";
import { store, updateClassCharter } from "../app/store";
import type { ClassCharter } from "../domain/types";
import { L } from "../i18n";
import { renderShell } from "./shell";

function budgetTotal(charter: ClassCharter): number {
  return charter.budgetLesson + charter.budgetPlay + charter.budgetCare;
}

function lines(count: number): string {
  return `<div class="charter-lines">${Array.from({ length: count }, () => "<span></span>").join("")}</div>`;
}

export function classCharterHtml(): string {
  const charter = store.classCharter;
  const total = budgetTotal(charter);
  return `
    <article class="charter-doc">
      <header class="charter-head">
        <div>
          <p class="charter-kicker">${L("마이크로 국가 헌법 놀이터 · 우리 반 헌법 활동지", "Mini Nation · Our class constitution worksheet")}</p>
          <p class="charter-title">${esc(charter.className || L("우리 반", "Our class"))} ${L("헌법", "Constitution")}</p>
        </div>
        <div class="charter-meta">
          <p>${L("만든 날", "Date")} ______________</p>
          <p>${L("모둠", "Group")} ______________</p>
        </div>
      </header>
      <p class="charter-intro">${L("가상 나라에서 배운 헌법 5조를 우리 반의 약속으로 옮겨 적어 보세요. 정답은 없어요. 우리 반에 맞는 균형을 함께 찾아요.", "Move the five constitutional articles from the imaginary nation into promises for our class. There are no right answers—find the balance that fits our class.")}</p>
      <ol class="charter-articles">
        <li>
          <div class="charter-article-head"><span class="charter-no">${L("제1조 · 권리", "Article 1 · Right")}</span><strong>${L("우리 반에서 누려야 할 권리 1", "A right everyone in our class should enjoy (1)")}</strong></div>
          ${charter.right1.trim() ? `<p class="charter-value">${esc(charter.right1)}</p>` : lines(2)}
        </li>
        <li>
          <div class="charter-article-head"><span class="charter-no">${L("제2조 · 권리", "Article 2 · Right")}</span><strong>${L("우리 반에서 누려야 할 권리 2", "A right everyone in our class should enjoy (2)")}</strong></div>
          ${charter.right2.trim() ? `<p class="charter-value">${esc(charter.right2)}</p>` : lines(2)}
        </li>
        <li>
          <div class="charter-article-head"><span class="charter-no">${L("제3조 · 의사결정", "Article 3 · Decision rule")}</span><strong>${L("우리 반은 어떻게 결정하나요?", "How does our class make decisions?")}</strong></div>
          ${charter.decision.trim() ? `<p class="charter-value">${esc(charter.decision)}</p>` : lines(2)}
        </li>
        <li>
          <div class="charter-article-head"><span class="charter-no">${L("제4조 · 예산", "Article 4 · Budget")}</span><strong>${L("우리 반의 12칸 시간·돌봄 나누기", "Sharing our class's 12 blocks of time and care")}</strong></div>
          <p class="charter-budget">
            <span>${L("수업", "Learning")} <strong>${charter.budgetLesson}</strong>${L("칸", "")}</span>
            <span>${L("놀이·문화", "Play & culture")} <strong>${charter.budgetPlay}</strong>${L("칸", "")}</span>
            <span>${L("돌봄·환경", "Care & environment")} <strong>${charter.budgetCare}</strong>${L("칸", "")}</span>
            <span class="charter-budget-total">${L("합계", "Total")} ${total}/12${L("칸", "")}</span>
          </p>
        </li>
        <li>
          <div class="charter-article-head"><span class="charter-no">${L("제5조 · 책임·의무", "Article 5 · Responsibility")}</span><strong>${L("우리 반이 함께 지킬 약속", "A promise we keep together")}</strong></div>
          ${charter.duty.trim() ? `<p class="charter-value">${esc(charter.duty)}</p>` : lines(2)}
        </li>
      </ol>
      <section class="charter-promise">
        <h2>${L("우리 반의 약속", "Our class promise")}</h2>
        ${charter.promise.trim() ? `<p class="charter-value">${esc(charter.promise)}</p>` : lines(3)}
      </section>
      <section class="charter-sign">
        <h2>${L("함께 확인해요", "Agree together")}</h2>
        <p>${L("우리는 이 헌법을 함께 지키기로 했어요. 서로의 의견을 존중하고, 필요하면 다시 이야기해요.", "We agree to keep this constitution together. We respect each other's views and talk again when needed.")}</p>
        <div class="charter-signatures">
          <span>${L("모둠원 1", "Member 1")} ______________</span>
          <span>${L("모둠원 2", "Member 2")} ______________</span>
          <span>${L("모둠원 3", "Member 3")} ______________</span>
          <span>${L("모둠원 4", "Member 4")} ______________</span>
        </div>
      </section>
      <footer class="charter-foot">${L("가상의 나라·시민을 다루는 시민교육 시뮬레이션 · 현실 정치·국가를 평가하지 않습니다", "Civic education simulation with imaginary nations and citizens · It does not judge real politics or countries.")}</footer>
    </article>
  `;
}

export function renderClassCharter(app: HTMLElement, options: { flash?: string | null } = {}): void {
  const charter = store.classCharter;
  const total = budgetTotal(charter);
  const mainHtml = `
    <div class="container class-charter-page">
      <div class="page-top">
        <a class="back-link" href="#/home"><span aria-hidden="true">←</span> ${L("홈", "Home")}</a>
        <div class="page-top-text">
          <p class="kicker">${L("가상 나라에서 우리 반으로", "From the imaginary nation to our class")}</p>
          <h1>${L("우리 반 헌법 활동지", "Our class constitution")}</h1>
          <p class="page-lead">${L("헌법 5조(권리 2 · 의사결정 1 · 예산 12칸 · 책임 1)를 우리 반의 규칙으로 옮겨 적어요. 적은 내용은 이 기기에만 저장되고 A4 한 장으로 인쇄돼요.", "Translate the five articles (2 rights, 1 decision rule, 12 budget blocks, 1 responsibility) into rules for our class. Notes stay on this device and print on one A4 page.")}</p>
        </div>
      </div>

      <div class="cards-toolbar no-print">
        <button type="button" class="btn btn-primary btn-large" id="print-charter"${total === 12 ? "" : " disabled"}>${L("A4 우리 반 헌법 인쇄", "Print A4 class constitution")}</button>
        <span class="budget-status${total === 12 ? "" : " is-error"}" id="charter-total-status" role="status" aria-live="polite">${total === 12 ? L("예산 합계 12 / 12칸으로 맞춰졌어요.", "Budget total is 12 / 12 blocks.") : L(`예산 합계가 ${total} / 12칸이에요. 12칸에 맞춰 주세요.`, `Budget total is ${total} / 12 blocks. Please make it 12.`)}</span>
      </div>

      <div class="charter-layout">
        <section class="panel charter-form" aria-labelledby="charter-form-title">
          <div class="section-heading section-heading-tight">
            <p class="section-index">${L("작성", "Write")}</p>
            <div>
              <h2 id="charter-form-title">${L("우리 반 헌법 초안", "Draft our class constitution")}</h2>
              <p>${L("비워 두면 인쇄 활동지에 손으로 쓸 수 있는 줄이 생겨요.", "Leave fields blank to print lines you can fill in by hand.")}</p>
            </div>
          </div>
          <div class="field">
            <label for="charter-class">${L("학급 이름", "Class name")}</label>
            <input id="charter-class" class="input" type="text" maxlength="24" autocomplete="off" placeholder="${L("예: 6학년 3반", "e.g. Grade 6, Class 3")}" data-charter="className" value="${esc(charter.className)}" />
          </div>
          <div class="field-row">
            <div class="field">
              <label for="charter-right1">${L("제1조 권리 1", "Article 1 · Right 1")}</label>
              <input id="charter-right1" class="input" type="text" maxlength="80" autocomplete="off" placeholder="${L("예: 누구나 의견을 말할 수 있어요", "e.g. Everyone can share an opinion")}" data-charter="right1" value="${esc(charter.right1)}" />
            </div>
            <div class="field">
              <label for="charter-right2">${L("제2조 권리 2", "Article 2 · Right 2")}</label>
              <input id="charter-right2" class="input" type="text" maxlength="80" autocomplete="off" placeholder="${L("예: 쉬고 싶을 때 쉴 수 있어요", "e.g. Anyone can rest when needed")}" data-charter="right2" value="${esc(charter.right2)}" />
            </div>
          </div>
          <div class="field">
            <label for="charter-decision">${L("제3조 의사결정 방식", "Article 3 · Decision rule")}</label>
            <input id="charter-decision" class="input" type="text" maxlength="80" autocomplete="off" placeholder="${L("예: 다수결, 숙의 합의, 추첨 시민회의, 대표자 위임", "e.g. majority vote, deliberative consensus, lottery, delegates")}" data-charter="decision" value="${esc(charter.decision)}" />
          </div>
          <fieldset class="charter-budget-fieldset">
            <legend>${L("제4조 예산 12칸", "Article 4 · 12 budget blocks")}</legend>
            <p class="section-hint">${L("우리 반의 시간과 돌봄을 세 영역에 나눠요. 합계가 12칸이 되어야 인쇄할 수 있어요.", "Split our class's time and care into three areas. The total must be 12 blocks to print.")}</p>
            <div class="charter-budget-inputs">
              ${([
                ["budgetLesson", "수업", "Learning"],
                ["budgetPlay", "놀이·문화", "Play & culture"],
                ["budgetCare", "돌봄·환경", "Care & environment"],
              ] as const)
                .map(
                  ([key, ko, en]) => `
                    <div class="field">
                      <label for="charter-${key}">${L(ko, en)}</label>
                      <input id="charter-${key}" class="input" type="number" inputmode="numeric" min="0" max="12" step="1" data-charter-budget="${key}" value="${charter[key]}" />
                    </div>`,
                )
                .join("")}
            </div>
          </fieldset>
          <div class="field">
            <label for="charter-duty">${L("제5조 책임·의무", "Article 5 · Responsibility")}</label>
            <input id="charter-duty" class="input" type="text" maxlength="80" autocomplete="off" placeholder="${L("예: 서로의 이야기를 끝까지 들어요", "e.g. Listen to each other to the end")}" data-charter="duty" value="${esc(charter.duty)}" />
          </div>
          <div class="field">
            <label for="charter-promise">${L("우리 반의 약속", "Our class promise")}</label>
            <textarea id="charter-promise" class="input textarea" rows="3" maxlength="160" placeholder="${L("우리 반이 함께 지키고 싶은 약속을 적어 보세요.", "Write a promise our class wants to keep together.")}" data-charter="promise">${esc(charter.promise)}</textarea>
          </div>
          <p class="save-hint">${L("입력하는 대로 이 기기에 저장되고 오른쪽 미리보기와 인쇄 활동지에 바로 반영돼요.", "Saved on this device as you type and reflected immediately in the preview and print sheet.")}</p>
        </section>

        <section class="worksheet-preview-wrap" aria-labelledby="charter-preview-title">
          <div class="panel-head-row">
            <h2 id="charter-preview-title">${L("인쇄 미리보기", "Print preview")}</h2>
            <span class="panel-note">A4 1${L("장", " page")}</span>
          </div>
          <div id="charter-preview" class="worksheet-preview">${classCharterHtml()}</div>
        </section>
      </div>
    </div>
  `;

  renderShell(app, {
    route: "class-charter",
    mainHtml,
    flash: options.flash ?? null,
    printSheet: `<div class="charter-print-sheet">${classCharterHtml()}</div>`,
  });
  bindClassCharter(app);
}

function bindClassCharter(app: HTMLElement): void {
  const refresh = () => {
    const doc = classCharterHtml();
    const preview = app.querySelector<HTMLElement>("#charter-preview");
    if (preview) preview.innerHTML = doc;
    const print = app.querySelector<HTMLElement>(".print-sheet");
    if (print) print.innerHTML = `<div class="charter-print-sheet">${doc}</div>`;
    const total = budgetTotal(store.classCharter);
    const status = app.querySelector<HTMLElement>("#charter-total-status");
    if (status) {
      status.textContent =
        total === 12
          ? L("예산 합계 12 / 12칸으로 맞춰졌어요.", "Budget total is 12 / 12 blocks.")
          : L(`예산 합계가 ${total} / 12칸이에요. 12칸에 맞춰 주세요.`, `Budget total is ${total} / 12 blocks. Please make it 12.`);
      status.classList.toggle("is-error", total !== 12);
    }
    const printButton = app.querySelector<HTMLButtonElement>("#print-charter");
    if (printButton) printButton.disabled = total !== 12;
  };

  app.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("[data-charter]").forEach((input) => {
    input.addEventListener("input", () => {
      const key = input.dataset.charter as keyof Pick<ClassCharter, "className" | "right1" | "right2" | "decision" | "duty" | "promise">;
      updateClassCharter({ [key]: input.value });
      refresh();
    });
  });

  app.querySelectorAll<HTMLInputElement>("[data-charter-budget]").forEach((input) => {
    input.addEventListener("input", () => {
      const key = input.dataset.charterBudget as "budgetLesson" | "budgetPlay" | "budgetCare";
      const raw = Number(input.value);
      const value = Number.isFinite(raw) ? Math.min(12, Math.max(0, Math.round(raw))) : 0;
      updateClassCharter({ [key]: value });
      refresh();
    });
    input.addEventListener("change", () => {
      const key = input.dataset.charterBudget as "budgetLesson" | "budgetPlay" | "budgetCare";
      input.value = String(store.classCharter[key]);
      refresh();
    });
  });

  app.querySelector<HTMLButtonElement>("#print-charter")?.addEventListener("click", () => {
    if (budgetTotal(store.classCharter) !== 12) return;
    window.print();
  });
}
