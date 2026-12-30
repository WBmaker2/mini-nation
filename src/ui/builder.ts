import { BUDGET_PRESETS, getDecisionTitle, getDutyTitle, getRightTitle } from "../data/cards";
import {
  BUDGET_LABELS,
  BUDGET_SHORT_LABELS,
} from "../data/labels";
import { PACK_META, SCENARIOS, SCENARIO_BY_ID } from "../data/scenarios";
import { esc, qs, qsa } from "../app/dom";
import { navigate } from "../app/router";
import {
  BUDGET_TOTAL,
  LIMITS,
  builderDecisionCards,
  builderDutyCards,
  builderMissingMessage,
  builderRightCards,
  changeBudget,
  constitutionFromDraft,
  draftBudgetTotal,
  isPackEnabled,
  setBudget,
  setDecision,
  setDraftScenario,
  setDuty,
  startNationFromDraft,
  store,
  togglePack,
  toggleRight,
  updateDraft,
} from "../app/store";
import { copyText } from "../app/clipboard";
import { openDialog } from "../app/dialog";
import { showToast } from "../app/toast";
import { constitutionHash, encodeConstitution } from "../domain/constitution";
import { createCitizens } from "../domain/citizens";
import type { BudgetKey, ConstitutionCard, PackId, ScenarioId } from "../domain/types";
import { BUDGET_KEYS, PACK_IDS } from "../domain/types";
import { citizenPreviewCard } from "./citizen-card";
import { renderShell } from "./shell";

type OptionKind = "right" | "decision" | "duty";

function optionCard(card: ConstitutionCard, kind: OptionKind, type: "checkbox" | "radio", checked: boolean): string {
  const inputId = `${kind}-${card.id}`;
  const inputName = kind === "right" ? "rights" : kind;
  return `
    <label class="option-card${checked ? " is-selected" : ""}" for="${inputId}">
      <input class="option-input" type="${type}" id="${inputId}" name="${inputName}" value="${card.id}"${checked ? " checked" : ""} />
      <span class="option-body">
        <span class="option-top">
          <span class="option-kind">${kind === "right" ? "권리" : kind === "decision" ? "의사결정" : "책임·의무"}</span>
          <span class="option-state">${checked ? "선택됨" : "선택"}</span>
        </span>
        <span class="option-title">${esc(card.title)}</span>
        <span class="option-summary">${esc(card.summary)}</span>
        <span class="option-detail"><strong>기대</strong> ${esc(card.hope)}</span>
        <span class="option-detail option-tension"><strong>부담</strong> ${esc(card.tension)}</span>
      </span>
    </label>
  `;
}

export function constitutionCode(state = store): string | null {
  const constitution = constitutionFromDraft(state.draft);
  if (!constitution) return null;
  try {
    return encodeConstitution(constitution);
  } catch {
    return null;
  }
}

function budgetCells(count: number): string {
  return Array.from({ length: BUDGET_TOTAL }, (_, index) => `<span class="budget-cell${index < count ? " is-on" : ""}" aria-hidden="true"></span>`).join("");
}

function budgetRow(key: BudgetKey): string {
  const draft = store.draft;
  const value = draft.budget[key];
  return `
    <div class="budget-row" role="group" aria-labelledby="budget-label-${key}">
      <div class="budget-row-head">
        <span class="budget-name" id="budget-label-${key}">${BUDGET_LABELS[key]}</span>
        <span class="budget-cells" aria-hidden="true">${budgetCells(value)}</span>
      </div>
      <div class="budget-controls">
        <button type="button" class="stepper" data-budget-minus="${key}" data-focus="budget-minus-${key}" aria-label="${BUDGET_LABELS[key]} 1칸 줄이기"${value <= 0 ? " disabled" : ""}>−</button>
        <input class="budget-range" type="range" min="0" max="12" step="1" value="${value}" data-budget-range="${key}" aria-label="${BUDGET_LABELS[key]} 예산 (0~12칸)" />
        <span class="budget-number" aria-hidden="true">${value}<span>칸</span></span>
        <button type="button" class="stepper" data-budget-plus="${key}" data-focus="budget-plus-${key}" aria-label="${BUDGET_LABELS[key]} 1칸 늘리기"${value >= 12 ? " disabled" : ""}>+</button>
      </div>
    </div>
  `;
}

function summaryHtml(): string {
  const draft = store.draft;
  const constitution = constitutionFromDraft(draft);
  const code = constitutionCode();
  const hint = builderMissingMessage(draft);
  const total = draftBudgetTotal(draft);
  const rightsTitle = draft.rights.map((id) => getRightTitle(id));
  const decisionTitle = draft.decision ? getDecisionTitle(draft.decision) : null;
  const dutyTitle = draft.duty ? getDutyTitle(draft.duty) : null;
  const shareHash = constitution ? constitutionHash(constitution) : null;
  const shareUrl = shareHash ? `${location.href.split("#")[0]}${shareHash}` : null;

  return `
    <div class="summary-head">
      <p class="section-index">헌법 시트</p>
      <h2 id="summary-title">우리 헌법 5조</h2>
      <p class="summary-nation">${esc(draft.nationName || "작은 나라")} · 시드 ${draft.seed} · ${esc(SCENARIO_BY_ID[draft.scenarioId].short)}</p>
    </div>
    <ol class="summary-articles" aria-labelledby="summary-title">
      <li class="summary-article${rightsTitle[0] ? "" : " is-empty"}">
        <span class="article-no">제1조</span>
        <span class="article-text">${rightsTitle[0] ? `권리 · ${esc(rightsTitle[0])}` : "권리를 골라 주세요"}</span>
      </li>
      <li class="summary-article${rightsTitle[1] ? "" : " is-empty"}">
        <span class="article-no">제2조</span>
        <span class="article-text">${rightsTitle[1] ? `권리 · ${esc(rightsTitle[1])}` : "권리를 골라 주세요"}</span>
      </li>
      <li class="summary-article${decisionTitle ? "" : " is-empty"}">
        <span class="article-no">제3조</span>
        <span class="article-text">${decisionTitle ? `의사결정 · ${esc(decisionTitle)}` : "의사결정 방식을 골라 주세요"}</span>
      </li>
      <li class="summary-article">
        <span class="article-no">제4조</span>
        <span class="article-text">
          예산 · ${BUDGET_SHORT_LABELS.living} ${draft.budget.living} · ${BUDGET_SHORT_LABELS.educationCulture} ${draft.budget.educationCulture} · ${BUDGET_SHORT_LABELS.safetyEnvironment} ${draft.budget.safetyEnvironment}
          <span class="summary-total${total === BUDGET_TOTAL ? "" : " is-error"}">합계 ${total}/${BUDGET_TOTAL}칸</span>
        </span>
      </li>
      <li class="summary-article${dutyTitle ? "" : " is-empty"}">
        <span class="article-no">제5조</span>
        <span class="article-text">${dutyTitle ? `책임 · ${esc(dutyTitle)}` : "책임·의무를 골라 주세요"}</span>
      </li>
    </ol>

    <div class="summary-code">
      <p class="summary-code-label">헌법 코드 <span>이름·서문 미포함</span></p>
      ${
        code
          ? `<code id="constitution-code" class="code-block">#n=${esc(code)}</code>`
          : `<p class="code-placeholder" id="constitution-code">조항을 모두 고르면 코드가 만들어져요.</p>`
      }
      <div class="summary-code-actions">
        <button type="button" class="btn btn-secondary btn-small" id="copy-code"${code ? "" : " disabled"}>코드 복사</button>
        ${
          shareUrl
            ? `<a class="btn btn-secondary btn-small" id="open-link" href="${esc(shareHash)}" target="_blank" rel="noopener">링크 열기<span class="sr-only"> (새 창)</span></a>`
            : `<span class="btn btn-secondary btn-small is-disabled" id="open-link" aria-disabled="true">링크 열기</span>`
        }
      </div>
      <p class="field-help">링크를 열면 같은 시드·같은 헌법으로 새 나라가 시작돼요. 나라 이름과 서문은 담기지 않아요.</p>
    </div>

    <div class="field summary-prediction">
      <label for="prediction">시작 전 예상 <span class="label-note">선택 · 최대 100자</span></label>
      <textarea id="prediction" class="input textarea" rows="2" maxlength="${LIMITS.prediction}" placeholder="이 헌법은 누구에게 유리하고, 누구에게 부담이 될까요?">${esc(draft.prediction)}</textarea>
    </div>

    <button type="button" class="btn btn-primary btn-large btn-block${constitution ? " btn-pulse" : ""}" id="start-nation"${constitution ? "" : " disabled"} aria-describedby="builder-ready-hint">이 헌법으로 30일 시작 <span aria-hidden="true">→</span></button>
    <p class="ready-hint${constitution ? " is-ready" : ""}" id="builder-ready-hint" role="status">${constitution ? "5조와 예산 12칸이 모두 준비됐어요." : hint ?? "헌법을 완성해 주세요."}</p>
  `;
}

export function renderBuilder(app: HTMLElement, options: { flash?: string | null } = {}): void {
  const draft = store.draft;
  const citizens = createCitizens(draft.seed);
  const total = draftBudgetTotal(draft);
  const budgetStatus =
    total === BUDGET_TOTAL
      ? `예산 합계 ${total} / ${BUDGET_TOTAL}칸으로 맞춰졌어요.`
      : `예산 합계가 ${total} / ${BUDGET_TOTAL}칸이에요. ${total > BUDGET_TOTAL ? `${total - BUDGET_TOTAL}칸 줄여 주세요.` : `${BUDGET_TOTAL - total}칸 더 채워 주세요.`}`;

  const mainHtml = `
    <div class="container builder-page">
      <div class="page-top">
        <a class="back-link" href="#/home"><span aria-hidden="true">←</span> 홈</a>
        <div class="page-top-text">
          <p class="kicker">${esc(draft.nationName || "작은 나라")} · 시드 ${draft.seed}</p>
          <h1>헌법 만들기</h1>
          <p class="page-lead">카드를 고르면 오른쪽 <strong>우리 헌법 5조</strong>에 바로 쌓여요. 모든 카드의 기대와 부담을 함께 읽어 주세요.</p>
        </div>
      </div>

      <div class="builder-layout">
        <div class="builder-main">
          <section class="panel builder-extras" aria-labelledby="extras-title">
            <div class="panel-head-row">
              <h2 id="extras-title">시나리오·조항 팩</h2>
              <span class="panel-note">선택한 팩은 이 헌법 코드에 함께 담겨요</span>
            </div>
            <div class="extras-grid">
              <div class="field">
                <label for="builder-scenario">시나리오 팩</label>
                <select id="builder-scenario" class="input select">
                  ${SCENARIOS.map((scenario) => `<option value="${scenario.id}"${draft.scenarioId === scenario.id ? " selected" : ""}>${esc(scenario.title)}</option>`).join("")}
                </select>
                <p class="field-help">${esc(SCENARIO_BY_ID[draft.scenarioId].description)}</p>
              </div>
              <fieldset class="pack-fieldset">
                <legend>조항 팩 <span class="label-note">여러 개 선택 가능</span></legend>
                <div class="pack-grid">
                  ${PACK_IDS.map((pack) => {
                    const meta = PACK_META[pack];
                    const checked = isPackEnabled(pack);
                    return `<label class="pack-toggle${checked ? " is-on" : ""}" for="pack-${pack}">
                      <input type="checkbox" id="pack-${pack}" data-pack="${pack}"${checked ? " checked" : ""} />
                      <span class="pack-body"><strong>${esc(meta.title)}</strong><span>${esc(meta.description)}</span></span>
                    </label>`;
                  }).join("")}
                </div>
              </fieldset>
            </div>
          </section>

          <fieldset class="builder-section" aria-describedby="rights-hint">
            <legend class="builder-legend">
              <span class="legend-num">01</span>
              <span class="legend-text"><strong>권리</strong>를 2개 골라요</span>
              <span class="legend-count" id="rights-count">${draft.rights.length}/2 선택</span>
            </legend>
            <p class="section-hint" id="rights-hint">이미 2개를 고른 상태에서 다른 카드를 누르면 먼저 고른 카드가 바뀌어요. 같은 카드는 두 번 고를 수 없어요.</p>
            <div class="option-grid">
              ${builderRightCards().map((card) => optionCard(card, "right", "checkbox", draft.rights.some((id) => id === card.id))).join("")}
            </div>
          </fieldset>

          <fieldset class="builder-section" aria-describedby="decision-hint">
            <legend class="builder-legend">
              <span class="legend-num">02</span>
              <span class="legend-text"><strong>의사결정 방식</strong>을 1개 골라요</span>
              <span class="legend-count">${draft.decision ? "1/1 선택" : "0/1 선택"}</span>
            </legend>
            <p class="section-hint" id="decision-hint">사건이 일어났을 때 마을이 어떻게 결정할지 정해요. 방식마다 잘 맞는 상황과 어려운 상황이 달라요.</p>
            <div class="option-grid option-grid-3">
              ${builderDecisionCards().map((card) => optionCard(card, "decision", "radio", draft.decision === card.id)).join("")}
            </div>
          </fieldset>

          <fieldset class="builder-section" aria-describedby="budget-hint budget-status">
            <legend class="builder-legend">
              <span class="legend-num">03</span>
              <span class="legend-text"><strong>예산 12칸</strong>을 세 영역에 나눠요</span>
              <span class="legend-count">${total}/${BUDGET_TOTAL}칸</span>
            </legend>
            <p class="section-hint" id="budget-hint">사건마다 필요한 영역에 예산이 쓰여요. 한 영역에 몰아줄수록 다른 영역의 사건은 힘들어져요.</p>
            <p class="budget-status${total === BUDGET_TOTAL ? "" : " is-error"}" id="budget-status" role="status" aria-live="polite">${esc(budgetStatus)}</p>
            <div class="budget-rows">
              ${BUDGET_KEYS.map(budgetRow).join("")}
            </div>
            <div class="preset-row" role="group" aria-label="예산 프리셋">
              <span class="preset-label">빠른 선택</span>
              ${BUDGET_PRESETS.map(
                (preset) =>
                  `<button type="button" class="btn btn-small btn-secondary preset-btn" data-preset="${preset.id}" data-focus="preset-${preset.id}">${preset.label} <span>${preset.hint}</span></button>`,
              ).join("")}
            </div>
          </fieldset>

          <fieldset class="builder-section" aria-describedby="duty-hint">
            <legend class="builder-legend">
              <span class="legend-num">04</span>
              <span class="legend-text"><strong>책임·의무</strong>를 1개 골라요</span>
              <span class="legend-count">${draft.duty ? "1/1 선택" : "0/1 선택"}</span>
            </legend>
            <p class="section-hint" id="duty-hint">시민이 함께 지키기로 한 약속이에요. 의무가 많을수록 기대와 부담이 함께 커질 수 있어요.</p>
            <div class="option-grid option-grid-duty">
              ${builderDutyCards().map((card) => optionCard(card, "duty", "radio", draft.duty === card.id)).join("")}
            </div>
          </fieldset>

          <section class="builder-citizens" aria-labelledby="builder-citizens-title">
            <div class="panel-head-row">
              <h2 id="builder-citizens-title">이 헌법이 적용될 시민 6명</h2>
              <div class="inline-links">
                <a class="text-link" href="#/meeting-card">모둠 회의 기록 카드</a>
                <a class="text-link" href="#/home">시드·이름 바꾸기</a>
              </div>
            </div>
            <div class="citizen-grid citizen-grid-compact">
              ${citizens.map(citizenPreviewCard).join("")}
            </div>
          </section>
        </div>

        <aside class="summary-sheet" aria-labelledby="summary-title">
          ${summaryHtml()}
        </aside>
      </div>
    </div>
  `;

  renderShell(app, { route: "builder", mainHtml, flash: options.flash ?? null });
  bindBuilder(app);
}

function bindBuilder(app: HTMLElement): void {
  const rerender = (focusSelector?: string) => {
    const scrollY = window.scrollY;
    renderBuilder(app);
    window.scrollTo(0, scrollY);
    if (focusSelector) {
      const target = app.querySelector<HTMLElement>(focusSelector);
      target?.focus({ preventScroll: true });
    }
  };

  qs<HTMLSelectElement>(app, "#builder-scenario").addEventListener("change", (event) => {
    const value = (event.currentTarget as HTMLSelectElement).value as ScenarioId;
    setDraftScenario(value);
    rerender("#builder-scenario");
  });

  qsa<HTMLInputElement>(app, "[data-pack]").forEach((input) => {
    input.addEventListener("change", () => {
      const pack = input.dataset.pack as PackId;
      togglePack(pack);
      rerender(`[data-pack="${pack}"]`);
      showToast(isPackEnabled(pack) ? `${PACK_META[pack].title}를 켰어요.` : `${PACK_META[pack].title}를 껐어요.`, "info");
    });
  });

  // 권리 체크박스: change 이벤트는 키보드(스페이스)와 클릭 모두에서 발생한다.
  qsa<HTMLInputElement>(app, 'input[name="rights"]').forEach((input) => {
    input.addEventListener("change", () => {
      const id = input.value as Parameters<typeof toggleRight>[0];
      toggleRight(id);
      rerender(`#right-${id}`);
    });
  });

  qsa<HTMLInputElement>(app, 'input[name="decision"]').forEach((input) => {
    input.addEventListener("change", () => {
      const id = input.value as Parameters<typeof setDecision>[0];
      setDecision(id);
      rerender(`#decision-${id}`);
    });
  });

  qsa<HTMLInputElement>(app, 'input[name="duty"]').forEach((input) => {
    input.addEventListener("change", () => {
      const id = input.value as Parameters<typeof setDuty>[0];
      setDuty(id);
      rerender(`#duty-${id}`);
    });
  });

  qsa<HTMLButtonElement>(app, "[data-budget-minus]").forEach((button) => {
    button.addEventListener("click", () => {
      const key = button.dataset.budgetMinus as BudgetKey;
      changeBudget(key, -1);
      rerender(button.dataset.focus ? `[data-focus="${button.dataset.focus}"]` : undefined);
    });
  });

  qsa<HTMLButtonElement>(app, "[data-budget-plus]").forEach((button) => {
    button.addEventListener("click", () => {
      const key = button.dataset.budgetPlus as BudgetKey;
      changeBudget(key, 1);
      rerender(button.dataset.focus ? `[data-focus="${button.dataset.focus}"]` : undefined);
    });
  });

  qsa<HTMLInputElement>(app, "[data-budget-range]").forEach((range) => {
    range.addEventListener("change", () => {
      const key = range.dataset.budgetRange as BudgetKey;
      const value = Math.min(12, Math.max(0, Math.round(Number(range.value) || 0)));
      setBudget({ [key]: value });
      rerender(`[data-budget-range="${key}"]`);
    });
  });

  qsa<HTMLButtonElement>(app, "[data-preset]").forEach((button) => {
    button.addEventListener("click", () => {
      const preset = BUDGET_PRESETS.find((entry) => entry.id === button.dataset.preset);
      if (!preset) return;
      setBudget({ ...preset.budget });
      rerender(button.dataset.focus ? `[data-focus="${button.dataset.focus}"]` : undefined);
      showToast(`${preset.label} 프리셋을 적용했어요.`, "success");
    });
  });

  const prediction = qs<HTMLTextAreaElement>(app, "#prediction");
  prediction.addEventListener("input", () => {
    updateDraft({ prediction: prediction.value });
  });

  const code = constitutionCode();
  const copyButton = qs<HTMLButtonElement>(app, "#copy-code");
  copyButton.addEventListener("click", async () => {
    if (!code) return;
    const ok = await copyText(`#n=${code}`);
    showToast(
      ok ? "헌법 코드를 복사했어요. 친구에게 붙여넣어 보세요." : "복사하지 못했어요. 코드를 길게 눌러 직접 복사해 주세요.",
      ok ? "success" : "error",
    );
  });

  qs<HTMLButtonElement>(app, "#start-nation").addEventListener("click", () => {
    void (async () => {
      const active = store.state;
      if (active && !active.completed) {
        const choice = await openDialog({
          title: "새 헌법으로 30일을 시작할까요?",
          bodyHtml: `<p>아직 마치지 않은 <strong>${esc(active.nationName || "작은 나라")}</strong>(시드 ${active.seed}, ${active.results.length}/6 에피소드)가 있어요. 새 헌법으로 시작하면 이 진행 중인 나라는 이 기기에서 사라져요.</p>`,
          actions: [
            { value: "cancel", label: "취소", kind: "secondary" },
            { value: "start", label: "새로 시작", kind: "primary" },
          ],
          initialFocus: "cancel",
        });
        if (choice !== "start") return;
      }
      const result = startNationFromDraft();
      if (!result.ok) {
        showToast(result.error ?? "헌법을 완성해 주세요.", "error");
        return;
      }
      navigate("episode");
    })();
  });
}
